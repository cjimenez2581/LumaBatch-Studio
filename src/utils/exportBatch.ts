import JSZip from 'jszip';
import { imageWorkerPool } from '../engine/workerPool';
import { formatMessage, TranslationDictionary } from '../i18n/translations';
import { resolveEffectiveParameters } from '../presets';
import {
  BatchProgress,
  ExportConfig,
  ExportFormat,
  PhotoItem,
  PresetDefinition,
} from '../types/editor';

interface DirectoryHandleLike {
  getFileHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<{
    createWritable(): Promise<{
      write(data: Blob): Promise<void>;
      close(): Promise<void>;
    }>;
  }>;
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: {
      mode?: 'read' | 'readwrite';
    }) => Promise<DirectoryHandleLike>;
  }
}

export function isFileSystemAccessAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.showDirectoryPicker !== 'function') return false;
  // Cross-origin iframes disallow showDirectoryPicker; detect cleanly
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function getExtensionForFormat(format: ExportFormat): string {
  switch (format) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

export function buildExportFileName(
  originalName: string,
  prefix: string,
  format: ExportFormat,
  index: number
): string {
  const base = originalName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  const cleanPrefix = prefix.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = getExtensionForFormat(format);
  const seq = String(index + 1).padStart(2, '0');
  return cleanPrefix ? `${cleanPrefix}${base}_${seq}.${ext}` : `${base}_edited_${seq}.${ext}`;
}

async function getSourceBlob(
  photo: PhotoItem,
  messages: TranslationDictionary['exportRuntime']
): Promise<Blob> {
  if (photo.file) return photo.file;
  const response = await fetch(photo.sourceUrl);
  if (!response.ok) {
    throw new Error(formatMessage(messages.readSourceFailed, { name: photo.name }));
  }
  return await response.blob();
}

export interface BatchExportController {
  cancel: () => void;
}

export async function runBatchExport(
  photos: PhotoItem[],
  allPresets: PresetDefinition[],
  config: ExportConfig,
  onProgress: (progress: BatchProgress) => void,
  signal: { cancelled: boolean },
  messages: TranslationDictionary['exportRuntime']
): Promise<{ exportedCount: number; destinationUsed: 'zip' | 'folder' }> {
  const targets =
    config.scope === 'selected' ? photos.filter((p) => p.selected) : photos;

  if (targets.length === 0) {
    throw new Error(messages.noSelectedPhotos);
  }

  let dirHandle: DirectoryHandleLike | null = null;
  let destinationUsed: 'zip' | 'folder' = config.destination;

  if (config.destination === 'folder') {
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          onProgress({
            running: false,
            completed: 0,
            total: targets.length,
            percentage: 0,
            currentFileName: '',
            phase: 'cancelled',
          });
          return { exportedCount: 0, destinationUsed: 'folder' };
        }
        // Fallback gracefully to ZIP if iframe security blocks directory picker
        destinationUsed = 'zip';
        dirHandle = null;
      }
    } else {
      destinationUsed = 'zip';
    }
  }

  onProgress({
    running: true,
    completed: 0,
    total: targets.length,
    percentage: 0,
    currentFileName: targets[0].name,
    phase: 'rendering',
  });

  const zip = destinationUsed === 'zip' ? new JSZip() : null;
  const presetById = new Map(allPresets.map((p) => [p.id, p]));
  let completed = 0;

  // Dispatch batch items concurrently up to Web Worker pool concurrency
  const concurrency = imageWorkerPool.concurrency;
  let cursor = 0;

  const runNext = async (): Promise<void> => {
    while (cursor < targets.length) {
      if (signal.cancelled) return;
      const idx = cursor++;
      const photo = targets[idx];
      const preset = photo.presetId ? presetById.get(photo.presetId) ?? null : null;
      const effectiveParams = resolveEffectiveParameters(
        preset,
        photo.presetStrength,
        photo.manualAdjustments,
        photo.customCurveOverride
      );

      const sourceBlob = await getSourceBlob(photo, messages);
      if (signal.cancelled) return;

      const rendered = await imageWorkerPool.renderBatchPhoto(
        photo.id,
        sourceBlob,
        effectiveParams,
        config.format,
        config.quality,
        config.scaleMode,
        photo.crop
      );

      if (signal.cancelled) return;

      const outputName = buildExportFileName(
        photo.name,
        config.prefix,
        config.format,
        idx
      );

      if (dirHandle) {
        const fh = await dirHandle.getFileHandle(outputName, { create: true });
        const writable = await fh.createWritable();
        await writable.write(rendered.blob);
        await writable.close();
      } else if (zip) {
        zip.file(outputName, rendered.blob);
      }

      completed++;
      onProgress({
        running: true,
        completed,
        total: targets.length,
        percentage: Math.round((completed / targets.length) * (zip ? 90 : 100)),
        currentFileName: photo.name,
        phase: dirHandle ? 'saving' : 'rendering',
      });
    }
  };

  const workers: Promise<void>[] = [];
  for (let i = 0; i < Math.min(concurrency, targets.length); i++) {
    workers.push(runNext());
  }
  await Promise.all(workers);

  if (signal.cancelled) {
    imageWorkerPool.clearQueuedTasks();
    onProgress({
      running: false,
      completed,
      total: targets.length,
      percentage: Math.round((completed / targets.length) * 100),
      currentFileName: '',
      phase: 'cancelled',
    });
    return { exportedCount: 0, destinationUsed };
  }

  if (zip) {
    onProgress({
      running: true,
      completed: targets.length,
      total: targets.length,
      percentage: 94,
      currentFileName: messages.packagingZip,
      phase: 'packaging',
    });

    const zipBlob = await zip.generateAsync(
      {
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 5 },
      },
      (meta) => {
        onProgress({
          running: true,
          completed: targets.length,
          total: targets.length,
          percentage: Math.min(99, 90 + Math.round(meta.percent * 0.1)),
          currentFileName: messages.packagingZip,
          phase: 'packaging',
        });
      }
    );

    const downloadUrl = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = downloadUrl;
    link.download = `LumaBatch_${stamp}_${targets.length}_${messages.zipFileUnit}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
  }

  onProgress({
    running: false,
    completed: targets.length,
    total: targets.length,
    percentage: 100,
    currentFileName: '',
    phase: 'done',
  });

  return { exportedCount: targets.length, destinationUsed };
}
