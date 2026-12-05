import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Send, MessageSquarePlus, RefreshCw } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course, Lead, LeadStatus } from '../../types';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const LEAD_STATUSES: LeadStatus[] = [
  'NEW',
  'ASSIGNED',
  'CONTACTED',
  'INTERESTED',
  'NOT_INTERESTED',
  'NO_RESPONSE',
  'FOLLOW_UP_REQUIRED',
  'REGISTRATION_LINK_SENT',
  'REGISTRATION_COMPLETED',
  'CONVERTED',
  'LOST',
];

export function LeadsListPage({ basePath }: { basePath: '/admin' | '/telecaller' }) {
  const { showSuccess, showError } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [note, setNote] = useState('');
  const [nextStatus, setNextStatus] = useState<LeadStatus>('CONTACTED');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [saving, setSaving] = useState(false);

  const loadLeads = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [leadsRes, coursesRes] = await Promise.all([
          api.get('/leads', { params: { search, courseId, status } }),
          api.get('/courses'),
        ]);
        setLeads(leadsRes.data.leads || []);
        setCourses(coursesRes.data.courses || []);
      } catch (err) {
        if (!silent) showError(getErrorMessage(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [search, courseId, status, showError]
  );

  useEffect(() => {
    loadLeads(false);
  }, [loadLeads]);

  const silentRefresh = useCallback(() => loadLeads(true), [loadLeads]);
  useAutoRefresh(silentRefresh, 10000);

  const openNoteModal = (lead: Lead) => {
    setActiveLead(lead);
    setNextStatus(lead.status);
    setNote('');
    setNextFollowUpDate(lead.nextFollowUpDate ? lead.nextFollowUpDate.slice(0, 10) : '');
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;
    setSaving(true);
    try {
      await api.patch(`/leads/${activeLead.id}/activity`, {
        status: nextStatus,
        note,
        nextFollowUpDate: nextFollowUpDate || null,
      });
      showSuccess('Call activity & follow-up updated');
      setActiveLead(null);
      loadLeads();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSendRegLink = async (lead: Lead) => {
    try {
      const res = await api.post(`/leads/${lead.id}/send-registration-link`);
      showSuccess(`Registration link emailed to ${lead.email}`);
      if (res.data.registrationUrl) {
        navigator.clipboard?.writeText(res.data.registrationUrl).catch(() => {});
      }
      loadLeads();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Management"
        subtitle="Track Instagram enquiries, call notes, follow-up schedules, and registration links."
        action={
          <button
            onClick={() => loadLeads(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        }
      />

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, ID..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingScreen />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Lead ID</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Next Follow-up</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                      No leads found matching your filters.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">
                        <Link to={`${basePath}/leads/${lead.id}`} className="hover:underline">
                          {lead.leadCode}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{lead.studentName}</div>
                        <div className="text-xs text-slate-500">
                          {lead.phone} • {lead.email}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{lead.course?.name}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{lead.source}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {lead.nextFollowUpDate ? new Date(lead.nextFollowUpDate).toLocaleDateString('en-IN') : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => openNoteModal(lead)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" /> Call Note
                        </button>
                        {!lead.registration && (
                          <button
                            onClick={() => handleSendRegLink(lead)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                          >
                            <Send className="w-3.5 h-3.5" /> Reg Link
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(activeLead)} onClose={() => setActiveLead(null)} title={`Update Lead: ${activeLead?.studentName}`}>
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Call Status</label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as LeadStatus)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Next Follow-up Date</label>
            <input
              type="date"
              value={nextFollowUpDate}
              onChange={(e) => setNextFollowUpDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Follow-up Notes *</label>
            <textarea
              required
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Summary of call discussion..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveLead(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
