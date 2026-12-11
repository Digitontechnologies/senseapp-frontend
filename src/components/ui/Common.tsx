import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CountUpNumber, MiniSparkline } from './AnimatedPrimitives';
import { useLiquidCard } from './LiquidCardGrid';

const STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  ASSIGNED: 'Assigned',
  CONTACTED: 'Contacted',
  INTERESTED: 'Interested',
  FOLLOW_UP_REQUIRED: 'Follow Up',
  REGISTRATION_LINK_SENT: 'Reg Link Sent',
  REGISTRATION_COMPLETED: 'Reg Completed',
  CONVERTED: 'Converted',
  APPROVED: 'Approved',
  PAID: 'Paid',
  COMPLETED: 'Completed',
  ACTIVE: 'Active',
  SENT: 'Sent',
  PENDING_APPROVAL: 'Pending Approval',
  PENDING: 'Pending',
  PROOF_SUBMITTED: 'Proof Submitted',
  PAYMENT_LINK_SENT: 'Pay Link Sent',
  NOT_REQUESTED: 'Not Requested',
  NOT_STARTED: 'Not Started',
  UPCOMING: 'Upcoming',
  ONGOING: 'Ongoing',
  REJECTED: 'Rejected',
  LOST: 'Lost',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  NOT_INTERESTED: 'Not Interested',
  NO_RESPONSE: 'No Response',
  MORE_INFO_REQUIRED: 'Info Required',
};

export function StatusBadge({ status }: { status: string }) {
  const toneMap: Record<string, string> = {
    NEW: 'status-badge--sky',
    ASSIGNED: 'status-badge--purple',
    CONTACTED: 'status-badge--sky',
    INTERESTED: 'status-badge--amber',
    FOLLOW_UP_REQUIRED: 'status-badge--amber',
    REGISTRATION_LINK_SENT: 'status-badge--purple',
    REGISTRATION_COMPLETED: 'status-badge--lime',
    CONVERTED: 'status-badge--emerald',
    APPROVED: 'status-badge--emerald',
    PAID: 'status-badge--emerald',
    COMPLETED: 'status-badge--emerald',
    ACTIVE: 'status-badge--lime',
    SENT: 'status-badge--emerald',
    PENDING_APPROVAL: 'status-badge--amber',
    PENDING: 'status-badge--amber',
    PROOF_SUBMITTED: 'status-badge--sky',
    PAYMENT_LINK_SENT: 'status-badge--purple',
    NOT_REQUESTED: 'status-badge--slate',
    NOT_STARTED: 'status-badge--slate',
    UPCOMING: 'status-badge--sky',
    ONGOING: 'status-badge--lime',
    REJECTED: 'status-badge--rose',
    LOST: 'status-badge--rose',
    FAILED: 'status-badge--rose',
    CANCELLED: 'status-badge--rose',
    NOT_INTERESTED: 'status-badge--slate',
    NO_RESPONSE: 'status-badge--slate',
    MORE_INFO_REQUIRED: 'status-badge--amber',
  };

  const toneCls = toneMap[status] || 'status-badge--slate';
  const label = STATUS_LABELS[status] || status.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${toneCls}`}>
      {label}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-3">{action}</div>}
    </div>
  );
}

export type CardColorTone =
  | 'emerald'
  | 'lime'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'teal'
  | 'orange'
  | 'violet'
  | 'sky'
  | 'indigo'
  | 'fuchsia';

const TONE_CLASSES: Record<
  CardColorTone,
  { card: string; topBar: string; glow: string; icon: string; pill: string; dot: string; sub: string; waveRgb: string }
> = {
  emerald: {
    card: 'hover:border-emerald-400/40',
    topBar: 'from-emerald-400/90 via-emerald-400/35 to-transparent',
    glow: 'from-emerald-500/22',
    icon: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400',
    pill: 'bg-emerald-500/12 border-emerald-400/25 text-emerald-300',
    dot: 'bg-emerald-400',
    sub: 'text-emerald-400',
    waveRgb: '52, 211, 153',
  },
  lime: {
    card: 'hover:border-[#C6F432]/45',
    topBar: 'from-[#C6F432]/90 via-[#C6F432]/35 to-transparent',
    glow: 'from-[#C6F432]/22',
    icon: 'bg-[#C6F432]/15 border-[#C6F432]/30 text-[#C6F432]',
    pill: 'bg-[#C6F432]/12 border-[#C6F432]/25 text-[#C6F432]',
    dot: 'bg-[#C6F432]',
    sub: 'text-[#C6F432]',
    waveRgb: '198, 244, 50',
  },
  amber: {
    card: 'hover:border-amber-400/40',
    topBar: 'from-amber-400/90 via-amber-400/35 to-transparent',
    glow: 'from-amber-500/22',
    icon: 'bg-amber-500/15 border-amber-400/30 text-amber-400',
    pill: 'bg-amber-500/12 border-amber-400/25 text-amber-300',
    dot: 'bg-amber-400',
    sub: 'text-amber-400',
    waveRgb: '251, 191, 36',
  },
  cyan: {
    card: 'hover:border-cyan-400/40',
    topBar: 'from-cyan-400/90 via-cyan-400/35 to-transparent',
    glow: 'from-cyan-500/22',
    icon: 'bg-cyan-500/15 border-cyan-400/30 text-cyan-400',
    pill: 'bg-cyan-500/12 border-cyan-400/25 text-cyan-300',
    dot: 'bg-cyan-400',
    sub: 'text-cyan-400',
    waveRgb: '34, 211, 238',
  },
  rose: {
    card: 'hover:border-rose-400/40',
    topBar: 'from-rose-400/90 via-rose-400/35 to-transparent',
    glow: 'from-rose-500/22',
    icon: 'bg-rose-500/15 border-rose-400/30 text-rose-400',
    pill: 'bg-rose-500/12 border-rose-400/25 text-rose-300',
    dot: 'bg-rose-400',
    sub: 'text-rose-400',
    waveRgb: '251, 113, 133',
  },
  teal: {
    card: 'hover:border-teal-400/40',
    topBar: 'from-teal-400/90 via-teal-400/35 to-transparent',
    glow: 'from-teal-500/22',
    icon: 'bg-teal-500/15 border-teal-400/30 text-teal-400',
    pill: 'bg-teal-500/12 border-teal-400/25 text-teal-300',
    dot: 'bg-teal-400',
    sub: 'text-teal-400',
    waveRgb: '45, 212, 191',
  },
  orange: {
    card: 'hover:border-orange-400/40',
    topBar: 'from-orange-400/90 via-orange-400/35 to-transparent',
    glow: 'from-orange-500/22',
    icon: 'bg-orange-500/15 border-orange-400/30 text-orange-400',
    pill: 'bg-orange-500/12 border-orange-400/25 text-orange-300',
    dot: 'bg-orange-400',
    sub: 'text-orange-400',
    waveRgb: '251, 146, 60',
  },
  violet: {
    card: 'hover:border-[#C6F432]/45',
    topBar: 'from-[#C6F432]/90 via-[#C6F432]/35 to-transparent',
    glow: 'from-[#C6F432]/20',
    icon: 'bg-[#C6F432]/15 border-[#C6F432]/30 text-[#C6F432]',
    pill: 'bg-[#C6F432]/12 border-[#C6F432]/25 text-[#C6F432]',
    dot: 'bg-[#C6F432]',
    sub: 'text-[#C6F432]',
    waveRgb: '198, 244, 50',
  },
  sky: {
    card: 'hover:border-sky-400/40',
    topBar: 'from-sky-400/90 via-sky-400/35 to-transparent',
    glow: 'from-sky-500/20',
    icon: 'bg-sky-500/15 border-sky-400/30 text-sky-400',
    pill: 'bg-sky-500/12 border-sky-400/25 text-sky-300',
    dot: 'bg-sky-400',
    sub: 'text-sky-400',
    waveRgb: '56, 189, 248',
  },
  indigo: {
    card: 'hover:border-[#C6F432]/45',
    topBar: 'from-[#C6F432]/90 via-[#C6F432]/35 to-transparent',
    glow: 'from-[#C6F432]/18',
    icon: 'bg-[#C6F432]/15 border-[#C6F432]/30 text-[#C6F432]',
    pill: 'bg-[#C6F432]/12 border-[#C6F432]/25 text-[#C6F432]',
    dot: 'bg-[#C6F432]',
    sub: 'text-[#C6F432]',
    waveRgb: '198, 244, 50',
  },
  fuchsia: {
    card: 'hover:border-[#E6FF7A]/45',
    topBar: 'from-[#E6FF7A]/90 via-[#E6FF7A]/35 to-transparent',
    glow: 'from-[#E6FF7A]/18',
    icon: 'bg-[#E6FF7A]/15 border-[#E6FF7A]/30 text-[#E6FF7A]',
    pill: 'bg-[#E6FF7A]/12 border-[#E6FF7A]/25 text-[#E6FF7A]',
    dot: 'bg-[#E6FF7A]',
    sub: 'text-[#E6FF7A]',
    waveRgb: '230, 255, 122',
  },
};

export function StatCard({
  label,
  value,
  numericValue,
  prefix = '',
  unit,
  badgeText,
  sparkline,
  accentColor = '#C6F432',
  colorTone = 'emerald',
  delay = 0,
  icon,
  sub,
  subIcon,
  to,
}: {
  label: string;
  value?: string | number;
  numericValue?: number;
  prefix?: string;
  unit?: string;
  badgeText?: string;
  sparkline?: number[];
  accentColor?: string;
  colorTone?: CardColorTone;
  delay?: number;
  icon: React.ReactNode;
  sub?: string;
  subIcon?: React.ReactNode;
  to?: string;
}) {
  const prefersReduced = useReducedMotion();
  const tone = TONE_CLASSES[colorTone];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { setActiveCardId } = useLiquidCard();

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Subtle 3D tilt (max ±3deg) via CSS custom properties for smooth GPU composition
    const normX = (x / rect.width - 0.5) * 2;
    const normY = (y / rect.height - 0.5) * 2;
    cardRef.current.style.setProperty('--tilt-x', `${(-normY * 3).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--tilt-y', `${(normX * 3).toFixed(2)}deg`);
  };

  const resetTiltAndHover = () => {
    if (cardRef.current) {
      cardRef.current.style.setProperty('--tilt-x', '0deg');
      cardRef.current.style.setProperty('--tilt-y', '0deg');
    }
  };

  const cardInner = (
    <div
      ref={cardRef}
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch') return;
        setActiveCardId(label);
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTiltAndHover}
      style={{ '--beam-rgb': tone.waveRgb } as React.CSSProperties}
      className={`dark-glass-card glass-shine kpi-popout ${tone.card} ${to ? 'cursor-pointer' : ''} h-full relative overflow-hidden rounded-[20px] p-5 flex flex-col justify-between group`}
    >
      {/* Flowing Full-Perimeter Accent Border Light */}
      <div
        aria-hidden="true"
        className="kpi-border-beam pointer-events-none absolute inset-0 rounded-[20px] p-[1.5px] overflow-hidden z-[1]"
        style={{
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      >
        <div className="kpi-border-beam-spinner" />
      </div>

      {/* Soft Top-Left Corner Radial Spotlight Glow */}
      <div
        className={`pointer-events-none absolute -top-12 -left-12 w-36 h-36 rounded-full bg-gradient-to-br ${tone.glow} to-transparent blur-xl opacity-85`}
      />

      <div className="relative z-10 flex flex-col h-full justify-between">
        <div>
          {/* TOP ROW: Icon Container Left + Status Badge Right */}
          <div className="flex items-center justify-between gap-2">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5 ${tone.icon}`}
            >
              <span className="hover-icon flex items-center justify-center">{icon}</span>
            </div>

            {badgeText ? (
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${tone.pill}`}
              >
                {badgeText}
              </span>
            ) : sparkline ? (
              <MiniSparkline
                points={sparkline}
                color={accentColor}
                idSuffix={label.toLowerCase().replace(/[^a-z0-9]/g, '')}
              />
            ) : null}
          </div>

          {/* MIDDLE: Large Metric Number + Unit + Colored Dot + Uppercase Label */}
          <div className="mt-4 flex items-baseline gap-1.5 transition-transform duration-300 origin-left group-hover:scale-[1.03]">
            <span className="text-3xl font-extrabold text-white tracking-tight leading-none">
              {typeof numericValue === 'number' ? (
                <CountUpNumber value={numericValue} prefix={prefix} />
              ) : (
                value
              )}
            </span>
            {unit && <span className="text-sm font-medium text-slate-400">{unit}</span>}
          </div>

          <div className="mt-2 flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`} />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
              {label}
            </span>
          </div>
        </div>

        {/* BOTTOM: Thin Horizontal Divider + Status Description with Matching Icon */}
        {sub && (
          <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center gap-1.5">
            {subIcon && <span className={`shrink-0 ${tone.sub}`}>{subIcon}</span>}
            <span className={`text-xs font-medium truncate ${tone.sub}`}>{sub}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      className="h-full"
    >
      {to ? (
        <Link to={to} className="block h-full focus:outline-none">
          {cardInner}
        </Link>
      ) : (
        cardInner
      )}
    </motion.div>
  );
}

export function LoadingScreen({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
      <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`dark-glass-card rounded-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col text-slate-100`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <button onClick={onClose} className="text-slate-400 hover:text-white rounded-lg p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
