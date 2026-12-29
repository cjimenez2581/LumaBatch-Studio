import React from 'react';
import {
  ArrowLeftRight,
  Check,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  RotateCcw,
  RotateCw,
  Unlock,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  CropAspectPreset,
  CropGridOverlay,
  CropTransform,
} from '../types/editor';
import {
  applyAspectPreset,
  clampCropToRotatedBounds,
  CROP_ASPECT_PRESETS,
  getCroppedOutputDimensions,
  getRotatedBaseDimensions,
  hasCropEdits,
  swapCropOrientation,
} from '../utils/cropGeometry';

interface CropControlsProps {
  srcWidth: number;
  srcHeight: number;
  crop: CropTransform;
  isCropMode: boolean;
  cropGrid: CropGridOverlay;
  syncIncludeCrop: boolean;
  onToggleCropMode: (active: boolean) => void;
  onChangeCropGrid: (grid: CropGridOverlay) => void;
  onUpdateCrop: (updater: (prev: CropTransform) => CropTransform) => void;
  onResetCrop: () => void;
  onToggleSyncIncludeCrop: (include: boolean) => void;
  onStraighteningChange: (active: boolean) => void;
}

export const CropControls: React.FC<CropControlsProps> = ({
  srcWidth,
  srcHeight,
  crop,
  isCropMode,
  cropGrid,
  syncIncludeCrop,
  onToggleCropMode,
  onChangeCropGrid,
  onUpdateCrop,
  onResetCrop,
  onToggleSyncIncludeCrop,
  onStraighteningChange,
}) => {
  const { t, fmt } = useI18n();
  const { baseW, baseH } = getRotatedBaseDimensions(srcWidth, srcHeight, crop.rotation90);
  const outDims = getCroppedOutputDimensions(srcWidth, srcHeight, crop);
  const modified = hasCropEdits(crop);

  const handleAspectChange = (preset: CropAspectPreset) => {
    onUpdateCrop((prev) => {
      const dims = getRotatedBaseDimensions(srcWidth, srcHeight, prev.rotation90);
      return applyAspectPreset(prev, preset, dims.baseW, dims.baseH);
    });
    if (!isCropMode) onToggleCropMode(true);
  };

  const handleCustomAspectChange = (axis: 'width' | 'height', raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const clamped = Math.max(0.1, Math.min(100, parsed));
    onUpdateCrop((prev) => {
      const dims = getRotatedBaseDimensions(srcWidth, srcHeight, prev.rotation90);
      const nextCustom = { ...prev.customAspect, [axis]: clamped };
      return applyAspectPreset(prev, 'custom', dims.baseW, dims.baseH, nextCustom);
    });
  };

  const handleRotate90 = (delta: 90 | 270) => {
    onUpdateCrop((prev) => {
      const nextRot = ((prev.rotation90 + delta) % 360) as 0 | 90 | 180 | 270;
      const dims = getRotatedBaseDimensions(srcWidth, srcHeight, nextRot);
      const rotated: CropTransform = { ...prev, rotation90: nextRot };
      if (rotated.aspectPreset !== 'free') {
        return applyAspectPreset(rotated, rotated.aspectPreset, dims.baseW, dims.baseH);
      }
      return clampCropToRotatedBounds(rotated, dims.baseW, dims.baseH);
    });
  };

  const handleStraighten = (angle: number) => {
    const clamped = Math.max(-45, Math.min(45, angle));
    onUpdateCrop((prev) => {
      const dims = getRotatedBaseDimensions(srcWidth, srcHeight, prev.rotation90);
      return clampCropToRotatedBounds({ ...prev, straighten: clamped }, dims.baseW, dims.baseH);
    });
  };

  return (
    <div className="space-y-3">
      {/* Mode toggle & live cropped output dimensions */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggleCropMode(!isCropMode)}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
            isCropMode
              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0D0E10] font-semibold hover:bg-[#F0B94E]'
              : 'bg-[#191C22] border-[#2C313C] text-[#E6E8EC] hover:border-[#E5A93B]/60'
          }`}
        >
          {isCropMode ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[2.4]" />
              <span>{t.crop.doneButton}</span>
            </>
          ) : (
            <>
              <Crop className="w-3.5 h-3.5 text-[#E5A93B]" />
              <span>{t.crop.cropModeButton}</span>
            </>
          )}
        </button>

        <span
          className={`font-mono text-[11px] tabular-nums shrink-0 ${
            modified ? 'text-[#E5A93B]' : 'text-[#8C95A4]'
          }`}
        >
          {fmt(t.crop.outputDimensions, { w: outDims.width, h: outDims.height })}
        </span>
      </div>

      {/* Aspect ratio dropdown + Lock + Orientation swap */}
      <div className="space-y-1.5">
        <span className="block text-[11px] text-[#9AA2B1]">{t.crop.aspectRatioLabel}</span>
        <div className="flex items-center gap-1.5">
          <select
            value={crop.aspectPreset}
            onChange={(e) => handleAspectChange(e.target.value as CropAspectPreset)}
            aria-label={t.crop.aspectRatioLabel}
            className="flex-1 min-w-0 bg-[#101215] border border-[#2A2F3A] rounded px-2 py-1.5 text-[11px] text-[#E6E8EC] focus:outline-none focus:border-[#E5A93B] cursor-pointer"
          >
            {CROP_ASPECT_PRESETS.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#141619] text-[#E6E8EC]">
                {t.crop.aspects[p.id]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              onUpdateCrop((prev) => ({
                ...prev,
                aspectLocked: !prev.aspectLocked,
                aspectPreset:
                  !prev.aspectLocked && prev.aspectPreset === 'free'
                    ? 'original'
                    : prev.aspectPreset,
              }))
            }
            title={crop.aspectLocked ? t.crop.unlockAspectTitle : t.crop.lockAspectTitle}
            aria-label={crop.aspectLocked ? t.crop.unlockAspectTitle : t.crop.lockAspectTitle}
            className={`p-1.5 rounded border transition-colors cursor-pointer ${
              crop.aspectLocked
                ? 'bg-[#262116] border-[#E5A93B]/60 text-[#E5A93B]'
                : 'bg-[#101215] border-[#2A2F3A] text-[#8C95A4] hover:text-white'
            }`}
          >
            {crop.aspectLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateCrop((prev) => swapCropOrientation(prev, baseW, baseH))
            }
            title={t.crop.swapOrientationTitle}
            aria-label={t.crop.swapOrientationTitle}
            className="p-1.5 rounded border bg-[#101215] border-[#2A2F3A] text-[#9AA2B1] hover:text-white hover:border-[#3D4454] transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Custom numeric W : H inputs */}
        {crop.aspectPreset === 'custom' && (
          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="number"
              min={0.1}
              max={100}
              step={0.1}
              value={crop.customAspect.width}
              onChange={(e) => handleCustomAspectChange('width', e.target.value)}
              aria-label={t.crop.customWidthAria}
              className="w-full bg-[#101215] border border-[#2A2F3A] rounded px-2 py-1 font-mono text-[11px] text-[#E6E8EC] tabular-nums focus:outline-none focus:border-[#E5A93B]"
            />
            <span className="text-[#7D8593] font-mono text-xs">:</span>
            <input
              type="number"
              min={0.1}
              max={100}
              step={0.1}
              value={crop.customAspect.height}
              onChange={(e) => handleCustomAspectChange('height', e.target.value)}
              aria-label={t.crop.customHeightAria}
              className="w-full bg-[#101215] border border-[#2A2F3A] rounded px-2 py-1 font-mono text-[11px] text-[#E6E8EC] tabular-nums focus:outline-none focus:border-[#E5A93B]"
            />
          </div>
        )}
      </div>

      {/* Rotate 90° & Mirror Flips */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#9AA2B1]">{t.crop.transformLabel}</span>
          {crop.rotation90 !== 0 && (
            <span className="font-mono text-[11px] text-[#DCE0E7] tabular-nums">
              {crop.rotation90}°
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => handleRotate90(270)}
            title={t.crop.rotateLeftTitle}
            aria-label={t.crop.rotateLeftTitle}
            className="py-1.5 rounded bg-[#101215] border border-[#2A2F3A] hover:border-[#3E4656] text-[#C6CCD6] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleRotate90(90)}
            title={t.crop.rotateRightTitle}
            aria-label={t.crop.rotateRightTitle}
            className="py-1.5 rounded bg-[#101215] border border-[#2A2F3A] hover:border-[#3E4656] text-[#C6CCD6] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdateCrop((prev) => ({ ...prev, flipH: !prev.flipH }))}
            title={t.crop.flipHorizontalTitle}
            aria-label={t.crop.flipHorizontalTitle}
            className={`py-1.5 rounded border flex items-center justify-center transition-colors cursor-pointer ${
              crop.flipH
                ? 'bg-[#262116] border-[#E5A93B]/60 text-[#E5A93B]'
                : 'bg-[#101215] border-[#2A2F3A] hover:border-[#3E4656] text-[#C6CCD6] hover:text-white'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdateCrop((prev) => ({ ...prev, flipV: !prev.flipV }))}
            title={t.crop.flipVerticalTitle}
            aria-label={t.crop.flipVerticalTitle}
            className={`py-1.5 rounded border flex items-center justify-center transition-colors cursor-pointer ${
              crop.flipV
                ? 'bg-[#262116] border-[#E5A93B]/60 text-[#E5A93B]'
                : 'bg-[#101215] border-[#2A2F3A] hover:border-[#3E4656] text-[#C6CCD6] hover:text-white'
            }`}
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Fine Straighten Angle Slider (-45° to +45°) */}
      <div className="space-y-0.5">
        <div className="flex items-center justify-between text-[11px]">
          <button
            type="button"
            onDoubleClick={() => handleStraighten(0)}
            title={t.adjustments.doubleClickReset}
            className="text-[#A4ACB9] hover:text-[#E6E8EC] transition-colors cursor-pointer"
          >
            {t.crop.straightenLabel}
          </button>
          <span className="font-mono text-[11px] text-[#DCE0E7] tabular-nums">
            {crop.straighten > 0
              ? `+${crop.straighten.toFixed(1)}°`
              : `${crop.straighten.toFixed(1)}°`}
          </span>
        </div>
        <input
          type="range"
          min={-45}
          max={45}
          step={0.5}
          value={crop.straighten}
          onChange={(e) => handleStraighten(Number(e.target.value))}
          onDoubleClick={() => handleStraighten(0)}
          onPointerDown={() => {
            if (!isCropMode) onToggleCropMode(true);
            onStraighteningChange(true);
          }}
          onPointerUp={() => onStraighteningChange(false)}
          onPointerCancel={() => onStraighteningChange(false)}
          aria-label={t.crop.straightenLabel}
          className="studio-slider"
        />
      </div>

      {/* Composition grid selector + Reset crop */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] text-[#8C95A4] shrink-0">{t.crop.gridLabel}</span>
          <select
            value={cropGrid}
            onChange={(e) => onChangeCropGrid(e.target.value as CropGridOverlay)}
            aria-label={t.crop.gridAria}
            className="bg-[#101215] border border-[#2A2F3A] rounded px-1.5 py-1 text-[11px] text-[#D5DAE2] focus:outline-none focus:border-[#E5A93B] cursor-pointer"
          >
            {(['thirds', 'golden', 'diagonal', 'none'] as CropGridOverlay[]).map((g) => (
              <option key={g} value={g} className="bg-[#141619] text-[#E6E8EC]">
                {t.crop.grids[g]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!modified}
          onClick={onResetCrop}
          title={t.crop.resetCropTitle}
          className="text-[11px] text-[#9AA2B1] hover:text-[#E5A93B] disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
        >
          {t.crop.resetCrop}
        </button>
      </div>

      {/* Optional Batch Sync Crop Checkbox */}
      <label className="flex items-start gap-2 pt-2 border-t border-[#22262E] cursor-pointer group">
        <input
          type="checkbox"
          checked={syncIncludeCrop}
          onChange={(e) => onToggleSyncIncludeCrop(e.target.checked)}
          className="mt-0.5 accent-[#E5A93B] cursor-pointer"
        />
        <span className="flex flex-col">
          <span className="text-[11px] text-[#C6CCD6] group-hover:text-white transition-colors">
            {t.crop.includeInBatchLabel}
          </span>
          <span className="text-[10px] text-[#7D8593] leading-snug">
            {t.crop.includeInBatchHint}
          </span>
        </span>
      </label>
    </div>
  );
};
