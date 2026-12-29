import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Columns2,
  Eye,
  Maximize2,
  Move,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WebGLPhotoRenderer } from '../engine/webglRenderer';
import { useI18n } from '../i18n/I18nContext';
import { EditParameters, PhotoItem } from '../types/editor';

type ViewMode = 'split' | 'after' | 'before';

interface ImageViewerProps {
  photo: PhotoItem | null;
  effectiveParams: EditParameters;
  processedPixels: Uint8ClampedArray | null;
  processedWidth: number;
  processedHeight: number;
  activePresetName: string | null;
  isRendering: boolean;
  onWebGLStatusChange?: (active: boolean) => void;
  onFilesDropped: (files: FileList | File[]) => void;
  onImportClick: () => void;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  photo,
  effectiveParams,
  processedPixels,
  processedWidth,
  processedHeight,
  activePresetName,
  isRendering,
  onWebGLStatusChange,
  onFilesDropped,
  onImportClick,
}) => {
  const { t } = useI18n();
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [splitPos, setSplitPos] = useState<number>(50); // percentage 0..100
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [peekingBefore, setPeekingBefore] = useState(false);
  const [useWebGL, setUseWebGL] = useState<boolean>(true);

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

  const hasPhoto = Boolean(photo);

  // Reset zoom/pan when switching photos
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [photo?.id]);

  // Draw original proxy pixels to before canvas ONLY when switching photo (never on slider ticks)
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

  // Initialize WebGL GPU renderer synchronously on canvas mount and immediately render photo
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
  }, [useWebGL, photo?.id, photo?.proxyPixels, photo?.proxyWidth, photo?.proxyHeight, processedPixels, processedWidth, processedHeight]);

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

  const handleStageWheel = (e: React.WheelEvent) => {
    if (!photo) return;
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

  const effectiveMode: ViewMode = peekingBefore ? 'before' : viewMode;
  const aspectRatio = photo ? photo.proxyWidth / Math.max(1, photo.proxyHeight) : 4 / 3;

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 min-w-0 bg-[#0D0E10] flex flex-col relative overflow-hidden select-none"
    >
      {/* Viewer Top Toolbar */}
      <div className="h-10 px-4 border-b border-[#22262E] bg-[#111316] flex items-center justify-between gap-4 shrink-0">
        {/* View mode segmented buttons */}
        <div className="flex items-center gap-1 bg-[#0B0C0E] p-0.5 rounded-md border border-[#232730]">
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'split'
                ? 'bg-[#252A34] text-[#F3F4F6]'
                : 'text-[#8C95A4] hover:text-[#E6E8EC]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>{t.viewer.splitMode}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('after')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'after'
                ? 'bg-[#252A34] text-[#F3F4F6]'
                : 'text-[#8C95A4] hover:text-[#E6E8EC]'
            }`}
          >
            {t.viewer.editedMode}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('before')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'before'
                ? 'bg-[#252A34] text-[#F3F4F6]'
                : 'text-[#8C95A4] hover:text-[#E6E8EC]'
            }`}
          >
            {t.viewer.originalMode}
          </button>
        </div>

        {/* Zoom & Peek controls */}
        <div className="flex items-center gap-1.5">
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

          <button
            type="button"
            disabled={!photo}
            onClick={() => handleZoomPreset(Math.max(0.5, Number((zoom - 0.25).toFixed(2))))}
            aria-label={t.viewer.zoomOutAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-40"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!photo}
            onClick={() => handleZoomPreset(1)}
            className="px-2 py-1 font-mono text-[11px] text-[#D5DAE2] hover:bg-[#1C2028] rounded tabular-nums cursor-pointer disabled:opacity-40"
            title={t.viewer.zoomResetTitle}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            disabled={!photo}
            onClick={() => handleZoomPreset(Math.min(4, Number((zoom + 0.25).toFixed(2))))}
            aria-label={t.viewer.zoomInAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-40"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!photo}
            onClick={() => handleZoomPreset(zoom === 1 ? 2 : 1)}
            aria-label={t.viewer.zoomToggleAria}
            className="p-1.5 text-[#9AA2B1] hover:text-white hover:bg-[#1C2028] rounded transition-colors cursor-pointer disabled:opacity-40"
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
          if (!photo || zoom <= 1 || isDraggingSplit) return;
          setIsPanning(true);
          panStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
          };
        }}
        className={`flex-1 relative flex items-center justify-center p-5 overflow-hidden ${
          zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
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
              aspectRatio: `${aspectRatio}`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative max-w-full max-h-full w-auto h-full flex items-center justify-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-transform duration-75 will-change-transform"
          >
            {/* Base layer: Original (Before) */}
            <canvas
              ref={beforeCanvasRef}
              className="block max-w-full max-h-full w-full h-full object-contain rounded-[2px]"
            />

            {/* Top layer: Processed (After), clipped via wrapper div for WebGL compositor stability */}
            <div
              style={{
                clipPath:
                  effectiveMode === 'split'
                    ? `inset(0 0 0 ${splitPos}%)`
                    : effectiveMode === 'before'
                      ? 'inset(0 0 0 100%)'
                      : 'inset(0 0 0 0)',
              }}
              className="absolute inset-0 pointer-events-none rounded-[2px] overflow-hidden"
            >
              <canvas
                ref={afterCanvasRef}
                className="block w-full h-full object-contain"
              />
            </div>

            {/* Split-screen Before/After Labels & Draggable Handle */}
            {effectiveMode === 'split' && (
              <>
                <span className="absolute top-3 left-3 px-2 py-0.5 bg-black/65 backdrop-blur-sm text-[11px] font-medium text-[#E6E8EC] rounded pointer-events-none">
                  {t.viewer.beforeLabel}
                </span>
                <span className="absolute top-3 right-3 px-2 py-0.5 bg-black/65 backdrop-blur-sm text-[11px] font-medium text-[#E5A93B] rounded pointer-events-none">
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
          </div>
        )}

        {/* Zoom hint when zoomed in */}
        {photo && zoom > 1 && (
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
        {photo ? (
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-[#C6CCD6] font-medium truncate">{photo.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums shrink-0">
              {photo.width} × {photo.height} px
            </span>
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
