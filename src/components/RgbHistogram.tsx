import React, { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { HistogramData } from '../types/editor';

interface RgbHistogramProps {
  histogram: HistogramData | null;
}

export const RgbHistogram: React.FC<RgbHistogramProps> = ({ histogram }) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = 264;
    const cssH = 84;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0B0C0E';
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle 4-zone tonal grid (Blacks / Shadows / Midtones / Highlights)
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const x = Math.round((cssW / 4) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }

    if (!histogram || histogram.maxCount <= 0) return;

    const maxVal = histogram.maxCount;
    const drawChannel = (bins: Uint32Array, fill: string, stroke: string) => {
      ctx.beginPath();
      ctx.moveTo(0, cssH);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * cssW;
        // Slight sqrt compression makes darkroom shadow/highlight tails easier to read
        const norm = Math.min(1, bins[i] / maxVal);
        const h = Math.pow(norm, 0.78) * (cssH - 6);
        ctx.lineTo(x, cssH - h);
      }
      ctx.lineTo(cssW, cssH);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    };

    ctx.globalCompositeOperation = 'screen';
    drawChannel(histogram.r, 'rgba(235, 76, 76, 0.42)', 'rgba(248, 113, 113, 0.75)');
    drawChannel(histogram.g, 'rgba(72, 204, 118, 0.42)', 'rgba(110, 231, 152, 0.75)');
    drawChannel(histogram.b, 'rgba(74, 138, 240, 0.45)', 'rgba(122, 174, 255, 0.8)');

    ctx.globalCompositeOperation = 'source-over';
    // Crisp luminance silhouette line
    ctx.beginPath();
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * cssW;
      const norm = Math.min(1, histogram.luma[i] / maxVal);
      const y = cssH - Math.pow(norm, 0.78) * (cssH - 6);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(230, 234, 240, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [histogram]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-display font-semibold text-[#C6CCD6]">
          {t.histogram.title}
        </span>
        <span className="font-mono text-[10px] text-[#737B89] tabular-nums">
          {t.histogram.zones}
        </span>
      </div>
      <div className="rounded-md overflow-hidden border border-[#232730] bg-[#0B0C0E]">
        <canvas
          ref={canvasRef}
          className="w-full h-[84px] block"
          aria-label={t.histogram.ariaLabel}
        />
      </div>
    </div>
  );
};
