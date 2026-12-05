import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Sparkles,
  FileCheck2,
  Clock,
  CreditCard,
  CheckCircle2,
  IndianRupee,
  Layers,
  UserCog,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, PageHeader, StatCard, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const CHART_COLORS = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ec4899'];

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
    certificatesIssued: number;
  };
  charts: {
    dailyLeadGrowth: Array<{ date: string; count: number }>;
    courseWiseEnquiries: Array<{ name: string; count: number }>;
    leadConversion: Array<{ status: string; count: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    paymentStatus: Array<{ status: string; count: number }>;
    trainerWiseStudents: Array<{ name: string; count: number }>;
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
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (silent = false) => {
      try {
        const res = await api.get('/dashboard/admin');
        setData(res.data);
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

  if (loading) return <LoadingScreen />;
  if (!data) return null;

  const { kpis, charts, recentActivities } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Real-time overview of Senseapp Technology internship operations."
      />

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Total Leads" value={kpis.totalLeads} icon={<Users className="w-4 h-4" />} />
        <StatCard label="New Leads Today" value={kpis.newLeadsToday} icon={<Sparkles className="w-4 h-4" />} />
        <StatCard label="Registrations" value={kpis.totalRegistrations} icon={<FileCheck2 className="w-4 h-4" />} />
        <StatCard label="Pending Approvals" value={kpis.pendingApprovals} icon={<Clock className="w-4 h-4" />} />
        <StatCard label="Payment Pending" value={kpis.paymentPending} icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="Paid Students" value={kpis.totalPaidStudents} icon={<CheckCircle2 className="w-4 h-4" />} />
        <StatCard
          label="Total Revenue"
          value={`₹${kpis.totalRevenue.toLocaleString('en-IN')}`}
          icon={<IndianRupee className="w-4 h-4" />}
        />
        <StatCard label="Active Batches" value={kpis.activeBatches} icon={<Layers className="w-4 h-4" />} />
        <StatCard label="Total Trainers" value={kpis.totalTrainers} icon={<UserCog className="w-4 h-4" />} />
        <StatCard label="Certificates Issued" value={kpis.certificatesIssued} icon={<Award className="w-4 h-4" />} />
      </div>

      {/* 6 Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Daily Lead Growth (Last 14 Days)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailyLeadGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#2563eb" fill="#dbeafe" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Course-wise Enquiries</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.courseWiseEnquiries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Monthly Revenue (INR)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Trainer-wise Students</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.trainerWiseStudents}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Lead Conversion Pipeline</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.leadConversion} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label>
                  {charts.leadConversion.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Payment Status Breakdown</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.paymentStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label>
                  {charts.paymentStatus.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Leads</h3>
          <div className="space-y-2.5">
            {recentActivities.recentLeads.length === 0 ? (
              <p className="text-xs text-slate-400">No leads recorded yet.</p>
            ) : (
              recentActivities.recentLeads.map((l) => (
                <div key={l.id} className="flex items-center justify-between text-xs border-b border-slate-50 pb-2">
                  <div>
                    <span className="font-mono font-semibold text-blue-700 mr-2">{l.leadCode}</span>
                    <span className="font-medium text-slate-800">{l.studentName}</span>
                  </div>
                  <span className="text-slate-500">{l.course.name}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Registrations & Payments</h3>
          <div className="space-y-2.5">
            {recentActivities.recentRegistrations.length === 0 && recentActivities.recentPayments.length === 0 ? (
              <p className="text-xs text-slate-400">No recent registrations or payments.</p>
            ) : (
              <>
                {recentActivities.recentRegistrations.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs border-b border-slate-50 pb-2">
                    <div>
                      <span className="font-mono font-semibold text-slate-700 mr-2">{r.registrationCode}</span>
                      <span>{r.fullName}</span>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
                {recentActivities.recentPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs border-b border-slate-50 pb-2">
                    <div>
                      <span className="font-medium text-slate-800">{p.registration.fullName}</span>
                      <span className="text-slate-400 ml-2">₹{p.courseFee.toLocaleString('en-IN')}</span>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
