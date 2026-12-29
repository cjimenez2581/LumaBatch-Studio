import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Crop,
  Eye,
  Grid3X3,
  Maximize2,
  Move,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WebGLPhotoRenderer } from '../engine/webglRenderer';
import { useI18n } from '../i18n/I18nContext';
import {
  CropGridOverlay,
  CropTransform,
  EditParameters,
  PhotoItem,
} from '../types/editor';
import {
  CropHandle,
  getCroppedOutputDimensions,
  getRotatedBaseDimensions,
  hasCropEdits,
  moveCropByDelta,
  resizeCropByHandle,
} from '../utils/cropGeometry';

type ViewMode = 'split' | 'after' | 'before';

interface ImageViewerProps {
  photo: PhotoItem | null;
  effectiveParams: EditParameters;
  processedPixels: Uint8ClampedArray | null;
  processedWidth: number;
  processedHeight: number;
  activePresetName: string | null;
  isRendering: boolean;
  isCropMode: boolean;
  cropGrid: CropGridOverlay;
  isStraightening: boolean;
  onToggleCropMode: (active: boolean) => void;
  onChangeCropGrid: (grid: CropGridOverlay) => void;
  onUpdateCrop: (updater: (prev: CropTransform) => CropTransform) => void;
  onWebGLStatusChange?: (active: boolean) => void;
  onFilesDropped: (files: FileList | File[]) => void;
  onImportClick: () => void;
}

const HANDLE_CURSORS: Record<CropHandle, string> = {
  nw: 'cursor-nwse-resize',
  se: 'cursor-nwse-resize',
  ne: 'cursor-nesw-resize',
  sw: 'cursor-nesw-resize',
  n: 'cursor-ns-resize',
  s: 'cursor-ns-resize',
  e: 'cursor-ew-resize',
  w: 'cursor-ew-resize',
};

export const ImageViewer: React.FC<ImageViewerProps> = ({
  photo,
  effectiveParams,
  processedPixels,
  processedWidth,
  processedHeight,
  activePresetName,
  isRendering,
  isCropMode,
  cropGrid,
  isStraightening,
  onToggleCropMode,
  onChangeCropGrid,
  onUpdateCrop,
  onWebGLStatusChange,
  onFilesDropped,
  onImportClick,
}) => {
  const { t, fmt } = useI18n();
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [splitPos, setSplitPos] = useState<number>(50); // percentage 0..100
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [peekingBefore, setPeekingBefore] = useState(false);
  const [useWebGL, setUseWebGL] = useState<boolean>(true);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 800, h: 600 });
  const [activeDragKind, setActiveDragKind] = useState<'move' | CropHandle | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const imageFrameRef = useRef<HTMLDivElement>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement>(null);
  const webglRef = useRef<WebGLPhotoRenderer | null>(null);
  const latestParamsRef = useRef<EditParameters>(effectiveParams);
  latestParamsRef.current = effectiveParams;

  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });

  const cropDragRef = useRef<{
    kind: 'move' | CropHandle;
    startX: number;
    startY: number;
    startCrop: CropTransform;
    frameW: number;
    frameH: number;
    baseW: number;
    baseH: number;
  } | null>(null);

  const hasPhoto = Boolean(photo);

  // Observe stage container size so cropped & transformed frames always fit cleanly
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Reset zoom/pan when switching photos or entering crop mode
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [photo?.id, isCropMode]);

  // Keyboard shortcuts: R to toggle crop mode, Enter / Escape to exit crop mode
  useEffect(() => {
    if (!hasPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onToggleCropMode(!isCropMode);
      } else if (isCropMode && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        onToggleCropMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasPhoto, isCropMode, onToggleCropMode]);

  // Draw original proxy pixels to before canvas ONLY when switching photo
  useEffect(() => {
    const canvas = beforeCanvasRef.current;
    if (!canvas || !photo) return;
    canvas.width = photo.proxyWidth;
    canvas.height = photo.proxyHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = new ImageData(
      new Uint8ClampedArray(photo.proxyPixels),
      photo.proxyWidth,
      photo.proxyHeight
    );
    ctx.putImageData(imgData, 0, 0);
  }, [photo?.id, photo?.proxyPixels, photo?.proxyWidth, photo?.proxyHeight]);

  // Initialize WebGL GPU renderer synchronously on canvas mount
  useLayoutEffect(() => {
    if (!hasPhoto) {
      if (webglRef.current) {
        webglRef.current.dispose();
        webglRef.current = null;
      }
      return;
    }
    const canvas = afterCanvasRef.current;
    if (!canvas) return;

    const renderer = WebGLPhotoRenderer.create(canvas);
    if (renderer) {
      webglRef.current = renderer;
      setUseWebGL(true);
      onWebGLStatusChange?.(true);
    } else {
      webglRef.current = null;
      setUseWebGL(false);
      onWebGLStatusChange?.(false);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      webglRef.current = null;
      setUseWebGL(false);
      onWebGLStatusChange?.(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (webglRef.current) {
        webglRef.current.dispose();
        webglRef.current = null;
      }
    };
  }, [hasPhoto, onWebGLStatusChange]);

  // Upload active photo pixels to GPU texture ONCE per photo switch and render immediately
  useLayoutEffect(() => {
    if (!photo || !webglRef.current) return;
    webglRef.current.setImage(
      photo.proxyPixels,
      photo.proxyWidth,
      photo.proxyHeight
    );
    webglRef.current.render(latestParamsRef.current);
  }, [photo?.id, photo?.proxyPixels, photo?.proxyWidth, photo?.proxyHeight, useWebGL]);

  // Real-time GPU render on every setting/slider/curve/HSL change (< 2ms, 60–120 FPS)
  useLayoutEffect(() => {
    if (!photo || !webglRef.current) return;
    webglRef.current.render(effectiveParams);
  }, [photo?.id, effectiveParams, useWebGL]);

  // Automatic 2D Canvas fallback only when WebGL is unavailable
  useEffect(() => {
    if (useWebGL) return;
    const canvas = afterCanvasRef.current;
    if (!canvas || !photo) return;
    if (processedPixels && processedWidth > 0 && processedHeight > 0) {
      canvas.width = processedWidth;
      canvas.height = processedHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const imgData = new ImageData(
        new Uint8ClampedArray(processedPixels),
        processedWidth,
        processedHeight
      );
      ctx.putImageData(imgData, 0, 0);
    } else {
      canvas.width = photo.proxyWidth;
      canvas.height = photo.proxyHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const imgData = new ImageData(
        new Uint8ClampedArray(photo.proxyPixels),
        photo.proxyWidth,
        photo.proxyHeight
      );
      ctx.putImageData(imgData, 0, 0);
    }
  }, [
    useWebGL,
    photo?.id,
    photo?.proxyPixels,
    photo?.proxyWidth,
    photo?.proxyHeight,
    processedPixels,
    processedWidth,
    processedHeight,
  ]);

  // Split divider pointer tracking
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const frame = imageFrameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(2, Math.min(98, pct)));
  }, []);

  useEffect(() => {
    if (!isDraggingSplit) return;
    const onMove = (e: PointerEvent) => {
      updateSplitFromClientX(e.clientX);
    };
    const onUp = () => setIsDraggingSplit(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDraggingSplit, updateSplitFromClientX]);

  // Pan tracking when zoomed in
  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    };
    const onUp = () => setIsPanning(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isPanning]);

  // Interactive crop drag / resize tracking
  useEffect(() => {
    if (!activeDragKind) return;
    const onMove = (e: PointerEvent) => {
      const drag = cropDragRef.current;
      if (!drag) return;
      const dxNorm = (e.clientX - drag.startX) / Math.max(1, drag.frameW);
      const dyNorm = (e.clientY - drag.startY) / Math.max(1, drag.frameH);
      onUpdateCrop(() =>
        drag.kind === 'move'
          ? moveCropByDelta(drag.startCrop, dxNorm, dyNorm, drag.baseW, drag.baseH)
          : resizeCropByHandle(
              drag.startCrop,
              drag.kind,
              dxNorm,
              dyNorm,
              drag.baseW,
              drag.baseH
            )
      );
    };
    const onUp = () => {
      cropDragRef.current = null;
      setActiveDragKind(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [activeDragKind, onUpdateCrop]);

  const handleStageWheel = (e: React.WheelEvent) => {
    if (!photo || isCropMode) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((prev) => {
      const next = Math.max(0.5, Math.min(4, Number((prev * factor).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleZoomPreset = (target: number) => {
    setZoom(target);
    if (target <= 1) setPan({ x: 0, y: 0 });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesDropped(e.dataTransfer.files);
    }
  };

  const effectiveMode: ViewMode = isCropMode
    ? 'after'
    : peekingBefore
      ? 'before'
      : viewMode;

  // Compute exact viewport geometry matching the Web Worker export transform stack
  const crop = photo?.crop;
  const srcW = photo?.proxyWidth ?? 1;
  const srcH = photo?.proxyHeight ?? 1;
  const { baseW, baseH } = crop
    ? getRotatedBaseDimensions(srcW, srcH, crop.rotation90)
    : { baseW: srcW, baseH: srcH };

  const cropPxW = crop ? Math.max(1, crop.width * baseW) : baseW;
  const cropPxH = crop ? Math.max(1, crop.height * baseH) : baseH;
  const cropCenterX = crop ? (crop.x + crop.width / 2 - 0.5) * baseW : 0;
  const cropCenterY = crop ? (crop.y + crop.height / 2 - 0.5) * baseH : 0;

  const availW = Math.max(120, stageSize.w - (isCropMode ? 72 : 40));
  const availH = Math.max(120, stageSize.h - (isCropMode ? 72 : 40));

  const fitScale = isCropMode
    ? Math.min(availW / baseW, availH / baseH)
    : Math.min(availW / cropPxW, availH / cropPxH);

  const frameW = Math.max(1, (isCropMode ? baseW : cropPxW) * fitScale);
  const frameH = Math.max(1, (isCropMode ? baseH : cropPxH) * fitScale);
  const mediaW = srcW * fitScale;
  const mediaH = srcH * fitScale;

  const mediaTransform = crop
    ? isCropMode
      ? `translate(-50%, -50%) rotate(${crop.straighten}deg) scale(${crop.flipH ? -1 : 1}, ${crop.flipV ? -1 : 1}) rotate(${crop.rotation90}deg)`
      : `translate(-50%, -50%) translate(${-cropCenterX * fitScale}px, ${-cropCenterY * fitScale}px) rotate(${crop.straighten}deg) scale(${crop.flipH ? -1 : 1}, ${crop.flipV ? -1 : 1}) rotate(${crop.rotation90}deg)`
    : 'translate(-50%, -50%)';

  const startCropDrag = (kind: 'move' | CropHandle, e: React.PointerEvent) => {
    if (!photo) return;
    e.preventDefault();
    e.stopPropagation();
    cropDragRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: {
        ...photo.crop,
        customAspect: { ...photo.crop.customAspect },
      },
      frameW,
      frameH,
      baseW,
      baseH,
    };
    setActiveDragKind(kind);
  };

  const photoHasCrop = photo ? hasCropEdits(photo.crop) : false;
  const outputDims = photo
    ? getCroppedOutputDimensions(photo.width, photo.height, photo.crop)
    : null;

  const cropMetaSummary =
    photo && photoHasCrop
      ? photo.crop.aspectPreset === 'custom'
        ? `${photo.crop.customAspect.width}:${photo.crop.customAspect.height}`
        : photo.crop.aspectPreset !== 'original' && photo.crop.aspectPreset !== 'free'
          ? photo.crop.aspectPreset
          : photo.crop.rotation90 !== 0
            ? `${photo.crop.rotation90}°`
            : Math.abs(photo.crop.straighten) > 0.05
              ? `${photo.crop.straighten > 0 ? '+' : ''}${photo.crop.straighten.toFixed(1)}°`
              : null
      : null;

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 min-w-0 bg-[#0D0E10] flex flex-col relative overflow-hidden select-none"
    >
      {/* Viewer Top Toolbar */}
      <div className="h-10 px-4 border-b border-[#22262E] bg-[#111316] flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          {/* View mode segmented buttons */}
          <div className="flex items-center gap-1 bg-[#0B0C0E] p-0.5 rounded-md border border-[#232730]">
            <button
              type="button"
              onClick={() => {
                if (isCropMode) onToggleCropMode(false);
                setViewMode('split');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                !isCropMode && viewMode === 'split'
                  ? 'bg-[#252A34] text-[#F3F4F6]'
                  : 'text-[#8C95A4] hover:text-[#E6E8EC]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{t.viewer.splitMode}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isCropMode) onToggleCropMode(false);
                setViewMode('after');
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                !isCropMode && viewMode === 'after'
                  ? 'bg-[#252A34] text-[#F3F4F6]'
                  : 'text-[#8C95A4] hover:text-[#E6E8EC]'
              }`}
            >
              {t.viewer.editedMode}
            </button>
            <button
              type="button"
              onClick={() => {
                if (isCropMode) onToggleCropMode(false);
                setViewMode('before');
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                !isCropMode && viewMode === 'before'
                  ? 'bg-[#252A34] text-[#F3F4F6]'
                  : 'text-[#8C95A4] hover:text-[#E6E8EC]'
              }`}
            >
              {t.viewer.originalMode}
            </button>
          </div>

          <div className="h-4 w-px bg-[#262A32]" />

          {/* Interactive Crop Mode Toggle */}
          <button
            type="button"
            disabled={!photo}
            onClick={() => onToggleCropMode(!isCropMode)}
            title={t.crop.cropModeTitle}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
              isCropMode
                ? 'bg-[#2A2213] border-[#E5A93B] text-[#E5A93B]'
                : photoHasCrop
                  ? 'bg-[#191C22] border-[#393D47] text-[#E5A93B] hover:border-[#E5A93B]/60'
                  : 'bg-[#15181D] border-[#262A32] text-[#C6CCD6] hover:text-white hover:bg-[#1C2028]'
            }`}
          >
            <Crop className="w-3.5 h-3.5" />
            <span>{t.crop.cropModeButton}</span>
          </button>

          {/* Grid selector & Done action while in Crop Mode */}
          {isCropMode && photo && (
            <>
              <div className="hidden lg:inline-flex items-center gap-1.5 bg-[#0B0C0E] border border-[#232730] rounded-md px-2 py-0.5">
                <Grid3X3 className="w-3 h-3 text-[#7D8593]" />
                <select
                  value={cropGrid}
                  onChange={(e) => onChangeCropGrid(e.target.value as CropGridOverlay)}
                  aria-label={t.crop.gridAria}
                  className="bg-transparent text-[11px] text-[#D5DAE2] focus:outline-none cursor-pointer"
                >
                  {(['thirds', 'golden', 'diagonal', 'none'] as CropGridOverlay[]).map(
                    (g) => (
                      <option key={g} value={g} className="bg-[#141619] text-[#E6E8EC]">
                        {t.crop.grids[g]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <button
                type="button"
                onClick={() => onToggleCropMode(false)}
                title={t.crop.doneTitle}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0D0E10] bg-[#E5A93B] hover:bg-[#F0B94E] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{t.crop.doneButton}</span>
              </button>
            </>
          )}
        </div>

        {/* Zoom & Peek controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isCropMode && (
            <>
              <button
                type="button"
                disabled={!photo}
                onPointerDown={() => setPeekingBefore(true)}
                onPointerUp={() => setPeekingBefore(false)}
                onPointerLeave={() => setPeekingBefore(false)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-[#9AA2B1] hover:text-[#F3F4F6] hover:bg-[#1C2028] rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
                title={t.viewer.peekOriginalTitle}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{t.viewer.peekOriginal}</span>
              </button>

              <div className="h-4 w-px bg-[#262A32] mx-1 hidden sm:block" />
            </>
          )}

          <button
            type="button"
            disabled={!photo || isCropMode}
            onClick={() => handleZoomPreset(Math.max(0.5, Number((zoom - 0.25).toFixed(2))))}
            aria-label={t.viewer.zoomOutAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-35"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!photo || isCropMode}
            onClick={() => handleZoomPreset(1)}
            className="px-2 py-1 font-mono text-[11px] text-[#D5DAE2] hover:bg-[#1C2028] rounded tabular-nums cursor-pointer disabled:opacity-35"
            title={t.viewer.zoomResetTitle}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            disabled={!photo || isCropMode}
            onClick={() => handleZoomPreset(Math.min(4, Number((zoom + 0.25).toFixed(2))))}
            aria-label={t.viewer.zoomInAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-35"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!photo || isCropMode}
            onClick={() => handleZoomPreset(zoom === 1 ? 2 : 1)}
            aria-label={t.viewer.zoomToggleAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-35"
            title={t.viewer.zoomToggleTitle}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Darkroom Viewport */}
      <div
        ref={stageRef}
        onWheel={handleStageWheel}
        onPointerDown={(e) => {
          if (!photo || isCropMode || zoom <= 1 || isDraggingSplit) return;
          setIsPanning(true);
          panStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
          };
        }}
        className={`flex-1 relative flex items-center justify-center p-5 overflow-hidden ${
          !isCropMode && zoom > 1
            ? isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : 'cursor-default'
        }`}
      >
        {!photo ? (
          /* Clean Empty State with Drag & Drop Zone */
          <div className="max-w-md w-full border border-dashed border-[#343A46] bg-[#121418] rounded-xl p-10 text-center space-y-4">
            <div className="w-11 h-11 rounded-lg bg-[#1B1F27] border border-[#2C323E] mx-auto flex items-center justify-center">
              <Upload className="w-5 h-5 text-[#E5A93B]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-base font-semibold text-[#F3F4F6]">
                {t.viewer.emptyTitle}
              </h2>
              <p className="text-xs text-[#8C95A4] leading-relaxed">
                {t.viewer.emptyDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={onImportClick}
              className="px-4 py-2 text-xs font-semibold text-[#0D0E10] bg-[#E5A93B] hover:bg-[#F0B94E] rounded-md transition-colors cursor-pointer"
            >
              {t.viewer.selectPhotos}
            </button>
          </div>
        ) : (
          <div
            ref={imageFrameRef}
            style={{
              width: `${frameW}px`,
              height: `${frameH}px`,
              transform: isCropMode
                ? 'none'
                : `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative shrink-0 shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-transform duration-75 will-change-transform"
          >
            {/* Clipped Media Viewport (Before + After canvases remain mounted across mode toggles) */}
            <div className="absolute inset-0 overflow-hidden rounded-[2px] bg-[#08090B]">
              {/* Base layer: Original (Before) */}
              <div
                style={{
                  width: `${mediaW}px`,
                  height: `${mediaH}px`,
                  transform: mediaTransform,
                }}
                className="absolute left-1/2 top-1/2 pointer-events-none"
              >
                <canvas
                  ref={beforeCanvasRef}
                  className="block w-full h-full"
                />
              </div>

              {/* Top layer: Processed (After) — clipPath stays on axis-aligned wrapper for WebGL compositor stability */}
              <div
                style={{
                  clipPath:
                    effectiveMode === 'split'
                      ? `inset(0 0 0 ${splitPos}%)`
                      : effectiveMode === 'before'
                        ? 'inset(0 0 0 100%)'
                        : 'inset(0 0 0 0)',
                }}
                className="absolute inset-0 pointer-events-none overflow-hidden"
              >
                <div
                  style={{
                    width: `${mediaW}px`,
                    height: `${mediaH}px`,
                    transform: mediaTransform,
                  }}
                  className="absolute left-1/2 top-1/2"
                >
                  <canvas
                    ref={afterCanvasRef}
                    className="block w-full h-full"
                  />
                </div>
              </div>
            </div>

            {/* Split-screen Before/After Labels & Draggable Handle (Normal Mode only) */}
            {!isCropMode && effectiveMode === 'split' && (
              <>
                <span className="absolute top-3 left-3 px-2 py-0.5 bg-black/65 backdrop-blur-sm text-[11px] font-medium text-[#E6E8EC] rounded pointer-events-none z-10">
                  {t.viewer.beforeLabel}
                </span>
                <span className="absolute top-3 right-3 px-2 py-0.5 bg-black/65 backdrop-blur-sm text-[11px] font-medium text-[#E5A93B] rounded pointer-events-none z-10">
                  {t.viewer.afterLabel}
                </span>

                {/* Vertical Divider Line + Handle */}
                <div
                  style={{ left: `${splitPos}%` }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setIsDraggingSplit(true);
                    updateSplitFromClientX(e.clientX);
                  }}
                  role="slider"
                  aria-label={t.viewer.splitSliderAria}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(splitPos)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') setSplitPos((p) => Math.max(2, p - 4));
                    if (e.key === 'ArrowRight') setSplitPos((p) => Math.min(98, p + 4));
                  }}
                  className="absolute top-0 bottom-0 -translate-x-1/2 w-6 flex items-center justify-center cursor-ew-resize group z-10 focus-visible:outline-none"
                >
                  <div className="w-[1.5px] h-full bg-white/85 shadow-[0_0_8px_rgba(0,0,0,0.9)]" />
                  <div className="absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#141619]/90 border border-white/80 group-hover:border-[#E5A93B] group-hover:scale-105 transition-transform flex items-center justify-center shadow-lg">
                    <Columns2 className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>
              </>
            )}

            {/* Interactive Crop Mode Overlay (Dark Scrim + Composition Grid + 8 Precision Handles) */}
            {isCropMode && crop && (
              <div className="absolute inset-0 z-20">
                {/* 4-piece dark scrim dimming everything outside the active crop frame */}
                <div
                  style={{ height: `${crop.y * 100}%` }}
                  className="absolute inset-x-0 top-0 bg-black/70 pointer-events-none"
                />
                <div
                  style={{
                    top: `${(crop.y + crop.height) * 100}%`,
                    bottom: 0,
                  }}
                  className="absolute inset-x-0 bg-black/70 pointer-events-none"
                />
                <div
                  style={{
                    top: `${crop.y * 100}%`,
                    height: `${crop.height * 100}%`,
                    width: `${crop.x * 100}%`,
                  }}
                  className="absolute left-0 bg-black/70 pointer-events-none"
                />
                <div
                  style={{
                    top: `${crop.y * 100}%`,
                    height: `${crop.height * 100}%`,
                    left: `${(crop.x + crop.width) * 100}%`,
                    right: 0,
                  }}
                  className="absolute bg-black/70 pointer-events-none"
                />

                {/* Active Draggable Crop Box */}
                <div
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.width * 100}%`,
                    height: `${crop.height * 100}%`,
                  }}
                  onPointerDown={(e) => startCropDrag('move', e)}
                  className={`absolute border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.45)] ${
                    activeDragKind === 'move' ? 'cursor-grabbing' : 'cursor-move'
                  }`}
                >
                  {/* Composition Grid Lines */}
                  <svg
                    className="w-full h-full pointer-events-none"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    {isStraightening ? (
                      <>
                        {[16.66, 33.33, 50, 66.66, 83.33].map((p) => (
                          <React.Fragment key={p}>
                            <line
                              x1={p}
                              y1={0}
                              x2={p}
                              y2={100}
                              stroke="rgba(255,255,255,0.45)"
                              strokeWidth={p === 50 ? '0.6' : '0.35'}
                              vectorEffect="non-scaling-stroke"
                            />
                            <line
                              x1={0}
                              y1={p}
                              x2={100}
                              y2={p}
                              stroke="rgba(255,255,255,0.45)"
                              strokeWidth={p === 50 ? '0.6' : '0.35'}
                              vectorEffect="non-scaling-stroke"
                            />
                          </React.Fragment>
                        ))}
                      </>
                    ) : cropGrid === 'thirds' ? (
                      <>
                        <line x1="33.33" y1="0" x2="33.33" y2="100" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="66.67" y1="0" x2="66.67" y2="100" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="33.33" x2="100" y2="33.33" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="66.67" x2="100" y2="66.67" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                      </>
                    ) : cropGrid === 'golden' ? (
                      <>
                        <line x1="38.2" y1="0" x2="38.2" y2="100" stroke="rgba(229,169,59,0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="61.8" y1="0" x2="61.8" y2="100" stroke="rgba(229,169,59,0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="38.2" x2="100" y2="38.2" stroke="rgba(229,169,59,0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1="61.8" x2="100" y2="61.8" stroke="rgba(229,169,59,0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                      </>
                    ) : cropGrid === 'diagonal' ? (
                      <>
                        <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                        <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(255,255,255,0.4)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                      </>
                    ) : null}
                  </svg>

                  {/* 4 L-Shaped Corner Handles */}
                  {(
                    [
                      { id: 'nw', pos: '-top-1 -left-1', border: 'border-t-[3px] border-l-[3px]' },
                      { id: 'ne', pos: '-top-1 -right-1', border: 'border-t-[3px] border-r-[3px]' },
                      { id: 'sw', pos: '-bottom-1 -left-1', border: 'border-b-[3px] border-l-[3px]' },
                      { id: 'se', pos: '-bottom-1 -right-1', border: 'border-b-[3px] border-r-[3px]' },
                    ] as Array<{ id: CropHandle; pos: string; border: string }>
                  ).map((h) => (
                    <div
                      key={h.id}
                      onPointerDown={(e) => startCropDrag(h.id, e)}
                      className={`absolute ${h.pos} w-5 h-5 ${HANDLE_CURSORS[h.id]} flex items-center justify-center group z-20`}
                    >
                      <div
                        className={`w-4 h-4 ${h.border} transition-colors ${
                          activeDragKind === h.id
                            ? 'border-[#E5A93B]'
                            : 'border-white group-hover:border-[#E5A93B]'
                        }`}
                      />
                    </div>
                  ))}

                  {/* 4 Edge Midpoint Handles */}
                  <div
                    onPointerDown={(e) => startCropDrag('n', e)}
                    className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-9 h-3 ${HANDLE_CURSORS.n} flex items-center justify-center group z-10`}
                  >
                    <div
                      className={`w-7 h-[3px] rounded-full transition-colors ${
                        activeDragKind === 'n'
                          ? 'bg-[#E5A93B]'
                          : 'bg-white/90 group-hover:bg-[#E5A93B]'
                      }`}
                    />
                  </div>
                  <div
                    onPointerDown={(e) => startCropDrag('s', e)}
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-9 h-3 ${HANDLE_CURSORS.s} flex items-center justify-center group z-10`}
                  >
                    <div
                      className={`w-7 h-[3px] rounded-full transition-colors ${
                        activeDragKind === 's'
                          ? 'bg-[#E5A93B]'
                          : 'bg-white/90 group-hover:bg-[#E5A93B]'
                      }`}
                    />
                  </div>
                  <div
                    onPointerDown={(e) => startCropDrag('w', e)}
                    className={`absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-9 ${HANDLE_CURSORS.w} flex items-center justify-center group z-10`}
                  >
                    <div
                      className={`h-7 w-[3px] rounded-full transition-colors ${
                        activeDragKind === 'w'
                          ? 'bg-[#E5A93B]'
                          : 'bg-white/90 group-hover:bg-[#E5A93B]'
                      }`}
                    />
                  </div>
                  <div
                    onPointerDown={(e) => startCropDrag('e', e)}
                    className={`absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-9 ${HANDLE_CURSORS.e} flex items-center justify-center group z-10`}
                  >
                    <div
                      className={`h-7 w-[3px] rounded-full transition-colors ${
                        activeDragKind === 'e'
                          ? 'bg-[#E5A93B]'
                          : 'bg-white/90 group-hover:bg-[#E5A93B]'
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Crop mode keyboard / drag hint */}
        {photo && isCropMode && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#141619]/90 border border-[#2A2F38] rounded text-[11px] text-[#9AA2B1] pointer-events-none whitespace-nowrap">
            {t.crop.dragHint}
          </div>
        )}

        {/* Zoom hint when zoomed in */}
        {photo && !isCropMode && zoom > 1 && (
          <div className="absolute bottom-3 right-4 px-2.5 py-1 bg-[#141619]/90 border border-[#2A2F38] rounded text-[11px] text-[#9AA2B1] flex items-center gap-1.5 pointer-events-none">
            <Move className="w-3 h-3" />
            <span>{t.viewer.dragToPan}</span>
          </div>
        )}

        {/* Global Drag & Drop Overlay */}
        {isDragOver && (
          <div className="absolute inset-3 rounded-xl border-2 border-dashed border-[#E5A93B] bg-[#0D0E10]/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-2 pointer-events-none">
            <Upload className="w-8 h-8 text-[#E5A93B]" />
            <p className="font-display text-sm font-semibold text-[#F3F4F6]">
              {t.viewer.dropTitle}
            </p>
            <p className="text-xs text-[#9AA2B1]">{t.viewer.dropSubtitle}</p>
          </div>
        )}
      </div>

      {/* Quiet unboxed image metadata bar */}
      <div className="h-8 px-4 border-t border-[#22262E] bg-[#111316] flex items-center justify-between gap-4 text-[11px] text-[#7D8593] shrink-0">
        {photo && outputDims ? (
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-[#C6CCD6] font-medium truncate">{photo.name}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-mono tabular-nums shrink-0 ${
                photoHasCrop ? 'text-[#E5A93B]' : ''
              }`}
            >
              {fmt(t.crop.outputDimensions, { w: outputDims.width, h: outputDims.height })}
            </span>
            {cropMetaSummary && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#C6CCD6] shrink-0">
                  {cropMetaSummary}
                </span>
              </>
            )}
            <span aria-hidden="true" className="hidden md:inline">
              ·
            </span>
            <span className="hidden md:inline truncate text-[#A5AEBD]">
              {activePresetName ? activePresetName : t.viewer.originalNoPreset}
            </span>
          </div>
        ) : (
          <span>{t.viewer.noActivePhoto}</span>
        )}

        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
          {isRendering && <span className="text-[#E5A93B]">{t.viewer.processing}</span>}
          <span>{Math.round(zoom * 100)}%</span>
        </div>
      </div>
    </main>
  );
};
