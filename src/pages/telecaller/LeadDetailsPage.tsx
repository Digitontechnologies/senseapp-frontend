import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Clock } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Lead, LeadStatus } from '../../types';
import { LoadingScreen, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { useToast } from '../../context/ToastContext';

export function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<LeadStatus>('CONTACTED');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/leads/${id}`);
      setLead(res.data.lead);
      setStatus(res.data.lead.status);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch(`/leads/${id}/activity`, {
        status,
        note,
        nextFollowUpDate: nextFollowUpDate || null,
      });
      setNote('');
      showSuccess('Activity recorded');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleSendRegLink = async () => {
    try {
      await api.post(`/leads/${id}/send-registration-link`);
      showSuccess('Registration link sent to student email');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;
  if (!lead) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Leads
        </button>
        {!lead.registration && (
          <button
            onClick={handleSendRegLink}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Send className="w-4 h-4" /> Send Registration Link
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-blue-700">{lead.leadCode}</span>
            <StatusBadge status={lead.status} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{lead.studentName}</h2>
            <p className="text-sm text-slate-500">{lead.course?.name}</p>
          </div>
          <div className="space-y-2 text-sm border-t border-slate-100 pt-4">
            <div><span className="text-slate-500">Phone:</span> {lead.phone}</div>
            <div><span className="text-slate-500">Email:</span> {lead.email}</div>
            <div><span className="text-slate-500">College:</span> {lead.collegeName}</div>
            <div><span className="text-slate-500">Education:</span> {lead.degree} - {lead.department} ({lead.yearOfStudy})</div>
            <div><span className="text-slate-500">Source:</span> {lead.source}</div>
            <div><span className="text-slate-500">Assigned To:</span> {lead.assignedTo?.name || 'Unassigned'}</div>
            <div><span className="text-slate-500">Created:</span> {new Date(lead.createdAt).toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleAddActivity} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Log Call / Follow-up Activity</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Lead Status</label>
                <CustomSelect
                  value={status}
                  onChange={(val) => setStatus(val as LeadStatus)}
                  options={[
                    { value: 'NEW', label: 'New' },
                    { value: 'ASSIGNED', label: 'Assigned' },
                    { value: 'CONTACTED', label: 'Contacted' },
                    { value: 'INTERESTED', label: 'Interested' },
                    { value: 'NOT_INTERESTED', label: 'Not Interested' },
                    { value: 'NO_RESPONSE', label: 'No Response' },
                    { value: 'FOLLOW_UP_REQUIRED', label: 'Follow Up' },
                    { value: 'REGISTRATION_LINK_SENT', label: 'Reg Link Sent' },
                    { value: 'CONVERTED', label: 'Converted' },
                    { value: 'LOST', label: 'Lost' },
                  ]}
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
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes *</label>
              <textarea
                required
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter call notes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 rounded-lg">
              Save Activity
            </button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">Activity History</h3>
            <div className="space-y-4">
              {lead.activities?.map((act) => (
                <div key={act.id} className="border-l-2 border-blue-200 pl-4 py-1">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{act.actionType.replace(/_/g, ' ')}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {new Date(act.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {act.note && <p className="text-sm text-slate-700 mt-1">{act.note}</p>}
                  <div className="text-xs text-slate-400 mt-1">By: {act.user?.name || 'System'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
