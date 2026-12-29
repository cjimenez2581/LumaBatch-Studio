import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { buildToneCurveLUT } from '../engine/colorPipeline';
import { useI18n } from '../i18n/I18nContext';
import { CurvePoint } from '../types/editor';

interface ToneCurveEditorProps {
  points: CurvePoint[];
  onChange: (nextPoints: CurvePoint[]) => void;
  onReset: () => void;
}

const SIZE = 220;

export const ToneCurveEditor: React.FC<ToneCurveEditorProps> = ({
  points,
  onChange,
  onReset,
}) => {
  const { t, fmt } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const sortedPoints = useMemo(
    () => [...points].sort((a, b) => a.x - b.x),
    [points]
  );

  const curvePath = useMemo(() => {
    const lut = buildToneCurveLUT(sortedPoints);
    const cmds: string[] = [];
    for (let x = 0; x <= 255; x += 3) {
      const sx = (x / 255) * SIZE;
      const sy = SIZE - (lut[x] / 255) * SIZE;
      cmds.push(`${x === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    const lastY = SIZE - (lut[255] / 255) * SIZE;
    cmds.push(`L ${SIZE} ${lastY.toFixed(1)}`);
    return cmds.join(' ');
  }, [sortedPoints]);

  const clientToCurve = (clientX: number, clientY: number): CurvePoint => {
    const svg = svgRef.current;
    if (!svg) return { x: 128, y: 128 };
    const rect = svg.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    return {
      x: Math.round(nx * 255),
      y: Math.round(ny * 255),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null) return;
    const raw = clientToCurve(e.clientX, e.clientY);
    const updated = sortedPoints.map((pt) => ({ ...pt }));
    const isFirst = draggingIdx === 0;
    const isLast = draggingIdx === updated.length - 1;

    if (isFirst) {
      updated[draggingIdx] = { x: 0, y: raw.y };
    } else if (isLast) {
      updated[draggingIdx] = { x: 255, y: raw.y };
    } else {
      const minX = updated[draggingIdx - 1].x + 6;
      const maxX = updated[draggingIdx + 1].x - 6;
      updated[draggingIdx] = {
        x: Math.max(minX, Math.min(maxX, raw.x)),
        y: raw.y,
      };
    }
    onChange(updated);
  };

  const handleBackgroundClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingIdx !== null) return;
    if ((e.target as Element).tagName === 'circle') return;
    if (sortedPoints.length >= 9) return;
    const newPt = clientToCurve(e.clientX, e.clientY);
    // Avoid adding too close to existing X
    const tooClose = sortedPoints.some((p) => Math.abs(p.x - newPt.x) < 10);
    if (tooClose) return;
    const next = [...sortedPoints, newPt].sort((a, b) => a.x - b.x);
    onChange(next);
  };

  const handleNodeDoubleClick = (idx: number) => {
    if (idx === 0 || idx === sortedPoints.length - 1) return;
    if (sortedPoints.length <= 2) return;
    const next = sortedPoints.filter((_, i) => i !== idx);
    setActiveIdx(null);
    onChange(next);
  };

  const inspected = activeIdx !== null ? sortedPoints[activeIdx] : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono text-[#8C95A4] tabular-nums">
          {inspected
            ? fmt(t.toneCurve.inOut, { x: inspected.x, y: inspected.y })
            : fmt(t.toneCurve.blacksWhites, {
                blacks: sortedPoints[0]?.y ?? 0,
                whites: sortedPoints[sortedPoints.length - 1]?.y ?? 255,
              })}
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[#8C95A4] hover:text-[#E5A93B] transition-colors cursor-pointer"
          title={t.toneCurve.resetTitle}
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t.toneCurve.reset}</span>
        </button>
      </div>

      <div className="rounded-md border border-[#232730] bg-[#0B0C0E] p-1.5">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerLeave={() => setDraggingIdx(null)}
          onClick={handleBackgroundClick}
          className="w-full aspect-square block touch-none cursor-crosshair"
          role="img"
          aria-label={t.toneCurve.ariaLabel}
        >
          {/* 4x4 grid */}
          {[1, 2, 3].map((i) => {
            const pos = (SIZE / 4) * i;
            return (
              <g key={i}>
                <line
                  x1={pos}
                  y1={0}
                  x2={pos}
                  y2={SIZE}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                />
                <line
                  x1={0}
                  y1={pos}
                  x2={SIZE}
                  y2={pos}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Identity diagonal reference */}
          <line
            x1={0}
            y1={SIZE}
            x2={SIZE}
            y2={0}
            stroke="rgba(255,255,255,0.14)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Monotone cubic spline curve */}
          <path
            d={curvePath}
            fill="none"
            stroke="#E6E8EC"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          {/* Draggable control nodes */}
          {sortedPoints.map((pt, idx) => {
            const cx = (pt.x / 255) * SIZE;
            const cy = SIZE - (pt.y / 255) * SIZE;
            const isActive = draggingIdx === idx || activeIdx === idx;
            return (
              <circle
                key={`${idx}-${pt.x}`}
                cx={cx}
                cy={cy}
                r={isActive ? 5.5 : 4.5}
                fill={isActive ? '#E5A93B' : '#141619'}
                stroke={isActive ? '#FFF7E6' : '#E5A93B'}
                strokeWidth="1.75"
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.target as Element).setPointerCapture(e.pointerId);
                  setDraggingIdx(idx);
                  setActiveIdx(idx);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  handleNodeDoubleClick(idx);
                }}
              />
            );
          })}
        </svg>
      </div>

      <p className="text-[10px] text-[#666E7C]">
        {t.toneCurve.hint}
      </p>
    </div>
  );
};
