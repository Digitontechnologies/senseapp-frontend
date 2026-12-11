import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Sparkles,
  FileCheck2,
  Clock,
  CreditCard,
  CheckCircle2,
  IndianRupee,
  TrendingUp,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { motion, useReducedMotion } from 'framer-motion';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, StatCard, StatusBadge } from '../../components/ui/Common';
import { GlassMotionCard } from '../../components/ui/AnimatedPrimitives';
import { AnimatedDonutChart } from '../../components/ui/AnimatedDonutChart';
import { LiquidCardGrid } from '../../components/ui/LiquidCardGrid';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const CHART_COLORS = ['#C6F432', '#38BDF8', '#E6FF7A', '#A78BFA', '#34D399', '#8A949E'];
const DONUT_COLORS = ['#A855F7', '#FB7185', '#F59E0B', '#EC4899', '#8B5CF6', '#F97316'];

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: { percentage?: number };
}

function DarkGlassTooltip({
  active,
  payload,
  label,
  valuePrefix = '',
  showPercentage = false,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  valuePrefix?: string;
  showPercentage?: boolean;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const pct = item?.payload?.percentage;

  return (
    <div className="rounded-xl bg-slate-950/95 border border-cyan-400/35 px-3.5 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.55)] backdrop-blur-md">
      {(label || item.name) && (
        <div className="text-[11px] font-medium text-slate-300 mb-0.5">{label || item.name}</div>
      )}
      <div className="text-sm font-bold text-white flex items-center gap-1.5">
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: item.color || '#38bdf8' }}
        />
        <span>
          {valuePrefix}
          {typeof item.value === 'number' ? item.value.toLocaleString('en-IN') : item.value}
          {showPercentage && typeof pct === 'number' ? (
            <span className="text-cyan-300 font-semibold ml-1.5">({pct}%)</span>
          ) : null}
        </span>
      </div>
    </div>
  );
}

interface AdminDashboardData {
  kpis: {
    totalLeads: number;
    newLeadsToday: number;
    totalRegistrations: number;
    pendingApprovals: number;
    paymentPending: number;
    totalPaidStudents: number;
    totalRevenue: number;
    activeBatches: number;
    totalTrainers: number;
    totalCompletedStudents: number;
    certificatesIssued: number;
  };
  charts: {
    dailyLeadGrowth: Array<{ date: string; count: number }>;
    courseWiseEnquiries: Array<{ name: string; count: number }>;
    leadConversion: Array<{ status: string; count: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    paymentStatus: Array<{ status: string; count: number }>;
    trainerWiseStudents: Array<{ name: string; count: number }>;
    leadSources?: Array<{ source: string; count: number; percentage: number }>;
  };
  recentActivities: {
    recentLeads: Array<{ id: string; leadCode: string; studentName: string; createdAt: string; course: { name: string } }>;
    recentRegistrations: Array<{ id: string; registrationCode: string; fullName: string; status: string; submittedAt: string }>;
    recentPayments: Array<{
      id: string;
      status: string;
      courseFee: number;
      updatedAt: string;
      registration: { fullName: string; registrationCode: string };
    }>;
    recentRecommendations: Array<{
      id: string;
      recommendedAt: string;
      trainer: { name: string };
      student: { studentCode: string; registration: { fullName: string } };
    }>;
  };
}

export function AdminDashboardPage() {
  const { showError } = useToast();
  const prefersReduced = useReducedMotion();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (silent = false) => {
      try {
        const res = await api.get('/dashboard/admin');
        setData((prev) => {
          if (silent && prev && JSON.stringify(prev) === JSON.stringify(res.data)) {
            return prev;
          }
          return res.data;
        });
      } catch (err) {
        if (!silent) showError(getErrorMessage(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [showError]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const silentRefresh = useCallback(() => load(true), [load]);
  useAutoRefresh(silentRefresh, 10000);

  const courseEnquirySegments = useMemo(() => {
    const raw = data?.charts.courseWiseEnquiries || [];
    return raw.map((item, idx) => ({
      label: item.name,
      value: item.count,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));
  }, [data]);

  const dailyLeadMax = useMemo(() => {
    const counts = (data?.charts.dailyLeadGrowth || []).map((d) => d.count);
    const maxVal = Math.max(...counts, 0);
    if (maxVal <= 2) return 3;
    return Math.ceil(maxVal * 1.25);
  }, [data]);

  if (loading) return <LoadingScreen />;
  if (!data) return null;

  const { kpis, charts, recentActivities } = data;
  const leadSpark = charts.dailyLeadGrowth.slice(-7).map((d) => d.count);
  const revSpark =
    charts.monthlyRevenue.length >= 2
      ? charts.monthlyRevenue.map((m) => m.revenue)
      : [0, Math.round(kpis.totalRevenue * 0.4), kpis.totalRevenue];

  return (
    <div className="space-y-4">
      {/* 8 Operations-Style Spotlight KPI Cards */}
      <LiquidCardGrid>
        <StatCard
          to="/admin/leads"
          label="Total Leads"
          numericValue={kpis.totalLeads}
          badgeText="↗ Live"
          colorTone="emerald"
          sub="All enquiries captured"
          subIcon={<TrendingUp className="w-3.5 h-3.5" />}
          delay={0.02}
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/leads"
          label="New Leads Today"
          numericValue={kpis.newLeadsToday}
          badgeText="Today"
          colorTone="lime"
          sub="Incoming enquiries"
          subIcon={<TrendingUp className="w-3.5 h-3.5" />}
          delay={0.04}
          icon={<Sparkles className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/registrations"
          label="Registrations"
          numericValue={kpis.totalRegistrations}
          badgeText="↗ Active"
          colorTone="amber"
          sub="Submitted registrations"
          subIcon={<FileCheck2 className="w-3.5 h-3.5" />}
          delay={0.06}
          icon={<FileCheck2 className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/registrations"
          label="Pending Approvals"
          numericValue={kpis.pendingApprovals}
          badgeText="Review"
          colorTone="cyan"
          sub="Awaiting admin review"
          subIcon={<Clock className="w-3.5 h-3.5" />}
          delay={0.08}
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/payments"
          label="Payment Pending"
          numericValue={kpis.paymentPending}
          badgeText="Queue"
          colorTone="rose"
          sub="Awaiting fee verification"
          subIcon={<Clock className="w-3.5 h-3.5" />}
          delay={0.1}
          icon={<CreditCard className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/students"
          label="Paid Students"
          numericValue={kpis.totalPaidStudents}
          badgeText="✓ Verified"
          colorTone="teal"
          sub="Confirmed enrollments"
          subIcon={<ShieldCheck className="w-3.5 h-3.5" />}
          delay={0.12}
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/payments"
          label="Total Revenue"
          numericValue={kpis.totalRevenue}
          prefix="₹"
          badgeText="INR"
          colorTone="lime"
          sub="Verified fee collections"
          subIcon={<TrendingUp className="w-3.5 h-3.5" />}
          delay={0.14}
          icon={<IndianRupee className="w-5 h-5" />}
        />
        <StatCard
          to="/admin/students"
          label="Total Completed Students"
          numericValue={kpis.totalCompletedStudents}
          badgeText="✓ Completed"
          colorTone="orange"
          sub="Training completed students"
          subIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
          delay={0.16}
          icon={<GraduationCap className="w-5 h-5" />}
        />
      </LiquidCardGrid>

      {/* Primary Analytics Row: Daily Lead Growth + Course-wise Enquiries */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* 1. Daily Lead Growth (Dynamic Y-axis + Glowing Gradient Line) */}
        <GlassMotionCard className="lg:col-span-7 p-5" delay={0.08}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Daily Lead Growth</h3>
              <p className="text-xs text-slate-400 mt-0.5">Last 14 days enquiry velocity</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <TrendingUp className="w-3.5 h-3.5" /> Live Trend
            </span>
          </div>
          <div className="h-56 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailyLeadGrowth} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="leadGlowStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#C6F432" />
                    <stop offset="50%" stopColor="#E6FF7A" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                  <linearGradient id="leadGlowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C6F432" stopOpacity={0.35} />
                    <stop offset="65%" stopColor="#E6FF7A" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#C6F432" stopOpacity={0.01} />
                  </linearGradient>
                  <filter id="neonLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(val: string) => val.slice(5)}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, dailyLeadMax]}
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<DarkGlassTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Leads"
                  stroke="url(#leadGlowStroke)"
                  strokeWidth={3}
                  fill="url(#leadGlowFill)"
                  filter="url(#neonLineGlow)"
                  dot={(dotProps: { cx?: number; cy?: number; payload?: { count?: number }; index?: number }) => {
                    const { cx = 0, cy = 0, payload, index = 0 } = dotProps;
                    if (!payload?.count) {
                      return <circle key={`dot-${index}`} cx={cx} cy={cy} r={2.5} fill="#14181C" stroke="#C6F432" strokeWidth={1.5} />;
                    }
                    return (
                      <g key={`dot-${index}`}>
                        <circle cx={cx} cy={cy} r={8} fill="#C6F432" fillOpacity={0.28}>
                          {!prefersReduced && (
                            <>
                              <animate attributeName="r" values="6;14;6" dur="2.6s" repeatCount="indefinite" />
                              <animate attributeName="fill-opacity" values="0.45;0.05;0.45" dur="2.6s" repeatCount="indefinite" />
                            </>
                          )}
                        </circle>
                        <circle cx={cx} cy={cy} r={4.5} fill="#C6F432" stroke="#14181C" strokeWidth={2} />
                      </g>
                    );
                  }}
                  activeDot={{ r: 7, fill: '#E6FF7A', stroke: '#14181C', strokeWidth: 2 }}
                  isAnimationActive={!prefersReduced}
                  animationDuration={1500}
                  animationEasing="ease-in-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassMotionCard>

        {/* 2. Course-wise Enquiries (Standard Ring-Fill Animated Donut Chart) */}
        <GlassMotionCard className="lg:col-span-5 p-5" delay={0.12}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-white">Course-wise Enquiries</h3>
            <p className="text-xs text-slate-400 mt-0.5">Distribution across active internship programs</p>
          </div>
          <AnimatedDonutChart
            segments={courseEnquirySegments}
            size={168}
            strokeWidth={18}
            centerLabel="Enquiries"
            showLegend={true}
          />
        </GlassMotionCard>
      </div>

      {/* Secondary Row: Lead Source Analytics + Monthly Revenue + Trainer-wise Students */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Lead Source Analytics */}
        <GlassMotionCard className="p-5 flex flex-col justify-between" delay={0.16}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Lead Source Analytics</h3>
                <p className="text-xs text-slate-400 mt-0.5">Acquisition channels &amp; share</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C6F432]/15 text-[#C6F432] border border-[#C6F432]/30">
                {kpis.totalLeads} Total
              </span>
            </div>

            <div className="space-y-3">
              {!charts.leadSources?.length ? (
                <p className="text-xs text-slate-400 py-6 text-center">No lead source data recorded yet.</p>
              ) : (
                charts.leadSources.map((item, idx) => (
                  <div
                    key={item.source}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{item.source}</span>
                      <span className="text-slate-300 font-semibold">
                        {item.count} leads{' '}
                        <span className="text-[#C6F432] ml-1">({item.percentage}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden border border-white/5">
                      <motion.div
                        initial={prefersReduced ? { width: `${item.percentage}%` } : { width: 0 }}
                        animate={{ width: `${item.percentage}%` }}
                        transition={{ duration: 0.85, delay: 0.1 + idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#C6F432] via-[#E6FF7A] to-[#38BDF8] shadow-[0_0_12px_rgba(198,244,50,0.4)]"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
            <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Top Channel</div>
              <div className="font-semibold text-white mt-0.5 truncate">
                {charts.leadSources?.[0]?.source || 'N/A'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">New Today</div>
              <div className="font-semibold text-[#C6F432] mt-0.5">{kpis.newLeadsToday} Leads</div>
            </div>
          </div>
        </GlassMotionCard>

        {/* Monthly Revenue (INR) */}
        <GlassMotionCard className="p-5 flex flex-col justify-between" delay={0.2}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Monthly Revenue (INR)</h3>
              <p className="text-xs text-slate-400 mt-0.5">Verified fee collections</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
              ₹{kpis.totalRevenue.toLocaleString('en-IN')}
            </span>
          </div>

          {charts.monthlyRevenue.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 px-4 rounded-xl bg-white/[0.02] border border-dashed border-white/10 text-center">
              <div className="w-10 h-10 rounded-xl bg-[#C6F432]/15 border border-[#C6F432]/30 text-[#C6F432] flex items-center justify-center mb-2.5">
                <IndianRupee className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-white">No Verified Payments Yet</div>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[220px]">
                Monthly revenue bars will appear automatically once Admin verifies student payments.
              </p>
            </div>
          ) : (
            <div className="h-48 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyRevenue} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C6F432" />
                      <stop offset="100%" stopColor="#38BDF8" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(198, 244, 50, 0.08)' }}
                    content={<DarkGlassTooltip valuePrefix="₹" />}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="url(#revBarGrad)"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={!prefersReduced}
                    animationDuration={1000}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400">Paid Students</span>
            <span className="font-semibold text-white">{kpis.totalPaidStudents} Verified</span>
          </div>
        </GlassMotionCard>

        {/* Trainer-wise Students */}
        <GlassMotionCard className="p-5 flex flex-col justify-between" delay={0.24}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Trainer-wise Students</h3>
                <p className="text-xs text-slate-400 mt-0.5">Active mentor allocation</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-400 border border-sky-400/30">
                {kpis.totalTrainers} Trainers
              </span>
            </div>

            <div className="space-y-3">
              {charts.trainerWiseStudents.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No active trainers configured.</p>
              ) : (
                (() => {
                  const totalAssigned = charts.trainerWiseStudents.reduce((s, t) => s + t.count, 0);
                  return charts.trainerWiseStudents.map((t, idx) => {
                    const pct = totalAssigned > 0 ? Math.round((t.count / totalAssigned) * 100) : 0;
                    const barColor = idx % 2 === 0 ? 'from-[#C6F432] to-[#34D399]' : 'from-[#38BDF8] to-[#A78BFA]';
                    return (
                      <div
                        key={t.name}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold text-[#C6F432] shrink-0">
                              {t.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs font-semibold text-white truncate">{t.name}</span>
                          </div>
                          <span className="text-xs font-semibold text-slate-300 shrink-0">
                            {t.count} {t.count === 1 ? 'Student' : 'Students'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800/80 overflow-hidden">
                          <motion.div
                            initial={prefersReduced ? { width: `${pct}%` } : { width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.85, delay: 0.12 + idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                            className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                          />
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400">Active Batches</span>
            <span className="font-semibold text-white">{kpis.activeBatches} Running</span>
          </div>
        </GlassMotionCard>
      </div>

      {/* Pipeline & Payment Breakdown */}
      <div className="grid lg:grid-cols-2 gap-4">
        <GlassMotionCard className="p-5" delay={0.28}>
          <h3 className="text-sm font-semibold text-white mb-4">Lead Conversion Pipeline</h3>
          <AnimatedDonutChart
            segments={charts.leadConversion.map((item, i) => ({
              label: item.status,
              value: item.count,
              color: DONUT_COLORS[i % DONUT_COLORS.length],
            }))}
            size={156}
            strokeWidth={16}
            centerLabel="Leads"
            showLegend={true}
          />
        </GlassMotionCard>

        <GlassMotionCard className="p-5" delay={0.32}>
          <h3 className="text-sm font-semibold text-white mb-4">Payment Status Breakdown</h3>
          <AnimatedDonutChart
            segments={charts.paymentStatus.map((item, i) => ({
              label: item.status,
              value: item.count,
              color: DONUT_COLORS[i % DONUT_COLORS.length],
            }))}
            size={156}
            strokeWidth={16}
            centerLabel="Payments"
            showLegend={true}
          />
        </GlassMotionCard>
      </div>

      {/* Recent Activities */}
      <div className="grid md:grid-cols-2 gap-4">
        <GlassMotionCard className="p-5" delay={0.36}>
          <h3 className="text-sm font-semibold text-white mb-3">Recent Leads</h3>
          <div className="space-y-2.5">
            {recentActivities.recentLeads.length === 0 ? (
              <p className="text-xs text-slate-400">No leads recorded yet.</p>
            ) : (
              recentActivities.recentLeads.map((l) => (
                <div key={l.id} className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                  <div>
                    <span className="font-mono font-semibold text-cyan-300 mr-2">{l.leadCode}</span>
                    <span className="font-medium text-slate-200">{l.studentName}</span>
                  </div>
                  <span className="text-slate-400">{l.course.name}</span>
                </div>
              ))
            )}
          </div>
        </GlassMotionCard>

        <GlassMotionCard className="p-5" delay={0.4}>
          <h3 className="text-sm font-semibold text-white mb-3">Recent Registrations & Payments</h3>
          <div className="space-y-2.5">
            {recentActivities.recentRegistrations.length === 0 && recentActivities.recentPayments.length === 0 ? (
              <p className="text-xs text-slate-400">No recent registrations or payments.</p>
            ) : (
              <>
                {recentActivities.recentRegistrations.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                    <div>
                      <span className="font-mono font-semibold text-slate-300 mr-2">{r.registrationCode}</span>
                      <span className="text-slate-200">{r.fullName}</span>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
                {recentActivities.recentPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                    <div>
                      <span className="font-medium text-slate-200">{p.registration.fullName}</span>
                      <span className="text-slate-400 ml-2">₹{p.courseFee.toLocaleString('en-IN')}</span>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </>
            )}
          </div>
        </GlassMotionCard>
      </div>
    </div>
  );
}
