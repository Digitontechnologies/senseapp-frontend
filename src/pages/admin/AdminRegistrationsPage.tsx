import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Mail, CheckCircle2, XCircle, Eye, Trash2 } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { FilterBar } from '../../components/ui/FilterBar';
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
  payment?: {
    id: string;
    status: string;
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
  const [deleteTarget, setDeleteTarget] = useState<RegistrationItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const courseOptions = useMemo(
    () => Array.from(new Set(registrations.map((r) => r.course.name))).sort(),
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (courseFilter && r.course.name !== courseFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.fullName} ${r.email} ${r.phone} ${r.collegeName} ${r.registrationCode} ${r.course.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, search, courseFilter, statusFilter]);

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

  const handleDeleteRegistration = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/registrations/${deleteTarget.id}`);
      showSuccess(`Registration for "${deleteTarget.fullName}" deleted`);
      setDeleteTarget(null);
      load(true);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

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

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name, email, phone, college..."
        courseValue={courseFilter}
        onCourseChange={setCourseFilter}
        courses={courseOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: '', label: 'All Statuses' },
          { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'MORE_INFO_REQUIRED', label: 'More Info Required' },
        ]}
      />

      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Course &amp; Fee</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Payment Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Offer Letter</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    {registrations.length === 0 ? 'No registrations submitted yet.' : 'No matching registrations found.'}
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg) => {
                  const initials = (reg.fullName || 'ST')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={reg.id} className="transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[13px] text-slate-900 truncate">{reg.fullName}</div>
                            <div className="text-xs text-slate-500 truncate">
                              {reg.email} • {reg.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[13px] font-medium text-slate-800">{reg.course.name}</div>
                        <div className="text-xs text-slate-500">Fee Snapshot: ₹{reg.feeSnapshot.toLocaleString('en-IN')}</div>
                        {reg.submittedAt && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Submitted:{' '}
                            {new Date(reg.submittedAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={reg.payment?.status || 'NOT_REQUESTED'} />
                      </td>
                      <td className="px-4 py-3.5">
                        {reg.offerLetter ? (
                          <StatusBadge status={reg.offerLetter.emailStatus} />
                        ) : (
                          <span className="text-xs text-slate-400">Not Issued</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => setSelected(reg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Review
                        </button>
                        {reg.offerLetter && (
                          <>
                            <button
                              onClick={() => downloadOfferLetter(reg.offerLetter!.id, reg.offerLetter!.offerCode)}
                              title="Download Offer Letter PDF"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-slate-300 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOfferAction(reg.offerLetter!.id, 'regenerate')}
                              title="Regenerate PDF"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-slate-300 transition-colors"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOfferAction(reg.offerLetter!.id, 'resend')}
                              title="Resend Email"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#C6F432]/12 hover:bg-[#C6F432]/22 border border-[#C6F432]/30 text-[#C6F432] transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setDeleteTarget(reg)}
                          title="Delete Registration"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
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
                <div className="col-span-2 flex items-center gap-2 pt-1">
                  <span className="text-slate-500">Payment Status:</span>
                  <StatusBadge status={selected.payment?.status || 'NOT_REQUESTED'} />
                </div>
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

            {selected.payment?.status !== 'PAID' && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-300">
                Payment status must be <strong>Paid</strong> before you can approve and send the Offer Letter.
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-white/[0.08]">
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
                disabled={processing || selected.payment?.status !== 'PAID'}
                onClick={() => handleReview('APPROVED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve &amp; Send Offer Letter
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Registration">
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Are you sure you want to delete the registration for{' '}
            <strong className="text-white">{deleteTarget?.fullName}</strong> ({deleteTarget?.registrationCode})? This will
            also remove its linked payment, offer letter, and student record if any.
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
              onClick={handleDeleteRegistration}
              className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold disabled:opacity-60 transition-colors"
            >
              {deleting ? 'Deleting...' : 'Delete Registration'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
