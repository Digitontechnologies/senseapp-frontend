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
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
          {/* Background Track Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={strokeWidth}
          />

          {/* Animated Ring Segments */}
          {computed.map((seg) => {
            if (seg.arcLength <= 0) return null;
            const isHovered = hoveredIdx === seg.idx;
            const isDimmed = hoveredIdx !== null && !isHovered;
            const gap = computed.filter((s) => s.value > 0).length > 1 ? 4 : 0;
            const visibleArc = Math.max(seg.arcLength - gap, 1);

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
                  opacity: isDimmed ? 0.38 : 1,
                }}
                transition={{
                  strokeDashoffset: {
                    duration: 1.15,
                    delay: seg.idx * 0.14,
                    ease: [0.16, 1, 0.3, 1],
                  },
                  opacity: { duration: 0.2 },
                }}
                style={{
                  filter: isHovered ? `drop-shadow(0 0 10px ${seg.color})` : 'none',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>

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
                  ? 'bg-white/10 border-cyan-400/40'
                  : 'bg-white/5 border-white/5 hover:border-cyan-400/30'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="text-slate-200 truncate">{seg.label.replace(/_/g, ' ')}</span>
                </div>
                <div className="text-slate-300 font-semibold shrink-0 ml-2">
                  {seg.value} <span className="text-cyan-300">({seg.percentage}%)</span>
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
