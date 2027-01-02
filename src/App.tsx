/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AdjustmentPanel } from './components/AdjustmentPanel';
import { ExportModal } from './components/ExportModal';
import { Filmstrip } from './components/Filmstrip';
import { ImageViewer } from './components/ImageViewer';
import { PresetPanel } from './components/PresetPanel';
import { TopBar } from './components/TopBar';
import { imageWorkerPool } from './engine/workerPool';
import { useI18n } from './i18n/I18nContext';
import {
  BUILT_IN_PRESETS,
  createNeutralParams,
  resolveEffectiveParameters,
} from './presets';
import {
  BatchProgress,
  CropGridOverlay,
  CropTransform,
  CurvePoint,
  EditParameters,
  ExportConfig,
  HistogramData,
  PhotoItem,
  PresetCategory,
  PresetDefinition,
} from './types/editor';
import {
  adaptCropForTargetPhoto,
  createDefaultCrop,
  hasCropEdits,
} from './utils/cropGeometry';
import { runBatchExport } from './utils/exportBatch';
import {
  createPhotoItemFromFile,
  restorePhotoItemFromStored,
} from './utils/samplePhotos';
import {
  clearSessionDb,
  deletePhotoFromDb,
  loadSessionFromDb,
  saveImportedPhotosToDb,
  syncSessionEditsToDb,
} from './utils/sessionDb';

const CUSTOM_PRESETS_KEY = 'lumabatch_custom_presets_v1';

function loadStoredCustomPresets(): PresetDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.params
    );
  } catch {
    return [];
  }
}

function hasManualEdits(p: EditParameters): boolean {
  if (
    p.temperature !== 0 ||
    p.tint !== 0 ||
    p.exposure !== 0 ||
    p.contrast !== 0 ||
    p.highlights !== 0 ||
    p.shadows !== 0 ||
    p.whites !== 0 ||
    p.blacks !== 0 ||
    p.clarity !== 0 ||
    p.dehaze !== 0 ||
    p.vibrance !== 0 ||
    p.saturation !== 0 ||
    p.bwEnabled ||
    p.splitToning.highlightSat !== 0 ||
    p.splitToning.shadowSat !== 0 ||
    p.splitToning.balance !== 0 ||
    p.grain.amount !== 0 ||
    p.vignette.amount !== 0
  ) {
    return true;
  }
  const h = p.hsl;
  for (const key of Object.keys(h) as Array<keyof typeof h>) {
    const ch = h[key];
    if (ch.h !== 0 || ch.s !== 0 || ch.l !== 0) return true;
  }
  return false;
}

export default function App() {
  const { t, fmt } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [customPresets, setCustomPresets] = useState<PresetDefinition[]>(() =>
    loadStoredCustomPresets()
  );

  // WebGL GPU handles real-time preview (<2ms); Web Worker handles live RGB histogram (and CPU fallback if needed)
  const [webglActive, setWebglActive] = useState(true);
  const [processedPixels, setProcessedPixels] = useState<Uint8ClampedArray | null>(null);
  const [processedSize, setProcessedSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });
  const [histogram, setHistogram] = useState<HistogramData | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);

  // Live preset thumbnail previews + per-photo cache for instant switching across 45+ presets
  const [selectedPresetCategory, setSelectedPresetCategory] = useState<
    PresetCategory | 'all'
  >('all');
  const [presetPreviews, setPresetPreviews] = useState<Record<string, string>>({});
  const [isGeneratingThumbnails, setIsGeneratingThumbnails] = useState(false);
  const thumbnailCacheRef = useRef<Map<string, Record<string, string>>>(new Map());

  // Interactive Crop, Aspect Ratio & Transform UI state
  const [isCropMode, setIsCropMode] = useState(false);
  const [cropGrid, setCropGrid] = useState<CropGridOverlay>('thirds');
  const [isStraightening, setIsStraightening] = useState(false);
  const [syncIncludeCrop, setSyncIncludeCrop] = useState(false);

  // Export modal & batch state
  const [exportOpen, setExportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    format: 'image/jpeg',
    quality: 92,
    scaleMode: 'original',
    prefix: 'LumaBatch_',
    scope: 'all',
    destination: 'zip',
  });
  const [batchProgress, setBatchProgress] = useState<BatchProgress>({
    running: false,
    completed: 0,
    total: 0,
    percentage: 0,
    currentFileName: '',
    phase: 'idle',
  });
  const cancelSignalRef = useRef<{ cancelled: boolean }>({ cancelled: false });

  // Subtle completion / status toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const allPresets = useMemo(
    () => [...BUILT_IN_PRESETS, ...customPresets],
    [customPresets]
  );

  // IndexedDB session restoration state
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const sessionRestoredRef = useRef(false);
  const latestStateRef = useRef<{
    photos: PhotoItem[];
    activePhotoId: string | null;
    selectedPresetCategory: PresetCategory | 'all';
    exportConfig: ExportConfig;
    syncIncludeCrop: boolean;
  }>({
    photos,
    activePhotoId,
    selectedPresetCategory,
    exportConfig,
    syncIncludeCrop,
  });
  latestStateRef.current = {
    photos,
    activePhotoId,
    selectedPresetCategory,
    exportConfig,
    syncIncludeCrop,
  };

  // Restore saved local session (photos, active selection, presets & edits) from IndexedDB on boot
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { records, sessionMeta } = await loadSessionFromDb();
        if (!mounted) return;
        if (records.length > 0) {
          const restored = await Promise.all(
            records.map(({ meta, blob }) => restorePhotoItemFromStored(meta, blob))
          );
          if (!mounted) {
            restored.forEach((p) => URL.revokeObjectURL(p.sourceUrl));
            return;
          }
          setPhotos(restored);
          const restoredActiveId =
            sessionMeta?.activePhotoId &&
            restored.some((p) => p.id === sessionMeta.activePhotoId)
              ? sessionMeta.activePhotoId
              : restored[0].id;
          setActivePhotoId(restoredActiveId);
          showToast(
            restored.length === 1
              ? tRef.current.toasts.sessionRestoredOne
              : fmt(tRef.current.toasts.sessionRestoredMany, { count: restored.length })
          );
        }
        if (sessionMeta?.selectedPresetCategory) {
          setSelectedPresetCategory(sessionMeta.selectedPresetCategory);
        }
        if (sessionMeta?.exportConfig) {
          setExportConfig(sessionMeta.exportConfig);
        }
        if (typeof sessionMeta?.syncIncludeCrop === 'boolean') {
          setSyncIncludeCrop(sessionMeta.syncIncludeCrop);
        }
      } catch (err) {
        console.warn('Could not restore session from IndexedDB:', err);
      } finally {
        if (mounted) {
          sessionRestoredRef.current = true;
          setIsRestoringSession(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [showToast, fmt]);

  // Debounced sync of lightweight edit metadata & session state to IndexedDB (never rewrites blobs)
  useEffect(() => {
    if (!sessionRestoredRef.current) return;
    const timer = window.setTimeout(() => {
      syncSessionEditsToDb(photos, {
        activePhotoId,
        selectedPresetCategory,
        exportConfig,
        syncIncludeCrop,
      }).catch(() => {
        // Ignore transient quota/background errors
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [photos, activePhotoId, selectedPresetCategory, exportConfig, syncIncludeCrop]);

  // Flush pending lightweight metadata immediately when leaving or hiding the page
  useEffect(() => {
    const flush = () => {
      if (!sessionRestoredRef.current) return;
      const s = latestStateRef.current;
      syncSessionEditsToDb(s.photos, {
        activePhotoId: s.activePhotoId,
        selectedPresetCategory: s.selectedPresetCategory,
        exportConfig: s.exportConfig,
        syncIncludeCrop: s.syncIncludeCrop,
      }).catch(() => {});
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  // Persist custom presets to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [customPresets]);

  const activePhoto = useMemo(
    () => photos.find((p) => p.id === activePhotoId) ?? null,
    [photos, activePhotoId]
  );

  const activePreset = useMemo(() => {
    if (!activePhoto?.presetId) return null;
    return allPresets.find((p) => p.id === activePhoto.presetId) ?? null;
  }, [activePhoto?.presetId, allPresets]);

  const effectiveParams = useMemo(() => {
    if (!activePhoto) return createNeutralParams();
    return resolveEffectiveParameters(
      activePreset,
      activePhoto.presetStrength,
      activePhoto.manualAdjustments,
      activePhoto.customCurveOverride
    );
  }, [activePhoto, activePreset]);

  // Compute live RGB histogram (on fast small buffer when WebGL GPU renders preview, or full proxy if CPU fallback)
  useEffect(() => {
    if (!activePhoto) {
      setProcessedPixels(null);
      setHistogram(null);
      setIsRenderingPreview(false);
      return;
    }

    let cancelled = false;
    const srcPixels = webglActive ? activePhoto.smallPixels : activePhoto.proxyPixels;
    const srcW = webglActive ? activePhoto.smallWidth : activePhoto.proxyWidth;
    const srcH = webglActive ? activePhoto.smallHeight : activePhoto.proxyHeight;

    if (!webglActive) setIsRenderingPreview(true);

    imageWorkerPool
      .renderPreview(srcPixels, srcW, srcH, effectiveParams)
      .then((res) => {
        if (cancelled || !res) return;
        if (!webglActive) {
          setProcessedPixels(res.pixels);
          setProcessedSize({ w: res.width, h: res.height });
          setIsRenderingPreview(false);
        }
        setHistogram(res.histogram);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Preview/histogram worker error:', err);
        setIsRenderingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    webglActive,
    activePhoto?.id,
    activePhoto?.smallPixels,
    activePhoto?.smallWidth,
    activePhoto?.smallHeight,
    activePhoto?.proxyPixels,
    activePhoto?.proxyWidth,
    activePhoto?.proxyHeight,
    effectiveParams,
  ]);

  // Generate live preset thumbnails on the active photo with per-photo caching and category priority
  useEffect(() => {
    if (!activePhoto) {
      setPresetPreviews({});
      return;
    }

    let cancelled = false;
    const photoId = activePhoto.id;
    const existingCache = thumbnailCacheRef.current.get(photoId) ?? {};
    setPresetPreviews({ ...existingCache });

    const missingPresets = allPresets.filter((p) => !existingCache[p.id]);
    if (missingPresets.length === 0) {
      setIsGeneratingThumbnails(false);
      return;
    }

    // Prioritize presets in the currently selected category so visible thumbnails appear first
    const prioritized =
      selectedPresetCategory === 'all'
        ? missingPresets
        : [
            ...missingPresets.filter((p) => p.category === selectedPresetCategory),
            ...missingPresets.filter((p) => p.category !== selectedPresetCategory),
          ];

    setIsGeneratingThumbnails(true);
    const smallPixels = activePhoto.smallPixels;
    const sw = activePhoto.smallWidth;
    const sh = activePhoto.smallHeight;

    Promise.all(
      prioritized.map((preset) =>
        imageWorkerPool
          .renderPresetThumbnail(preset.id, smallPixels, sw, sh, preset.params)
          .then((dataUrl) => {
            const currentCache = thumbnailCacheRef.current.get(photoId) ?? {};
            currentCache[preset.id] = dataUrl;
            thumbnailCacheRef.current.set(photoId, currentCache);
            if (!cancelled) {
              setPresetPreviews((prev) => ({ ...prev, [preset.id]: dataUrl }));
            }
          })
          .catch(() => {
            // Silently ignore cancelled thumbnail tasks when switching photos quickly
          })
      )
    ).finally(() => {
      if (!cancelled) setIsGeneratingThumbnails(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activePhoto?.id, allPresets, selectedPresetCategory]);

  // Helper to update active photo state cleanly
  const updateActivePhoto = useCallback(
    (updater: (photo: PhotoItem) => PhotoItem) => {
      if (!activePhotoId) return;
      setPhotos((prev) =>
        prev.map((item) => (item.id === activePhotoId ? updater(item) : item))
      );
    },
    [activePhotoId]
  );

  // Import user files (Drag & Drop or File Input)
  const handleFilesAdded = useCallback(
    async (fileList: FileList | File[]) => {
      const validFiles = Array.from(fileList).filter((f) =>
        f.type.startsWith('image/')
      );
      if (validFiles.length === 0) {
        showToast(t.toasts.invalidImageFiles);
        return;
      }

      try {
        const created = await Promise.all(
          validFiles.map((file) => createPhotoItemFromFile(file))
        );
        const startOrder = latestStateRef.current.photos.length;
        setPhotos((prev) => [...prev, ...created]);
        setActivePhotoId(created[0].id);
        // Save binary blobs write-once to IndexedDB in background
        saveImportedPhotosToDb(created, startOrder).catch(() => {
          showToast(t.toasts.localStorageFull);
        });
        showToast(
          created.length === 1
            ? fmt(t.toasts.importedOne, { name: created[0].name })
            : fmt(t.toasts.importedMany, { count: created.length })
        );
      } catch (err) {
        console.error(err);
        showToast(t.toasts.loadSomeFailed);
      }
    },
    [showToast, t, fmt]
  );

  const handleSelectPreset = useCallback(
    (presetId: string | null) => {
      updateActivePhoto((photo) => {
        const hasEdits =
          presetId !== null ||
          hasManualEdits(photo.manualAdjustments) ||
          photo.customCurveOverride !== null ||
          hasCropEdits(photo.crop);
        return {
          ...photo,
          presetId,
          presetStrength: 100,
          customCurveOverride: null,
          status: hasEdits ? 'applied' : 'pending',
        };
      });
    },
    [updateActivePhoto]
  );

  const handleChangePresetStrength = useCallback(
    (strength: number) => {
      updateActivePhoto((photo) => ({
        ...photo,
        presetStrength: strength,
        status:
          (photo.presetId && strength > 0) ||
          hasManualEdits(photo.manualAdjustments) ||
          hasCropEdits(photo.crop)
            ? 'applied'
            : 'pending',
      }));
    },
    [updateActivePhoto]
  );

  const handleUpdateManual = useCallback(
    (updater: (prev: EditParameters) => EditParameters) => {
      updateActivePhoto((photo) => {
        const nextManual = updater(photo.manualAdjustments);
        const applied =
          photo.presetId !== null ||
          hasManualEdits(nextManual) ||
          photo.customCurveOverride !== null ||
          hasCropEdits(photo.crop);
        return {
          ...photo,
          manualAdjustments: nextManual,
          status: applied ? 'applied' : 'pending',
        };
      });
    },
    [updateActivePhoto]
  );

  const handleUpdateCrop = useCallback(
    (updater: (prev: CropTransform) => CropTransform) => {
      updateActivePhoto((photo) => {
        const nextCrop = updater(photo.crop);
        const applied =
          photo.presetId !== null ||
          hasManualEdits(photo.manualAdjustments) ||
          photo.customCurveOverride !== null ||
          hasCropEdits(nextCrop);
        return {
          ...photo,
          crop: nextCrop,
          status: applied ? 'applied' : 'pending',
        };
      });
    },
    [updateActivePhoto]
  );

  const handleResetCrop = useCallback(() => {
    updateActivePhoto((photo) => {
      const nextCrop = createDefaultCrop();
      const applied =
        photo.presetId !== null ||
        hasManualEdits(photo.manualAdjustments) ||
        photo.customCurveOverride !== null;
      return {
        ...photo,
        crop: nextCrop,
        status: applied ? 'applied' : 'pending',
      };
    });
    showToast(t.toasts.cropReset);
  }, [updateActivePhoto, showToast, t]);

  const handleUpdateCurve = useCallback(
    (points: CurvePoint[]) => {
      updateActivePhoto((photo) => ({
        ...photo,
        customCurveOverride: points,
        status: 'applied',
      }));
    },
    [updateActivePhoto]
  );

  const handleResetCurve = useCallback(() => {
    updateActivePhoto((photo) => ({
      ...photo,
      customCurveOverride: null,
    }));
  }, [updateActivePhoto]);

  const handleResetManual = useCallback(() => {
    updateActivePhoto((photo) => ({
      ...photo,
      manualAdjustments: createNeutralParams(),
      customCurveOverride: null,
      status: photo.presetId || hasCropEdits(photo.crop) ? 'applied' : 'pending',
    }));
    showToast(t.toasts.manualReset);
  }, [updateActivePhoto, showToast, t]);

  const handleResetActive = useCallback(() => {
    setIsCropMode(false);
    updateActivePhoto((photo) => ({
      ...photo,
      presetId: null,
      presetStrength: 100,
      manualAdjustments: createNeutralParams(),
      customCurveOverride: null,
      crop: createDefaultCrop(),
      status: 'pending',
    }));
    showToast(t.toasts.photoReset);
  }, [updateActivePhoto, showToast, t]);

  const handleApplyToAll = useCallback(() => {
    if (!activePhoto) return;
    const clonedManual: EditParameters = JSON.parse(
      JSON.stringify(activePhoto.manualAdjustments)
    );
    const clonedCurve = activePhoto.customCurveOverride
      ? activePhoto.customCurveOverride.map((pt) => ({ ...pt }))
      : null;
    const hasColorEdits =
      activePhoto.presetId !== null ||
      hasManualEdits(clonedManual) ||
      clonedCurve !== null;

    setPhotos((prev) =>
      prev.map((item) => {
        const nextCrop = syncIncludeCrop
          ? adaptCropForTargetPhoto(activePhoto.crop, item.width, item.height)
          : item.crop;
        const applied = hasColorEdits || hasCropEdits(nextCrop);
        return {
          ...item,
          presetId: activePhoto.presetId,
          presetStrength: activePhoto.presetStrength,
          manualAdjustments: JSON.parse(JSON.stringify(clonedManual)),
          customCurveOverride: clonedCurve ? clonedCurve.map((pt) => ({ ...pt })) : null,
          crop: nextCrop,
          status: applied ? 'applied' : 'pending',
        };
      })
    );
    showToast(
      fmt(syncIncludeCrop ? t.toasts.appliedToAllWithCrop : t.toasts.appliedToAll, {
        count: photos.length,
      })
    );
  }, [activePhoto, photos.length, syncIncludeCrop, showToast, t, fmt]);

  const handleApplyPresetToBatch = useCallback(
    (presetId: string) => {
      const preset = allPresets.find((p) => p.id === presetId);
      if (!preset) return;
      setPhotos((prev) =>
        prev.map((item) => ({
          ...item,
          presetId,
          presetStrength: 100,
          manualAdjustments: createNeutralParams(),
          customCurveOverride: null,
          status: 'applied',
        }))
      );
      showToast(
        fmt(t.toasts.presetAppliedToBatch, {
          name: preset.name,
          count: photos.length,
        })
      );
    },
    [allPresets, photos.length, showToast, t, fmt]
  );

  const handleApplyActiveToSelected = useCallback(() => {
    if (!activePhoto) return;
    const count = photos.filter((p) => p.selected).length;
    if (count === 0) return;

    const clonedManual: EditParameters = JSON.parse(
      JSON.stringify(activePhoto.manualAdjustments)
    );
    const clonedCurve = activePhoto.customCurveOverride
      ? activePhoto.customCurveOverride.map((pt) => ({ ...pt }))
      : null;
    const hasColorEdits =
      activePhoto.presetId !== null ||
      hasManualEdits(clonedManual) ||
      clonedCurve !== null;

    setPhotos((prev) =>
      prev.map((item) => {
        if (!item.selected) return item;
        const nextCrop = syncIncludeCrop
          ? adaptCropForTargetPhoto(activePhoto.crop, item.width, item.height)
          : item.crop;
        const applied = hasColorEdits || hasCropEdits(nextCrop);
        return {
          ...item,
          presetId: activePhoto.presetId,
          presetStrength: activePhoto.presetStrength,
          manualAdjustments: JSON.parse(JSON.stringify(clonedManual)),
          customCurveOverride: clonedCurve
            ? clonedCurve.map((pt) => ({ ...pt }))
            : null,
          crop: nextCrop,
          status: applied ? 'applied' : 'pending',
        };
      })
    );
    showToast(
      fmt(
        syncIncludeCrop
          ? t.toasts.appliedToSelectedWithCrop
          : t.toasts.appliedToSelected,
        { count }
      )
    );
  }, [activePhoto, photos, syncIncludeCrop, showToast, t, fmt]);

  const handleSaveCustomPreset = useCallback(
    (name: string) => {
      if (!activePhoto) return;
      const newPreset: PresetDefinition = {
        id: `custom-${Date.now()}`,
        name,
        subtitle: t.toasts.customPresetSubtitle,
        category: 'custom',
        description: t.toasts.customPresetDescription,
        isCustom: true,
        params: JSON.parse(JSON.stringify(effectiveParams)),
      };
      setCustomPresets((prev) => [newPreset, ...prev]);
      updateActivePhoto((photo) => ({
        ...photo,
        presetId: newPreset.id,
        presetStrength: 100,
        manualAdjustments: createNeutralParams(),
        customCurveOverride: null,
        status: 'applied',
      }));
      showToast(fmt(t.toasts.presetSaved, { name }));
    },
    [activePhoto, effectiveParams, updateActivePhoto, showToast, t, fmt]
  );

  const handleDeleteCustomPreset = useCallback(
    (presetId: string) => {
      setCustomPresets((prev) => prev.filter((p) => p.id !== presetId));
      setPhotos((prev) =>
        prev.map((item) =>
          item.presetId === presetId ? { ...item, presetId: null } : item
        )
      );
      showToast(t.toasts.presetDeleted);
    },
    [showToast, t]
  );

  const handleExportCustomPresets = useCallback(() => {
    const blob = new Blob([JSON.stringify(customPresets, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = t.toasts.customPresetsFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(t.toasts.presetsExported);
  }, [customPresets, showToast, t]);

  const handleImportCustomPresets = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        const valid: PresetDefinition[] = parsed
          .filter((p) => p && typeof p.name === 'string' && p.params)
          .map((p, i) => ({
            ...p,
            id: `custom-imp-${Date.now()}-${i}`,
            category: 'custom' as const,
            isCustom: true,
          }));
        if (valid.length === 0) throw new Error('No valid presets');
        setCustomPresets((prev) => [...valid, ...prev]);
        showToast(fmt(t.toasts.presetsImported, { count: valid.length }));
      } catch {
        showToast(t.toasts.invalidJsonPresets);
      }
    },
    [showToast, t, fmt]
  );

  const handleToggleSelection = useCallback((photoId: string) => {
    setPhotos((prev) =>
      prev.map((item) =>
        item.id === photoId ? { ...item, selected: !item.selected } : item
      )
    );
  }, []);

  const handleSelectAll = useCallback((select: boolean) => {
    setPhotos((prev) => prev.map((item) => ({ ...item, selected: select })));
  }, []);

  const handleRemovePhoto = useCallback(
    (photoId: string) => {
      thumbnailCacheRef.current.delete(photoId);
      deletePhotoFromDb(photoId).catch(() => {});
      setPhotos((prev) => {
        const target = prev.find((p) => p.id === photoId);
        if (target && !target.isSample) {
          URL.revokeObjectURL(target.sourceUrl);
        }
        const next = prev.filter((p) => p.id !== photoId);
        if (activePhotoId === photoId) {
          setActivePhotoId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activePhotoId]
  );

  const handleClearSession = useCallback(() => {
    latestStateRef.current.photos.forEach((p) => {
      if (!p.isSample) URL.revokeObjectURL(p.sourceUrl);
    });
    thumbnailCacheRef.current.clear();
    setIsCropMode(false);
    setPhotos([]);
    setActivePhotoId(null);
    setProcessedPixels(null);
    setHistogram(null);
    setPresetPreviews({});
    clearSessionDb().catch(() => {});
    showToast(t.toasts.sessionCleared);
  }, [showToast, t]);

  const handleStartExport = useCallback(async () => {
    cancelSignalRef.current = { cancelled: false };
    try {
      const result = await runBatchExport(
        photos,
        allPresets,
        exportConfig,
        (prog) => setBatchProgress(prog),
        cancelSignalRef.current,
        t.exportRuntime
      );
      if (result.exportedCount > 0) {
        showToast(
          result.destinationUsed === 'folder'
            ? fmt(t.toasts.exportedToFolder, { count: result.exportedCount })
            : fmt(t.toasts.exportedToZip, { count: result.exportedCount })
        );
      }
    } catch (err) {
      setBatchProgress((prev) => ({
        ...prev,
        running: false,
        phase: 'error',
        errorMessage:
          err instanceof Error ? err.message : t.toasts.unexpectedExportError,
      }));
    }
  }, [photos, allPresets, exportConfig, showToast, t, fmt]);

  const handleCancelExport = useCallback(() => {
    cancelSignalRef.current.cancelled = true;
    imageWorkerPool.clearQueuedTasks();
  }, []);

  const appliedCount = useMemo(
    () => photos.filter((p) => p.status === 'applied').length,
    [photos]
  );
  const selectedCount = useMemo(
    () => photos.filter((p) => p.selected).length,
    [photos]
  );

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0D0E10] text-[#E6E8EC] flex flex-col">
      {/* Hidden native multi-file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFilesAdded(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Top Action Bar */}
      <TopBar
        photoCount={photos.length}
        appliedCount={appliedCount}
        hasActivePhoto={Boolean(activePhoto)}
        batchProgress={batchProgress}
        onImportClick={() => fileInputRef.current?.click()}
        onApplyToAll={handleApplyToAll}
        onResetActive={handleResetActive}
        onOpenExport={() => setExportOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Main 3-Column Darkroom Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <PresetPanel
          presets={allPresets}
          activePresetId={activePhoto?.presetId ?? null}
          selectedCategory={selectedPresetCategory}
          previewMap={presetPreviews}
          isGeneratingPreviews={isGeneratingThumbnails}
          hasActivePhoto={Boolean(activePhoto)}
          onSelectCategory={setSelectedPresetCategory}
          onSelectPreset={handleSelectPreset}
          onApplyPresetToBatch={handleApplyPresetToBatch}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          onExportCustomPresets={handleExportCustomPresets}
          onImportCustomPresets={handleImportCustomPresets}
        />

        <ImageViewer
          photo={activePhoto}
          effectiveParams={effectiveParams}
          processedPixels={processedPixels}
          processedWidth={processedSize.w}
          processedHeight={processedSize.h}
          activePresetName={activePreset?.name ?? null}
          isRendering={isRenderingPreview}
          isCropMode={isCropMode}
          cropGrid={cropGrid}
          isStraightening={isStraightening}
          onToggleCropMode={setIsCropMode}
          onChangeCropGrid={setCropGrid}
          onUpdateCrop={handleUpdateCrop}
          onWebGLStatusChange={setWebglActive}
          onFilesDropped={handleFilesAdded}
          onImportClick={() => fileInputRef.current?.click()}
        />

        <AdjustmentPanel
          hasActivePhoto={Boolean(activePhoto)}
          photoWidth={activePhoto?.width ?? 1}
          photoHeight={activePhoto?.height ?? 1}
          activePresetName={activePreset?.name ?? null}
          presetStrength={activePhoto?.presetStrength ?? 100}
          manual={activePhoto?.manualAdjustments ?? createNeutralParams()}
          effective={effectiveParams}
          histogram={histogram}
          crop={activePhoto?.crop ?? createDefaultCrop()}
          isCropMode={isCropMode}
          cropGrid={cropGrid}
          syncIncludeCrop={syncIncludeCrop}
          onToggleCropMode={setIsCropMode}
          onChangeCropGrid={setCropGrid}
          onUpdateCrop={handleUpdateCrop}
          onResetCrop={handleResetCrop}
          onToggleSyncIncludeCrop={setSyncIncludeCrop}
          onStraighteningChange={setIsStraightening}
          onChangePresetStrength={handleChangePresetStrength}
          onUpdateManual={handleUpdateManual}
          onUpdateCurve={handleUpdateCurve}
          onResetCurve={handleResetCurve}
          onResetManual={handleResetManual}
          onSaveCustomPreset={handleSaveCustomPreset}
        />
      </div>

      {/* Bottom Filmstrip */}
      <Filmstrip
        photos={photos}
        activePhotoId={activePhotoId}
        presets={allPresets}
        syncIncludeCrop={syncIncludeCrop}
        onToggleSyncIncludeCrop={setSyncIncludeCrop}
        onSelectActive={setActivePhotoId}
        onToggleSelection={handleToggleSelection}
        onSelectAll={handleSelectAll}
        onApplyActiveToSelected={handleApplyActiveToSelected}
        onRemovePhoto={handleRemovePhoto}
        onClearSession={handleClearSession}
        onImportClick={() => fileInputRef.current?.click()}
      />

      {/* Subtle Session Restoration Indicator */}
      {isRestoringSession && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[170px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-md bg-[#1D2027] border border-[#323846] text-xs font-medium text-[#C6CCD6] shadow-xl pointer-events-none"
        >
          {t.toasts.restoringSession}
        </div>
      )}

      {/* Batch Export Modal */}
      <ExportModal
        isOpen={exportOpen}
        totalCount={photos.length}
        selectedCount={selectedCount}
        sampleFileName={activePhoto?.name ?? t.exportModal.sampleFileFallback}
        config={exportConfig}
        progress={batchProgress}
        onChangeConfig={setExportConfig}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        onClose={() => setExportOpen(false)}
      />

      {/* About & Attribution Modal */}
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Subtle Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[170px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-md bg-[#1D2027] border border-[#323846] text-xs font-medium text-[#F3F4F6] shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
