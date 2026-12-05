import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Mail, CheckCircle2, XCircle, Eye } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

interface RegistrationItem {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  collegeName: string;
  degree: string;
  department: string;
  yearOfStudy: string;
  fullAddress: string;
  feeSnapshot: number;
  profilePhotoPath?: string | null;
  status: string;
  submittedAt: string;
  course: { name: string; durationDays: number };
  offerLetter?: {
    id: string;
    offerCode: string;
    emailStatus: string;
    emailError?: string | null;
  } | null;
}

export function AdminRegistrationsPage() {
  const { showSuccess, showError } = useToast();
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<RegistrationItem | null>(null);
  const [startDate, setStartDate] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api.get('/registrations');
        setRegistrations(res.data.registrations || []);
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

  const handleReview = async (decision: 'APPROVED' | 'REJECTED' | 'MORE_INFO_REQUIRED') => {
    if (!selected) return;
    setProcessing(true);
    try {
      await api.patch(`/registrations/${selected.id}/review`, {
        status: decision,
        reviewNotes,
        startDate: startDate || undefined,
      });
      showSuccess(
        decision === 'APPROVED'
          ? 'Registration approved! Offer Letter PDF generated and emailed to student.'
          : `Registration marked as ${decision.replace(/_/g, ' ')}`
      );
      setSelected(null);
      setReviewNotes('');
      setStartDate('');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const handleOfferAction = async (offerId: string, action: 'regenerate' | 'resend') => {
    try {
      await api.post(`/offer-letters/${offerId}/${action}`);
      showSuccess(action === 'regenerate' ? 'Offer Letter regenerated' : 'Offer Letter emailed to student');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const downloadOfferLetter = async (offerId: string, offerCode: string) => {
    try {
      const token = localStorage.getItem('senseapp_token');
      const res = await fetch(`${API_BASE_URL}/offer-letters/${offerId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${offerCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registrations & Offer Letters"
        subtitle="Review student registrations, approve enrollments, and manage automated PDF Offer Letters."
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Reg ID</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course & Fee</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Offer Letter</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No registrations submitted yet.
                  </td>
                </tr>
              ) : (
                registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{reg.registrationCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{reg.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {reg.email} • {reg.phone}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{reg.course.name}</div>
                      <div className="text-xs text-slate-500">Fee Snapshot: ₹{reg.feeSnapshot.toLocaleString('en-IN')}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={reg.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      {reg.offerLetter ? (
                        <div className="space-y-1">
                          <div className="font-mono text-xs font-semibold text-slate-700">{reg.offerLetter.offerCode}</div>
                          <StatusBadge status={reg.offerLetter.emailStatus} />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Not Issued</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => setSelected(reg)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" /> Review
                      </button>
                      {reg.offerLetter && (
                        <>
                          <button
                            onClick={() => downloadOfferLetter(reg.offerLetter!.id, reg.offerLetter!.offerCode)}
                            title="Download Offer Letter PDF"
                            className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOfferAction(reg.offerLetter!.id, 'regenerate')}
                            title="Regenerate PDF"
                            className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOfferAction(reg.offerLetter!.id, 'resend')}
                            title="Resend Email"
                            className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Review Registration: ${selected?.registrationCode}`} maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              {selected.profilePhotoPath && (
                <img
                  src={resolveAssetUrl(selected.profilePhotoPath)}
                  alt={selected.fullName}
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                />
              )}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm flex-1">
                <div><span className="text-slate-500">Name:</span> <strong>{selected.fullName}</strong></div>
                <div><span className="text-slate-500">Email:</span> {selected.email}</div>
                <div><span className="text-slate-500">Phone:</span> {selected.phone}</div>
                <div><span className="text-slate-500">College:</span> {selected.collegeName}</div>
                <div><span className="text-slate-500">Education:</span> {selected.degree} - {selected.department} ({selected.yearOfStudy})</div>
                <div><span className="text-slate-500">Course Fee:</span> ₹{selected.feeSnapshot.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div className="text-sm bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500">Address:</span> {selected.fullAddress}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Internship Start Date (Optional for Offer Letter)</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Review Notes</label>
                <input
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Optional remarks..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                disabled={processing}
                onClick={() => handleReview('MORE_INFO_REQUIRED')}
                className="px-3.5 py-2 rounded-lg border border-amber-300 text-amber-700 text-xs font-semibold hover:bg-amber-50"
              >
                Request More Info
              </button>
              <button
                disabled={processing}
                onClick={() => handleReview('REJECTED')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
              <button
                disabled={processing}
                onClick={() => handleReview('APPROVED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve & Send Offer Letter
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
