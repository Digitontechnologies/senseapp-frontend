import React from 'react';
import { Loader2, X } from 'lucide-react';

export function StatusBadge({ status }: { status: string }) {
  const colorMap: Record<string, string> = {
    NEW: 'bg-blue-50 text-blue-700 border-blue-200',
    ASSIGNED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    CONTACTED: 'bg-sky-50 text-sky-700 border-sky-200',
    INTERESTED: 'bg-amber-50 text-amber-700 border-amber-200',
    FOLLOW_UP_REQUIRED: 'bg-orange-50 text-orange-700 border-orange-200',
    REGISTRATION_LINK_SENT: 'bg-purple-50 text-purple-700 border-purple-200',
    REGISTRATION_COMPLETED: 'bg-teal-50 text-teal-700 border-teal-200',
    CONVERTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    SENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    PROOF_SUBMITTED: 'bg-blue-50 text-blue-700 border-blue-200',
    PAYMENT_LINK_SENT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    NOT_REQUESTED: 'bg-slate-100 text-slate-600 border-slate-200',
    NOT_STARTED: 'bg-slate-100 text-slate-600 border-slate-200',
    UPCOMING: 'bg-sky-50 text-sky-700 border-sky-200',
    ONGOING: 'bg-blue-50 text-blue-700 border-blue-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    LOST: 'bg-rose-50 text-rose-700 border-rose-200',
    FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
    NOT_INTERESTED: 'bg-slate-100 text-slate-600 border-slate-200',
    NO_RESPONSE: 'bg-slate-100 text-slate-600 border-slate-200',
    MORE_INFO_REQUIRED: 'bg-orange-50 text-orange-700 border-orange-200',
  };

  const cls = colorMap[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {status.replace(/_/g, ' ')}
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-3">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
        <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">{icon}</div>
      </div>
      <div className="mt-3 text-2xl font-bold text-slate-900">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </div>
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
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div className={`bg-white rounded-2xl border border-slate-200 shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 rounded-lg p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
