import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  CropGridOverlay,
  CropTransform,
  CurvePoint,
  EditParameters,
  HistogramData,
  HslChannelKey,
} from '../types/editor';
import { CropControls } from './CropControls';
import { HslMixer } from './HslMixer';
import { RgbHistogram } from './RgbHistogram';
import { ToneCurveEditor } from './ToneCurveEditor';

interface AdjustmentPanelProps {
  hasActivePhoto: boolean;
  photoWidth: number;
  photoHeight: number;
  activePresetName: string | null;
  presetStrength: number;
  manual: EditParameters;
  effective: EditParameters;
  histogram: HistogramData | null;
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
  onChangePresetStrength: (strength: number) => void;
  onUpdateManual: (updater: (prev: EditParameters) => EditParameters) => void;
  onUpdateCurve: (points: CurvePoint[]) => void;
  onResetCurve: () => void;
  onResetManual: () => void;
  onSaveCustomPreset: (name: string) => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  displayValue: number;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  trackGradient?: string;
  onChange: (v: number) => void;
  onReset: () => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  displayValue,
  min,
  max,
  step = 1,
  format,
  trackGradient,
  onChange,
  onReset,
}) => {
  const { t } = useI18n();
  const formatted = format
    ? format(displayValue)
    : displayValue > 0
      ? `+${Math.round(displayValue)}`
      : `${Math.round(displayValue)}`;

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[11px]">
        <button
          type="button"
          onDoubleClick={onReset}
          title={t.adjustments.doubleClickReset}
          className="text-[#A4ACB9] hover:text-[#E6E8EC] transition-colors cursor-pointer"
        >
          {label}
        </button>
        <span className="font-mono text-[11px] text-[#DCE0E7] tabular-nums">
          {formatted}
        </span>
      </div>
      <div className="relative flex items-center">
        {trackGradient && (
          <div
            className="absolute inset-x-0 h-[3px] rounded-full pointer-events-none opacity-75"
            style={{ background: trackGradient }}
          />
        )}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onDoubleClick={onReset}
          aria-label={label}
          className="studio-slider relative z-10"
        />
      </div>
    </div>
  );
};

interface AccordionSectionProps {
  title: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  children: React.ReactNode;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({
  title,
  defaultOpen = true,
  forceOpen,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  return (
    <div className="border-b border-[#22262E]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#1A1D22] transition-colors cursor-pointer"
      >
        <span className="font-display text-xs font-semibold text-[#DCE0E7]">
          {title}
        </span>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#7D8593]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[#7D8593]" />
        )}
      </button>
      {open && <div className="px-3.5 pb-4 pt-1 space-y-2.5">{children}</div>}
    </div>
  );
};

export const AdjustmentPanel: React.FC<AdjustmentPanelProps> = ({
  hasActivePhoto,
  photoWidth,
  photoHeight,
  activePresetName,
  presetStrength,
  manual,
  effective,
  histogram,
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
  onChangePresetStrength,
  onUpdateManual,
  onUpdateCurve,
  onResetCurve,
  onResetManual,
  onSaveCustomPreset,
}) => {
  const { t, fmt } = useI18n();
  const [savingPreset, setSavingPreset] = useState(false);
  const [customName, setCustomName] = useState('');

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setCustomName('');
    setSavingPreset(false);
  };

  const setNum = (key: keyof EditParameters, val: number) => {
    onUpdateManual((prev) => ({ ...prev, [key]: val }));
  };

  const handleManualHsl = (
    channel: HslChannelKey,
    axis: 'h' | 's' | 'l',
    value: number
  ) => {
    onUpdateManual((prev) => ({
      ...prev,
      hsl: {
        ...prev.hsl,
        [channel]: {
          ...prev.hsl[channel],
          [axis]: value,
        },
      },
    }));
  };

  return (
    <aside className="w-[292px] xl:w-[312px] shrink-0 bg-[#141619] border-l border-[#262A32] flex flex-col min-h-0 select-none">
      {/* Top Fixed Area: Live RGB Histogram + Preset Strength + Save Custom Preset */}
      <div className="p-3.5 border-b border-[#262A32] space-y-3 shrink-0">
        <RgbHistogram histogram={histogram} />

        {/* Preset Intensity Slider (0-100%) */}
        <div className="pt-1 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#C6CCD6] font-medium truncate pr-2">
              {activePresetName
                ? fmt(t.adjustments.intensityWithPreset, { name: activePresetName })
                : t.adjustments.noActivePreset}
            </span>
            <span className="font-mono text-[#E5A93B] tabular-nums shrink-0">
              {activePresetName ? `${presetStrength}%` : '—'}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            disabled={!hasActivePhoto || !activePresetName}
            value={presetStrength}
            onChange={(e) => onChangePresetStrength(Number(e.target.value))}
            onDoubleClick={() => onChangePresetStrength(100)}
            aria-label={t.adjustments.presetIntensityAria}
            className="studio-slider disabled:opacity-35"
          />
        </div>

        {/* Save Custom Preset + Reset Fine Tuning Row */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {!savingPreset ? (
            <>
              <button
                type="button"
                disabled={!hasActivePhoto}
                onClick={() => setSavingPreset(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#DCE0E7] bg-[#1D2026] hover:bg-[#252A33] border border-[#2C313B] rounded-md transition-colors disabled:opacity-40 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-[#E5A93B]" />
                <span>{t.adjustments.savePreset}</span>
              </button>
              <button
                type="button"
                disabled={!hasActivePhoto}
                onClick={onResetManual}
                className="inline-flex items-center gap-1 text-[11px] text-[#8C95A4] hover:text-[#E6E8EC] disabled:opacity-40 cursor-pointer"
                title={t.adjustments.clearAdjustmentsTitle}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.adjustments.clearAdjustments}</span>
              </button>
            </>
          ) : (
            <form onSubmit={handleSaveSubmit} className="w-full flex items-center gap-1.5">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={t.adjustments.presetNamePlaceholder}
                autoFocus
                maxLength={40}
                className="flex-1 min-w-0 bg-[#0D0E10] border border-[#E5A93B] rounded px-2 py-1 text-xs text-[#F3F4F6] placeholder:text-[#666E7C] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={t.adjustments.confirmSaveAria}
                className="p-1.5 bg-[#E5A93B] hover:bg-[#F0B94E] text-[#0D0E10] rounded cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavingPreset(false);
                  setCustomName('');
                }}
                className="px-1.5 py-1 text-[11px] text-[#8C95A4] hover:text-white cursor-pointer"
              >
                {t.adjustments.cancel}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Scrollable Adjustment Sections */}
      <div
        className={`flex-1 overflow-y-auto studio-scroll ${
          !hasActivePhoto ? 'opacity-40 pointer-events-none' : ''
        }`}
      >
        {/* 0. Crop, Aspect Ratio & Transform */}
        <AccordionSection
          title={t.crop.sectionTitle}
          defaultOpen={false}
          forceOpen={isCropMode}
        >
          <CropControls
            srcWidth={photoWidth}
            srcHeight={photoHeight}
            crop={crop}
            isCropMode={isCropMode}
            cropGrid={cropGrid}
            syncIncludeCrop={syncIncludeCrop}
            onToggleCropMode={onToggleCropMode}
            onChangeCropGrid={onChangeCropGrid}
            onUpdateCrop={onUpdateCrop}
            onResetCrop={onResetCrop}
            onToggleSyncIncludeCrop={onToggleSyncIncludeCrop}
            onStraighteningChange={onStraighteningChange}
          />
        </AccordionSection>

        {/* 1. White Balance & Light */}
        <AccordionSection title={t.adjustments.sections.whiteBalanceLight} defaultOpen={true}>
          <SliderRow
            label={t.adjustments.sliders.temperature}
            value={manual.temperature}
            displayValue={effective.temperature}
            min={-100}
            max={100}
            trackGradient="linear-gradient(90deg, #3B82F6 0%, #2C313A 50%, #E5A93B 100%)"
            onChange={(v) => setNum('temperature', v)}
            onReset={() => setNum('temperature', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.tint}
            value={manual.tint}
            displayValue={effective.tint}
            min={-100}
            max={100}
            trackGradient="linear-gradient(90deg, #34A853 0%, #2C313A 50%, #D946EF 100%)"
            onChange={(v) => setNum('tint', v)}
            onReset={() => setNum('tint', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.exposure}
            value={manual.exposure}
            displayValue={effective.exposure}
            min={-2.5}
            max={2.5}
            step={0.05}
            format={(v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV`}
            onChange={(v) => setNum('exposure', v)}
            onReset={() => setNum('exposure', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.contrast}
            value={manual.contrast}
            displayValue={effective.contrast}
            min={-100}
            max={100}
            onChange={(v) => setNum('contrast', v)}
            onReset={() => setNum('contrast', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.highlights}
            value={manual.highlights}
            displayValue={effective.highlights}
            min={-100}
            max={100}
            onChange={(v) => setNum('highlights', v)}
            onReset={() => setNum('highlights', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.shadows}
            value={manual.shadows}
            displayValue={effective.shadows}
            min={-100}
            max={100}
            onChange={(v) => setNum('shadows', v)}
            onReset={() => setNum('shadows', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.whites}
            value={manual.whites}
            displayValue={effective.whites}
            min={-100}
            max={100}
            onChange={(v) => setNum('whites', v)}
            onReset={() => setNum('whites', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.blacks}
            value={manual.blacks}
            displayValue={effective.blacks}
            min={-100}
            max={100}
            onChange={(v) => setNum('blacks', v)}
            onReset={() => setNum('blacks', 0)}
          />
        </AccordionSection>

        {/* 2. Presence & Color */}
        <AccordionSection title={t.adjustments.sections.presenceColor} defaultOpen={true}>
          <SliderRow
            label={t.adjustments.sliders.clarity}
            value={manual.clarity}
            displayValue={effective.clarity}
            min={-100}
            max={100}
            onChange={(v) => setNum('clarity', v)}
            onReset={() => setNum('clarity', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.dehaze}
            value={manual.dehaze}
            displayValue={effective.dehaze}
            min={-100}
            max={100}
            onChange={(v) => setNum('dehaze', v)}
            onReset={() => setNum('dehaze', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.vibrance}
            value={manual.vibrance}
            displayValue={effective.vibrance}
            min={-100}
            max={100}
            onChange={(v) => setNum('vibrance', v)}
            onReset={() => setNum('vibrance', 0)}
          />
          <SliderRow
            label={t.adjustments.sliders.saturation}
            value={manual.saturation}
            displayValue={effective.saturation}
            min={-100}
            max={100}
            onChange={(v) => setNum('saturation', v)}
            onReset={() => setNum('saturation', 0)}
          />

          <div className="pt-2 border-t border-[#22262E] flex items-center justify-between">
            <span className="text-[11px] text-[#A4ACB9]">{t.adjustments.sliders.bwToggle}</span>
            <button
              type="button"
              role="switch"
              aria-checked={effective.bwEnabled}
              onClick={() =>
                onUpdateManual((prev) => ({
                  ...prev,
                  bwEnabled: !prev.bwEnabled,
                }))
              }
              className={`w-8 h-4.5 rounded-full transition-colors p-0.5 cursor-pointer ${
                effective.bwEnabled ? 'bg-[#E5A93B]' : 'bg-[#2C313A]'
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full bg-[#0D0E10] transition-transform ${
                  effective.bwEnabled ? 'translate-x-3.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </AccordionSection>

        {/* 3. Visual Tone Curve */}
        <AccordionSection title={t.adjustments.sections.toneCurve} defaultOpen={false}>
          <ToneCurveEditor
            points={effective.toneCurve}
            onChange={onUpdateCurve}
            onReset={onResetCurve}
          />
        </AccordionSection>

        {/* 4. HSL Mixer */}
        <AccordionSection title={t.adjustments.sections.hslMixer} defaultOpen={false}>
          <HslMixer
            effectiveHsl={effective.hsl}
            manualHsl={manual.hsl}
            onChangeManualHsl={handleManualHsl}
          />
        </AccordionSection>

        {/* 5. Split Toning / Color Grading */}
        <AccordionSection title={t.adjustments.sections.splitToning} defaultOpen={false}>
          <SliderRow
            label={t.adjustments.sliders.hlHue}
            value={
              manual.splitToning.highlightSat > 0
                ? manual.splitToning.highlightHue
                : effective.splitToning.highlightHue
            }
            displayValue={effective.splitToning.highlightHue}
            min={0}
            max={360}
            format={(v) => `${Math.round(v)}°`}
            trackGradient="linear-gradient(90deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)"
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: {
                  ...prev.splitToning,
                  highlightHue: v,
                  highlightSat:
                    prev.splitToning.highlightSat === 0 && effective.splitToning.highlightSat === 0
                      ? 10
                      : prev.splitToning.highlightSat,
                },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, highlightHue: 40 },
              }))
            }
          />
          <SliderRow
            label={t.adjustments.sliders.hlSat}
            value={manual.splitToning.highlightSat}
            displayValue={effective.splitToning.highlightSat}
            min={0}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, highlightSat: v },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, highlightSat: 0 },
              }))
            }
          />
          <SliderRow
            label={t.adjustments.sliders.shHue}
            value={
              manual.splitToning.shadowSat > 0
                ? manual.splitToning.shadowHue
                : effective.splitToning.shadowHue
            }
            displayValue={effective.splitToning.shadowHue}
            min={0}
            max={360}
            format={(v) => `${Math.round(v)}°`}
            trackGradient="linear-gradient(90deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)"
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: {
                  ...prev.splitToning,
                  shadowHue: v,
                  shadowSat:
                    prev.splitToning.shadowSat === 0 && effective.splitToning.shadowSat === 0
                      ? 10
                      : prev.splitToning.shadowSat,
                },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, shadowHue: 210 },
              }))
            }
          />
          <SliderRow
            label={t.adjustments.sliders.shSat}
            value={manual.splitToning.shadowSat}
            displayValue={effective.splitToning.shadowSat}
            min={0}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, shadowSat: v },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                splitToning: { ...prev.splitToning, shadowSat: 0 },
              }))
            }
          />
        </AccordionSection>

        {/* 6. Film Grain & Vignette */}
        <AccordionSection title={t.adjustments.sections.grainVignette} defaultOpen={false}>
          <SliderRow
            label={t.adjustments.sliders.grainAmount}
            value={manual.grain.amount}
            displayValue={effective.grain.amount}
            min={0}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, amount: v },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, amount: 0 },
              }))
            }
          />
          <SliderRow
            label={t.adjustments.sliders.grainSize}
            value={manual.grain.size}
            displayValue={effective.grain.size}
            min={0}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, size: v },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, size: 20 },
              }))
            }
          />
          <SliderRow
            label={t.adjustments.sliders.grainRoughness}
            value={manual.grain.roughness}
            displayValue={effective.grain.roughness}
            min={0}
            max={100}
            format={(v) => `${Math.round(v)}%`}
            onChange={(v) =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, roughness: v },
              }))
            }
            onReset={() =>
              onUpdateManual((prev) => ({
                ...prev,
                grain: { ...prev.grain, roughness: 20 },
              }))
            }
          />
          <div className="pt-2 border-t border-[#22262E] space-y-2.5">
            <SliderRow
              label={t.adjustments.sliders.vignetteAmount}
              value={manual.vignette.amount}
              displayValue={effective.vignette.amount}
              min={-100}
              max={100}
              onChange={(v) =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, amount: v },
                }))
              }
              onReset={() =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, amount: 0 },
                }))
              }
            />
            <SliderRow
              label={t.adjustments.sliders.vignetteMidpoint}
              value={manual.vignette.midpoint}
              displayValue={effective.vignette.midpoint}
              min={0}
              max={100}
              format={(v) => `${Math.round(v)}`}
              onChange={(v) =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, midpoint: v },
                }))
              }
              onReset={() =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, midpoint: 50 },
                }))
              }
            />
            <SliderRow
              label={t.adjustments.sliders.vignetteFeather}
              value={manual.vignette.feather}
              displayValue={effective.vignette.feather}
              min={0}
              max={100}
              format={(v) => `${Math.round(v)}`}
              onChange={(v) =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, feather: v },
                }))
              }
              onReset={() =>
                onUpdateManual((prev) => ({
                  ...prev,
                  vignette: { ...prev.vignette, feather: 65 },
                }))
              }
            />
          </div>
        </AccordionSection>
      </div>
    </aside>
  );
};
