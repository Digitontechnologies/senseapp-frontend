import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function AnimatedDonutChart({
  segments,
  size = 176,
  strokeWidth = 18,
  centerLabel = 'Total',
  showLegend = true,
}: {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  showLegend?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const total = useMemo(() => segments.reduce((sum, s) => sum + s.value, 0), [segments]);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const computed = useMemo(() => {
    let cumulativeFraction = 0;
    return segments.map((seg, idx) => {
      const fraction = total > 0 ? seg.value / total : 0;
      const percentage = total > 0 ? Math.round(fraction * 100) : 0;
      const arcLength = fraction * circumference;
      const startAngle = cumulativeFraction * 360 - 90;
      cumulativeFraction += fraction;
      return {
        ...seg,
        idx,
        fraction,
        percentage,
        arcLength,
        startAngle,
      };
    });
  }, [segments, total, circumference]);

  const hovered = hoveredIdx !== null ? computed[hoveredIdx] : null;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
          {/* Subtle Recessed Track Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.12)"
            strokeWidth={strokeWidth}
          />

          {/* Crisp Solid Segmented Arcs */}
          {computed.map((seg) => {
            if (seg.arcLength <= 0) return null;
            const isHovered = hoveredIdx === seg.idx;
            const isDimmed = hoveredIdx !== null && !isHovered;
            const activeCount = computed.filter((s) => s.value > 0).length;
            const gap = activeCount > 1 ? 8 : 0;
            const visibleArc = Math.max(seg.arcLength - gap, 2);

            return (
              <motion.circle
                key={seg.label}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${visibleArc} ${circumference}`}
                transform={`rotate(${seg.startAngle} ${center} ${center})`}
                initial={prefersReduced ? { strokeDashoffset: 0 } : { strokeDashoffset: visibleArc }}
                animate={{
                  strokeDashoffset: 0,
                  opacity: isDimmed ? 0.32 : 1,
                }}
                transition={{
                  strokeDashoffset: {
                    duration: 0.9,
                    delay: seg.idx * 0.12,
                    ease: [0.16, 1, 0.3, 1],
                  },
                  opacity: { duration: 0.18 },
                }}
                style={{
                  filter: isHovered ? `drop-shadow(0 0 10px ${seg.color}99)` : 'none',
                  cursor: 'pointer',
                  transition: 'stroke-width 180ms ease, filter 180ms ease',
                }}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

        {/* Clean Inner Hairline Ring */}
        <div
          aria-hidden="true"
          style={{
            width: Math.max(size - strokeWidth * 2 - 10, 48),
            height: Math.max(size - strokeWidth * 2 - 10, 48),
          }}
          className="pointer-events-none absolute rounded-full border border-white/[0.06]"
        />

        {/* Center Metric Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
          <span className="text-2xl font-bold text-white leading-none">
            {hovered ? `${hovered.percentage}%` : total.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] font-medium text-slate-400 mt-1 truncate max-w-[96px]">
            {hovered ? `${hovered.value} • ${hovered.label}` : centerLabel}
          </span>
        </div>
      </div>

      {showLegend && computed.length > 0 && (
        <div className="w-full space-y-1.5">
          {computed.map((seg) => (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-default ${
                hoveredIdx === seg.idx
                  ? 'bg-white/10 border-white/25'
                  : 'bg-white/5 border-white/5 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="text-slate-200 truncate">{seg.label.replace(/_/g, ' ')}</span>
                </div>
                <div className="text-slate-300 font-semibold shrink-0 ml-2">
                  {seg.value}{' '}
                  <span className="font-semibold" style={{ color: seg.color }}>
                    ({seg.percentage}%)
                  </span>
                </div>
              </div>
              <div className="h-1 w-full rounded-full bg-slate-800/80 overflow-hidden">
                <motion.div
                  initial={prefersReduced ? { width: `${seg.percentage}%` } : { width: 0 }}
                  animate={{ width: `${seg.percentage}%` }}
                  transition={{ duration: 0.9, delay: 0.15 + seg.idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
