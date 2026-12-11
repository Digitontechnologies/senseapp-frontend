import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Send, MessageSquarePlus, RefreshCw, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course, Lead, LeadStatus } from '../../types';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'New',
  ASSIGNED: 'Assigned',
  CONTACTED: 'Contacted',
  INTERESTED: 'Interested',
  NOT_INTERESTED: 'Not Interested',
  NO_RESPONSE: 'No Response',
  FOLLOW_UP_REQUIRED: 'Follow Up',
  REGISTRATION_LINK_SENT: 'Reg Link Sent',
  REGISTRATION_COMPLETED: 'Reg Completed',
  CONVERTED: 'Converted',
  LOST: 'Lost',
};

const LEAD_STATUSES: LeadStatus[] = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];

const CALL_OUTCOME_STATUSES: LeadStatus[] = [
  'CONTACTED',
  'INTERESTED',
  'FOLLOW_UP_REQUIRED',
  'NO_RESPONSE',
  'NOT_INTERESTED',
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
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleDeleteLead = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/leads/${deleteTarget.id}`);
      showSuccess(`Lead "${deleteTarget.studentName}" deleted`);
      setDeleteTarget(null);
      loadLeads(true);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setDeleting(false);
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
      <div className="dark-glass-card rounded-2xl p-4 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, ID..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <CustomSelect
          value={courseId}
          onChange={setCourseId}
          options={[
            { value: '', label: 'All Courses' },
            ...courses.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <CustomSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: 'All Statuses' },
            ...LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS_LABELS[s] })),
          ]}
        />
      </div>

      {loading ? (
        <LoadingScreen />
      ) : (
        <div className="dark-glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Course</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Enquired On</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Source</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Next Follow-up</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                      No leads found matching your filters.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => {
                    const initials = (lead.studentName || 'ST')
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr key={lead.id} className="transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[11px] flex items-center justify-center shrink-0">
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <Link
                                to={`${basePath}/leads/${lead.id}`}
                                className="font-semibold text-[13px] text-slate-900 hover:text-[#C6F432] transition-colors truncate block"
                              >
                                {lead.studentName}
                              </Link>
                              <div className="text-xs text-slate-500 truncate">
                                {lead.phone} • {lead.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[13px] font-medium text-slate-700">{lead.course?.name}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {lead.createdAt ? (
                            <div>
                              <div className="text-xs font-medium text-slate-200">
                                {new Date(lead.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {new Date(lead.createdAt).toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-white/[0.05] border border-white/[0.08] text-slate-300">
                            {lead.source}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={lead.status} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                          {lead.nextFollowUpDate ? new Date(lead.nextFollowUpDate).toLocaleDateString('en-IN') : '-'}
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openNoteModal(lead)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" /> Call Note
                          </button>
                          {!lead.registration && (
                            <button
                              onClick={() => handleSendRegLink(lead)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/30 text-xs font-semibold text-[#C6F432] transition-colors"
                            >
                              <Send className="w-3.5 h-3.5" /> Reg Link
                            </button>
                          )}
                          {basePath === '/admin' && (
                            <button
                              onClick={() => setDeleteTarget(lead)}
                              title="Delete Lead"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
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
            <CustomSelect
              value={nextStatus}
              onChange={(val) => setNextStatus(val as LeadStatus)}
              options={(CALL_OUTCOME_STATUSES.includes(nextStatus)
                ? CALL_OUTCOME_STATUSES
                : [nextStatus, ...CALL_OUTCOME_STATUSES]
              ).map((s) => ({ value: s, label: LEAD_STATUS_LABELS[s] }))}
            />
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
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Lead">
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Are you sure you want to delete lead{' '}
            <strong className="text-white">{deleteTarget?.studentName}</strong> ({deleteTarget?.leadCode})?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-white/[0.12] text-xs font-semibold text-slate-300 hover:bg-white/[0.06] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteLead}
              className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold disabled:opacity-60 transition-colors"
            >
              {deleting ? 'Deleting...' : 'Delete Lead'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
