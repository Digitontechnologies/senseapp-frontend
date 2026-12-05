import { useCallback, useEffect, useState } from 'react';
import { Send, CheckCircle2, XCircle, UserPlus, Eye } from 'lucide-react';
import { api, getErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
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
  const [linkTarget, setLinkTarget] = useState<PaymentItem | null>(null);
  const [paymentLink, setPaymentLink] = useState('');
  const [verifyTarget, setVerifyTarget] = useState<PaymentItem | null>(null);
  const [verifyNote, setVerifyNote] = useState('');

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

  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTarget) return;
    try {
      await api.post(`/payments/${linkTarget.id}/send-link`, { paymentLink });
      showSuccess('Payment link & proof upload link emailed to student');
      setLinkTarget(null);
      setPaymentLink('');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleVerify = async (decision: 'PAID' | 'REJECTED') => {
    if (!verifyTarget) return;
    try {
      await api.patch(`/payments/${verifyTarget.id}/verify`, { decision, note: verifyNote });
      showSuccess(decision === 'PAID' ? 'Payment verified as Paid & confirmation email sent!' : 'Payment rejected');
      setVerifyTarget(null);
      setVerifyNote('');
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

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Reg ID</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course Fee</th>
                <th className="px-5 py-3">UTR / Ref</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No payment records yet. Approve a registration first.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">
                      {p.registration.registrationCode}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{p.registration.fullName}</div>
                      <div className="text-xs text-slate-500">{p.registration.course.name}</div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">₹{p.courseFee.toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{p.transactionRef || '-'}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {p.status !== 'PAID' && (
                        <button
                          onClick={() => {
                            setLinkTarget(p);
                            setPaymentLink(p.paymentLink || '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                        >
                          <Send className="w-3.5 h-3.5" /> Send Link
                        </button>
                      )}
                      {p.status !== 'NOT_REQUESTED' && (
                        <button
                          onClick={() => setVerifyTarget(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                        >
                          <Eye className="w-3.5 h-3.5" /> Verify Proof
                        </button>
                      )}
                      {p.status === 'PAID' && !p.registration.student && (
                        <button
                          onClick={() => handleConfirmStudent(p.registration.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Confirm Student
                        </button>
                      )}
                      {p.registration.student && (
                        <span className="font-mono text-xs font-semibold text-emerald-700">
                          {p.registration.student.studentCode}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Send Payment Link Modal */}
      <Modal open={Boolean(linkTarget)} onClose={() => setLinkTarget(null)} title="Share External Payment Link">
        <form onSubmit={handleSendLink} className="space-y-4">
          <p className="text-sm text-slate-600">
            Student: <strong>{linkTarget?.registration.fullName}</strong> (₹
            {linkTarget?.courseFee.toLocaleString('en-IN')})
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">External Payment URL *</label>
            <input
              type="url"
              required
              value={paymentLink}
              onChange={(e) => setPaymentLink(e.target.value)}
              placeholder="https://rzp.io/l/senseapp-internship"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLinkTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              Send Payment & Proof Link
            </button>
          </div>
        </form>
      </Modal>

      {/* Verify Proof Modal */}
      <Modal open={Boolean(verifyTarget)} onClose={() => setVerifyTarget(null)} title="Verify Payment Proof" maxWidth="max-w-xl">
        {verifyTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div><span className="text-slate-500">Student:</span> <strong>{verifyTarget.registration.fullName}</strong></div>
              <div><span className="text-slate-500">Amount:</span> <strong>₹{verifyTarget.courseFee.toLocaleString('en-IN')}</strong></div>
              <div><span className="text-slate-500">UTR / Ref:</span> <strong className="font-mono">{verifyTarget.transactionRef || 'Not Submitted'}</strong></div>
              <div><span className="text-slate-500">Status:</span> <StatusBadge status={verifyTarget.status} /></div>
            </div>

            {verifyTarget.screenshotPath ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100">
                <img src={resolveAssetUrl(verifyTarget.screenshotPath)} alt="Payment Proof" className="max-h-72 w-full object-contain" />
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No screenshot uploaded by student yet.</p>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Verification / Rejection Note</label>
              <input
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                placeholder="Optional verification remarks..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => handleVerify('REJECTED')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
              >
                <XCircle className="w-4 h-4" /> Reject Proof
              </button>
              <button
                onClick={() => handleVerify('PAID')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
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
