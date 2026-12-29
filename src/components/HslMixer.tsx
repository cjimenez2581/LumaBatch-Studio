import React, { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { HSL_CHANNELS } from '../presets';
import { HslChannelKey, HslMap } from '../types/editor';

interface HslMixerProps {
  effectiveHsl: HslMap;
  manualHsl: HslMap;
  onChangeManualHsl: (
    channel: HslChannelKey,
    axis: 'h' | 's' | 'l',
    value: number
  ) => void;
}

export const HslMixer: React.FC<HslMixerProps> = ({
  effectiveHsl,
  manualHsl,
  onChangeManualHsl,
}) => {
  const { t, fmt } = useI18n();
  const [activeChannel, setActiveChannel] = useState<HslChannelKey>('red');
  const activeChannelLabel = t.hsl.channels[activeChannel];

  const eff = effectiveHsl[activeChannel];
  const man = manualHsl[activeChannel];

  const axes: Array<{ axis: 'h' | 's' | 'l'; label: string }> = [
    { axis: 'h', label: t.hsl.hue },
    { axis: 's', label: t.hsl.saturation },
    { axis: 'l', label: t.hsl.luminance },
  ];

  return (
    <div className="space-y-3">
      {/* 8-channel swatch bar */}
      <div className="grid grid-cols-8 gap-1">
        {HSL_CHANNELS.map((ch) => {
          const isSelected = ch.key === activeChannel;
          const chEff = effectiveHsl[ch.key];
          const chLabel = t.hsl.channels[ch.key];
          const isModified =
            Math.abs(chEff.h) > 0.5 ||
            Math.abs(chEff.s) > 0.5 ||
            Math.abs(chEff.l) > 0.5;
          return (
            <button
              key={ch.key}
              type="button"
              onClick={() => setActiveChannel(ch.key)}
              title={chLabel}
              aria-label={fmt(t.hsl.channelAria, { label: chLabel })}
              className={`h-7 rounded flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer border ${
                isSelected
                  ? 'bg-[#252A34] border-[#E5A93B]'
                  : 'bg-[#101215] border-[#232730] hover:border-[#3A4150]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-full block"
                style={{ backgroundColor: ch.swatch }}
              />
              <span
                className={`w-1 h-1 rounded-full ${
                  isModified ? 'bg-[#E5A93B]' : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Selected channel label + sliders */}
      <div className="space-y-2.5 pt-0.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-[#DCE0E7]">{activeChannelLabel}</span>
          {(man.h !== 0 || man.s !== 0 || man.l !== 0) && (
            <button
              type="button"
              onClick={() => {
                onChangeManualHsl(activeChannel, 'h', 0);
                onChangeManualHsl(activeChannel, 's', 0);
                onChangeManualHsl(activeChannel, 'l', 0);
              }}
              className="text-[10px] text-[#8C95A4] hover:text-[#E5A93B] cursor-pointer"
            >
              {t.hsl.resetChannel}
            </button>
          )}
        </div>

        {axes.map(({ axis, label }) => {
          const effectiveVal = Math.round(eff[axis]);
          const manualVal = Math.round(man[axis]);
          return (
            <div key={axis} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#9AA2B1]">{label}</span>
                <span className="font-mono text-[11px] text-[#D5DAE2] tabular-nums">
                  {effectiveVal > 0 ? `+${effectiveVal}` : effectiveVal}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                step={1}
                value={manualVal}
                onChange={(e) =>
                  onChangeManualHsl(activeChannel, axis, Number(e.target.value))
                }
                onDoubleClick={() => onChangeManualHsl(activeChannel, axis, 0)}
                aria-label={`${activeChannelLabel} ${label}`}
                className="studio-slider"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
