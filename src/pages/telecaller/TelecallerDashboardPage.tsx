import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Sparkles,
  PhoneCall,
  ThumbsUp,
  CalendarClock,
  Send,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Lead } from '../../types';
import { LoadingScreen, PageHeader, StatCard, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

interface TelecallerDashboardData {
  kpis: {
    totalLeads: number;
    newLeads: number;
    contactedLeads: number;
    interestedLeads: number;
    followUpsDueToday: number;
    registrationLinksSent: number;
    convertedStudents: number;
  };
  dueList: Lead[];
}

export function TelecallerDashboardPage() {
  const { showError } = useToast();
  const [data, setData] = useState<TelecallerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (silent = false) => {
      try {
        const res = await api.get('/dashboard/telecaller');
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telecaller Dashboard"
        subtitle="Manage assigned enquiries, daily follow-ups, and registration link dispatches."
        action={
          <Link
            to="/telecaller/leads"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg inline-flex items-center gap-2"
          >
            Open Lead Queue <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
        <StatCard label="Total Leads" value={data.kpis.totalLeads} icon={<Users className="w-4 h-4" />} />
        <StatCard label="New Leads" value={data.kpis.newLeads} icon={<Sparkles className="w-4 h-4" />} />
        <StatCard label="Contacted" value={data.kpis.contactedLeads} icon={<PhoneCall className="w-4 h-4" />} />
        <StatCard label="Interested" value={data.kpis.interestedLeads} icon={<ThumbsUp className="w-4 h-4" />} />
        <StatCard label="Due Today" value={data.kpis.followUpsDueToday} icon={<CalendarClock className="w-4 h-4" />} />
        <StatCard label="Links Sent" value={data.kpis.registrationLinksSent} icon={<Send className="w-4 h-4" />} />
        <StatCard label="Converted" value={data.kpis.convertedStudents} icon={<CheckCircle2 className="w-4 h-4" />} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Follow-ups Due Today & Overdue</h2>
          <Link to="/telecaller/leads" className="text-xs font-medium text-blue-600 hover:underline">
            View all leads
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-6 py-3">Lead ID</th>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Phone</th>
                <th className="px-6 py-3">Course</th>
                <th className="px-6 py-3">Follow-up Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.dueList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No follow-ups due today.
                  </td>
                </tr>
              ) : (
                data.dueList.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs text-blue-700 font-semibold">{lead.leadCode}</td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">{lead.studentName}</td>
                    <td className="px-6 py-3.5 text-slate-600">{lead.phone}</td>
                    <td className="px-6 py-3.5 text-slate-600">{lead.course?.name}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {lead.nextFollowUpDate ? new Date(lead.nextFollowUpDate).toLocaleDateString('en-IN') : '-'}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/telecaller/leads/${lead.id}`}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
