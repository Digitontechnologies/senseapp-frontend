import { useCallback, useEffect, useMemo, useState } from 'react';
import { Send, CheckCircle2, XCircle, UserPlus, Eye } from 'lucide-react';
import { api, getErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { FilterBar } from '../../components/ui/FilterBar';
import { RazorpayPayButton } from '../../components/ui/RazorpayPayButton';
import { useToast } from '../../context/ToastContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

interface PaymentItem {
  id: string;
  courseFee: number;
  paymentLink?: string | null;
  status: string;
  transactionRef?: string | null;
  screenshotPath?: string | null;
  paymentDate?: string | null;
  verificationDate?: string | null;
  registration: {
    id: string;
    registrationCode: string;
    fullName: string;
    email: string;
    status?: string;
    course: { name: string };
    student?: { id: string; studentCode: string } | null;
  };
  history: Array<{
    id: string;
    newStatus: string;
    note?: string | null;
    createdAt: string;
  }>;
}

export function AdminPaymentsPage() {
  const { showSuccess, showError } = useToast();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<PaymentItem | null>(null);
  const [verifyNote, setVerifyNote] = useState('');
  const [manualRef, setManualRef] = useState('');
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const courseOptions = useMemo(
    () => Array.from(new Set(payments.map((p) => p.registration.course.name))).sort(),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (courseFilter && p.registration.course.name !== courseFilter) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.registration.fullName} ${p.registration.email} ${p.transactionRef || ''} ${p.registration.course.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, search, courseFilter, statusFilter]);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api.get('/payments');
        setPayments(res.data.payments || []);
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

  const handleAutoSendLink = async (p: PaymentItem) => {
    setSendingId(p.id);
    try {
      const res = await api.post(`/payments/${p.id}/send-link`, {});
      const link: string | undefined = res.data?.proofUploadUrl;
      if (link && navigator.clipboard) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      showSuccess('Razorpay payment link automatically generated & emailed to student!');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setSendingId(null);
    }
  };

  const handleVerify = async (decision: 'PAID' | 'REJECTED') => {
    if (!verifyTarget) return;
    try {
      await api.patch(`/payments/${verifyTarget.id}/verify`, {
        decision,
        note: verifyNote,
        transactionRef: manualRef.trim() || undefined,
      });
      showSuccess(decision === 'PAID' ? 'Payment verified as Paid & confirmation email sent!' : 'Payment rejected');
      setVerifyTarget(null);
      setVerifyNote('');
      setManualRef('');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleConfirmStudent = async (registrationId: string) => {
    try {
      const res = await api.post('/students/confirm', { registrationId });
      showSuccess(`Student confirmed! Student ID: ${res.data.student.studentCode}`);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Management"
        subtitle="Share external payment links, review student payment proofs, verify payments manually, and confirm students."
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name, email, UTR / ref..."
        courseValue={courseFilter}
        onCourseChange={setCourseFilter}
        courses={courseOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: '', label: 'All Statuses' },
          { value: 'PAID', label: 'Paid' },
          { value: 'AWAITING_PAYMENT', label: 'Awaiting Payment' },
          { value: 'PAYMENT_LINK_SENT', label: 'Payment Link Sent' },
          { value: 'PROOF_SUBMITTED', label: 'Proof Submitted' },
          { value: 'VERIFICATION_PENDING', label: 'Verification Pending' },
          { value: 'NOT_REQUESTED', label: 'Not Requested' },
          { value: 'REJECTED', label: 'Rejected' },
        ]}
      />

      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Course Fee</th>
                <th className="px-4 py-3.5 whitespace-nowrap">UTR / Ref</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Payment Date</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    {payments.length === 0
                      ? 'No payment records yet. Approve a registration first.'
                      : 'No matching payment records found.'}
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const initials = (p.registration.fullName || 'ST')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={p.id} className="transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[13px] text-slate-900 truncate">{p.registration.fullName}</div>
                            <div className="text-xs text-slate-500 truncate">{p.registration.course.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">₹{p.courseFee.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500 whitespace-nowrap">{p.transactionRef || '-'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {p.paymentDate || p.verificationDate ? (
                          <div>
                            <div className="text-xs font-medium text-slate-200">
                              {new Date((p.paymentDate || p.verificationDate)!).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {new Date((p.paymentDate || p.verificationDate)!).toLocaleTimeString('en-IN', {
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
                        <StatusBadge status={p.registration.status === 'REJECTED' ? 'REJECTED' : p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                        {p.registration.status === 'REJECTED' || p.status === 'REJECTED' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-500/10 border border-rose-500/25 text-rose-300">
                            Registration Rejected
                          </span>
                        ) : (
                          <>
                            {p.status !== 'PAID' && (
                              <button
                                onClick={() => handleAutoSendLink(p)}
                                disabled={sendingId === p.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 disabled:opacity-60 transition-colors"
                              >
                                <Send className="w-3.5 h-3.5" /> {sendingId === p.id ? 'Sending...' : 'Send Link'}
                              </button>
                            )}
                            {p.status !== 'PAID' && (
                              <>
                                <RazorpayPayButton
                                  amountRupees={p.courseFee}
                                  studentName={p.registration.fullName}
                                  description={`${p.registration.course.name} (${p.registration.registrationCode})`}
                                  receipt={p.registration.registrationCode}
                                  paymentId={p.id}
                                  label="Pay Now"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 transition-colors"
                                  onSuccess={() => load()}
                                />
                                <button
                                  onClick={() => {
                                    setVerifyTarget(p);
                                    setManualRef(p.transactionRef || '');
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/30 text-xs font-semibold text-[#C6F432] transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" /> {p.status === 'NOT_REQUESTED' ? 'Mark Paid' : 'Verify Proof'}
                                </button>
                              </>
                            )}
                          </>
                        )}
                        {p.status === 'PAID' && !p.registration.student && (
                          <button
                            onClick={() => handleConfirmStudent(p.registration.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-semibold text-emerald-300 transition-colors"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> Confirm Student
                          </button>
                        )}
                        {p.registration.student && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md font-mono text-[11px] font-semibold bg-emerald-500/12 border border-emerald-500/28 text-emerald-400">
                            {p.registration.student.studentCode}
                          </span>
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

      {/* Verify / Manual Payment Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => {
          setVerifyTarget(null);
          setManualRef('');
          setVerifyNote('');
        }}
        title={verifyTarget?.status === 'NOT_REQUESTED' ? 'Manual Payment Verification' : 'Verify Payment Proof'}
        maxWidth="max-w-xl"
      >
        {verifyTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm bg-white/[0.04] p-3.5 rounded-xl border border-white/[0.08]">
              <div><span className="text-slate-500">Student:</span> <strong>{verifyTarget.registration.fullName}</strong></div>
              <div><span className="text-slate-500">Amount:</span> <strong>₹{verifyTarget.courseFee.toLocaleString('en-IN')}</strong></div>
              <div><span className="text-slate-500">UTR / Ref:</span> <strong className="font-mono">{verifyTarget.transactionRef || 'Not Submitted'}</strong></div>
              <div><span className="text-slate-500">Status:</span> <StatusBadge status={verifyTarget.status} /></div>
            </div>

            {verifyTarget.screenshotPath ? (
              <div className="border border-white/[0.1] rounded-xl overflow-hidden bg-black/30">
                <img src={resolveAssetUrl(verifyTarget.screenshotPath)} alt="Payment Proof" className="max-h-72 w-full object-contain" />
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                No screenshot uploaded yet — you can enter the manual UTR / Cash / UPI reference below and mark as paid.
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">UTR / Transaction Reference (Optional for Cash/Manual)</label>
              <input
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                placeholder="e.g., UPI Ref / Cash Receipt / Bank Txn ID"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Verification / Rejection Note</label>
              <input
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                placeholder="Optional verification remarks..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
              {verifyTarget.status !== 'NOT_REQUESTED' && (
                <button
                  onClick={() => handleVerify('REJECTED')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300 text-xs font-semibold hover:bg-rose-500/20 transition-colors"
                >
                  <XCircle className="w-4 h-4" /> Reject Proof
                </button>
              )}
              <button
                onClick={() => handleVerify('PAID')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" /> Mark as Verified (Paid)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
