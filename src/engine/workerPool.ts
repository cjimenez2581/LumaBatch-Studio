import {
  CropTransform,
  EditParameters,
  ExportFormat,
  ExportScaleMode,
  HistogramData,
} from '../types/editor';
import {
  drawCroppedTransformedToCanvas,
  getCroppedOutputDimensions,
  hasCropEdits,
} from '../utils/cropGeometry';
import type { WorkerRequest, WorkerResponse } from '../workers/imageProcessor.worker';

export interface PreviewOutput {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  histogram: HistogramData;
}

export interface BatchRenderOutput {
  photoId: string;
  blob: Blob;
  width: number;
  height: number;
}

interface PendingJob {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}

/**
 * Coordinates a dedicated interactive Preview Web Worker + a parallel Pool of
 * background Web Workers (2–4 threads) for preset thumbnails and full-resolution
 * batch rendering so the main UI thread stays responsive at 60 FPS.
 */
class ImageWorkerPool {
  private previewWorker: Worker | null = null;
  private previewBusy = false;
  private queuedPreview: {
    sourcePixels: Uint8ClampedArray;
    width: number;
    height: number;
    params: EditParameters;
    resolve: (value: PreviewOutput | null) => void;
    reject: (reason?: unknown) => void;
  } | null = null;
  private batchWorkers: Worker[] = [];
  private busyWorkers: Set<number> = new Set();
  private jobIdCounter = 1;
  private pendingJobs: Map<number, PendingJob> = new Map();
  private latestPreviewJobId = 0;

  private taskQueue: Array<{
    request: WorkerRequest;
    transfer: Transferable[];
    resolve: (value: unknown) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  public readonly concurrency: number;

  constructor() {
    const cores =
      typeof navigator !== 'undefined' && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 4;
    this.concurrency = Math.max(2, Math.min(cores, 4));
  }

  private spawnWorker(): Worker {
    return new Worker(
      new URL('../workers/imageProcessor.worker.ts', import.meta.url),
      { type: 'module' }
    );
  }

  private ensurePreviewWorker(): Worker {
    if (!this.previewWorker) {
      this.previewWorker = this.spawnWorker();
      this.previewWorker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        this.previewBusy = false;
        this.handleWorkerResponse(e.data);
        this.flushQueuedPreview();
      };
      this.previewWorker.onerror = (err) => {
        this.previewBusy = false;
        console.error('Preview Web Worker error:', err);
        this.flushQueuedPreview();
      };
    }
    return this.previewWorker;
  }

  private flushQueuedPreview(): void {
    if (this.previewBusy || !this.queuedPreview) return;
    const next = this.queuedPreview;
    this.queuedPreview = null;
    this.dispatchPreview(next);
  }

  private dispatchPreview(job: {
    sourcePixels: Uint8ClampedArray;
    width: number;
    height: number;
    params: EditParameters;
    resolve: (value: PreviewOutput | null) => void;
    reject: (reason?: unknown) => void;
  }): void {
    const worker = this.ensurePreviewWorker();
    const jobId = ++this.jobIdCounter;
    this.latestPreviewJobId = jobId;
    this.previewBusy = true;

    const copy = new Uint8ClampedArray(job.sourcePixels);
    this.pendingJobs.set(jobId, {
      resolve: (val) => {
        const out = val as PreviewOutput;
        job.resolve(jobId === this.latestPreviewJobId ? out : null);
      },
      reject: job.reject,
    });

    const req: WorkerRequest = {
      type: 'preview',
      jobId,
      width: job.width,
      height: job.height,
      buffer: copy.buffer as ArrayBuffer,
      params: job.params,
    };
    worker.postMessage(req, [copy.buffer]);
  }

  private ensureBatchPool(): void {
    if (this.batchWorkers.length > 0) return;
    for (let i = 0; i < this.concurrency; i++) {
      const worker = this.spawnWorker();
      const idx = i;
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        this.busyWorkers.delete(idx);
        this.handleWorkerResponse(e.data);
        this.drainQueue();
      };
      worker.onerror = (err) => {
        this.busyWorkers.delete(idx);
        console.error(`Batch Web Worker #${idx} error:`, err);
        this.drainQueue();
      };
      this.batchWorkers.push(worker);
    }
  }

  private handleWorkerResponse(res: WorkerResponse): void {
    const pending = this.pendingJobs.get(res.jobId);
    if (!pending) return;
    this.pendingJobs.delete(res.jobId);

    if (res.type === 'error') {
      pending.reject(new Error(res.message));
      return;
    }

    if (res.type === 'previewDone') {
      const output: PreviewOutput = {
        pixels: new Uint8ClampedArray(res.buffer),
        width: res.width,
        height: res.height,
        histogram: {
          r: new Uint32Array(res.histR),
          g: new Uint32Array(res.histG),
          b: new Uint32Array(res.histB),
          luma: new Uint32Array(res.histL),
          maxCount: res.maxCount,
        },
      };
      pending.resolve(output);
      return;
    }

    if (res.type === 'thumbnailDone') {
      pending.resolve({
        presetId: res.presetId,
        pixels: new Uint8ClampedArray(res.buffer),
        width: res.width,
        height: res.height,
      });
      return;
    }

    if (res.type === 'batchDone') {
      pending.resolve(res);
    }
  }

  private drainQueue(): void {
    if (this.taskQueue.length === 0) return;
    for (let i = 0; i < this.batchWorkers.length; i++) {
      if (this.busyWorkers.has(i)) continue;
      const next = this.taskQueue.shift();
      if (!next) break;
      this.busyWorkers.add(i);
      this.pendingJobs.set(next.request.jobId, {
        resolve: next.resolve,
        reject: next.reject,
      });
      this.batchWorkers[i].postMessage(next.request, next.transfer);
    }
  }

  private enqueueBackgroundTask<T>(
    request: WorkerRequest,
    transfer: Transferable[]
  ): Promise<T> {
    this.ensureBatchPool();
    return new Promise<T>((resolve, reject) => {
      this.taskQueue.push({
        request,
        transfer,
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      this.drainQueue();
    });
  }

  /**
   * Renders preview or live RGB histogram on the dedicated preview worker with
   * single-in-flight coalescing: superseded frames are dropped immediately before
   * touching the worker queue so there is zero backlog lag.
   */
  public renderPreview(
    sourcePixels: Uint8ClampedArray,
    width: number,
    height: number,
    params: EditParameters
  ): Promise<PreviewOutput | null> {
    return new Promise<PreviewOutput | null>((resolve, reject) => {
      if (this.queuedPreview) {
        this.queuedPreview.resolve(null);
      }
      const job = { sourcePixels, width, height, params, resolve, reject };
      if (this.previewBusy) {
        this.queuedPreview = job;
      } else {
        this.dispatchPreview(job);
      }
    });
  }

  /**
   * Renders a small preset thumbnail preview on the background worker pool.
   */
  public async renderPresetThumbnail(
    presetId: string,
    smallPixels: Uint8ClampedArray,
    width: number,
    height: number,
    params: EditParameters
  ): Promise<string> {
    const jobId = ++this.jobIdCounter;
    const copy = new Uint8ClampedArray(smallPixels);

    const result = await this.enqueueBackgroundTask<{
      presetId: string;
      pixels: Uint8ClampedArray;
      width: number;
      height: number;
    }>(
      {
        type: 'thumbnail',
        jobId,
        presetId,
        width,
        height,
        buffer: copy.buffer as ArrayBuffer,
        params,
      },
      [copy.buffer]
    );

    const canvas = document.createElement('canvas');
    canvas.width = result.width;
    canvas.height = result.height;
    const c2d = canvas.getContext('2d');
    if (c2d) {
      const imgData = new ImageData(
        new Uint8ClampedArray(result.pixels.buffer as ArrayBuffer),
        result.width,
        result.height
      );
      c2d.putImageData(imgData, 0, 0);
    }
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  /**
   * Renders a single full-resolution (or scaled) photo on a background Web Worker.
   * Uses OffscreenCanvas inside the worker when supported, with automatic fallback.
   */
  public async renderBatchPhoto(
    photoId: string,
    sourceBlob: Blob,
    params: EditParameters,
    format: ExportFormat,
    quality: number,
    scaleMode: ExportScaleMode,
    crop?: CropTransform
  ): Promise<BatchRenderOutput> {
    const jobId = ++this.jobIdCounter;
    const supportsOffscreen =
      typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined';

    if (supportsOffscreen) {
      const res = await this.enqueueBackgroundTask<
        Extract<WorkerResponse, { type: 'batchDone' }>
      >(
        {
          type: 'batchRenderBlob',
          jobId,
          photoId,
          sourceBlob,
          params,
          crop,
          format,
          quality,
          scaleMode,
        },
        []
      );

      if (res.encodedBuffer) {
        return {
          photoId: res.photoId,
          blob: new Blob([res.encodedBuffer], { type: res.mimeType }),
          width: res.width,
          height: res.height,
        };
      }
    }

    // Graceful fallback if OffscreenCanvas is unavailable: decode + crop on main thread, process pixels in worker
    const { pixels, width, height } = await decodeBlobToPixels(sourceBlob, scaleMode, crop);
    const res = await this.enqueueBackgroundTask<
      Extract<WorkerResponse, { type: 'batchDone' }>
    >(
      {
        type: 'batchRenderPixels',
        jobId,
        photoId,
        width,
        height,
        buffer: pixels.buffer as ArrayBuffer,
        params,
        format,
        quality,
      },
      [pixels.buffer]
    );

    if (res.encodedBuffer) {
      return {
        photoId: res.photoId,
        blob: new Blob([res.encodedBuffer], { type: res.mimeType }),
        width: res.width,
        height: res.height,
      };
    }

    // Encode raw pixels returned from worker
    const raw = new Uint8ClampedArray(res.rawBuffer!);
    const canvas = document.createElement('canvas');
    canvas.width = res.width;
    canvas.height = res.height;
    const c2d = canvas.getContext('2d')!;
    c2d.putImageData(new ImageData(raw, res.width, res.height), 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode exported image'))),
        format,
        format === 'image/png' ? undefined : quality / 100
      );
    });

    return {
      photoId: res.photoId,
      blob,
      width: res.width,
      height: res.height,
    };
  }

  public clearQueuedTasks(): void {
    while (this.taskQueue.length > 0) {
      const task = this.taskQueue.shift();
      task?.reject(new Error('CANCELLED'));
    }
  }
}

async function decodeBlobToPixels(
  blob: Blob,
  scaleMode: ExportScaleMode,
  crop?: CropTransform
): Promise<{ pixels: Uint8ClampedArray; width: number; height: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = url;
    });

    const useCrop = crop && hasCropEdits(crop);
    const preDims =
      useCrop && crop
        ? getCroppedOutputDimensions(img.naturalWidth, img.naturalHeight, crop)
        : { width: img.naturalWidth, height: img.naturalHeight };

    let width = preDims.width;
    let height = preDims.height;
    if (scaleMode === '75') {
      width = Math.max(1, Math.round(width * 0.75));
      height = Math.max(1, Math.round(height * 0.75));
    } else if (scaleMode === '50') {
      width = Math.max(1, Math.round(width * 0.5));
      height = Math.max(1, Math.round(height * 0.5));
    } else if (scaleMode === 'max2048' || scaleMode === 'max1080') {
      const maxDim = scaleMode === 'max2048' ? 2048 : 1080;
      const longest = Math.max(width, height);
      if (longest > maxDim) {
        const ratio = maxDim / longest;
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c2d = canvas.getContext('2d', { willReadFrequently: true })!;
    if (useCrop && crop) {
      drawCroppedTransformedToCanvas(
        c2d,
        img,
        img.naturalWidth,
        img.naturalHeight,
        crop,
        width,
        height
      );
    } else {
      c2d.drawImage(img, 0, 0, width, height);
    }
    const data = c2d.getImageData(0, 0, width, height).data;
    return { pixels: new Uint8ClampedArray(data), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const imageWorkerPool = new ImageWorkerPool();
