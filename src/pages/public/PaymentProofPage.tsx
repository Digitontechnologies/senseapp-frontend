import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Upload, ExternalLink } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface PaymentInfo {
  id: string;
  status: string;
  courseFee: number;
  paymentLink?: string | null;
  transactionRef?: string | null;
  registrationCode: string;
  studentName: string;
  courseName: string;
}

export function PaymentProofPage() {
  const { token } = useParams();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api
      .get(`/public/payment-proof/${token}`)
      .then((res) => setPayment(res.data.payment))
      .catch((err) => setErrorMsg(getErrorMessage(err, 'Invalid or expired payment proof link')))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!screenshot) {
      showError('Please upload your payment screenshot');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('transactionRef', transactionRef);
      formData.append('paymentDate', paymentDate);
      formData.append('screenshot', screenshot);
      await api.post(`/public/payment-proof/${token}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSubmitted(true);
      showSuccess('Payment proof uploaded! Admin will verify it shortly.');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to upload payment proof'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading payment details..." />;

  if (errorMsg || !payment) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Link Unavailable</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  if (submitted || payment.status === 'PAID') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">
            {payment.status === 'PAID' ? 'Payment Verified!' : 'Payment Proof Submitted'}
          </h2>
          <p className="text-sm text-slate-600">
            {payment.status === 'PAID'
              ? 'Your internship fee payment has been verified by Admin.'
              : 'Thank you! Our Admin team is reviewing your screenshot and transaction reference. You will receive a confirmation email once verified.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <img src="/senseapp-logo.png" alt="Senseapp Technology Pvt. Ltd." className="h-6 w-auto object-contain mb-2" />
          <h1 className="text-xl font-bold text-slate-900">Upload Payment Proof</h1>
          <p className="text-sm text-slate-500 mt-1">
            {payment.studentName} • {payment.registrationCode}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Course</span>
            <span className="font-semibold text-slate-900">{payment.courseName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Fee Amount</span>
            <span className="font-bold text-slate-900">₹{payment.courseFee.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Status</span>
            <StatusBadge status={payment.status} />
          </div>
          {payment.paymentLink && (
            <div className="pt-2">
              <a
                href={payment.paymentLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
              >
                Open Official Payment Link <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">UTR / Transaction Reference Number *</label>
            <input
              required
              minLength={4}
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g., UTR1234567890"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Date *</label>
            <input
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Screenshot (JPG / PNG / WEBP) *</label>
            <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-slate-300 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
              <Upload className="w-4 h-4 text-blue-600" />
              <span>{screenshot ? screenshot.name : 'Upload payment screenshot'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
          >
            {submitting ? 'Uploading Proof...' : 'Submit Payment Proof'}
          </button>
        </form>
      </div>
    </div>
  );
}
