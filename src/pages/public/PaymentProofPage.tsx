import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, StatusBadge } from '../../components/ui/Common';
import { RazorpayPayButton } from '../../components/ui/RazorpayPayButton';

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
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [paidSuccess, setPaidSuccess] = useState(false);
  const [payLater, setPayLater] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    api
      .get(`/public/payment-proof/${token}`)
      .then((res) => setPayment(res.data.payment))
      .catch((err) => setErrorMsg(getErrorMessage(err, 'Invalid or expired payment link')))
      .finally(() => setLoading(false));
  }, [token]);

  const isVerified = paidSuccess || payment?.status === 'PAID';

  const closeCurrentPage = () => {
    window.close();
    setTimeout(() => {
      navigate('/', { replace: true });
    }, 150);
  };

  useEffect(() => {
    if (!isVerified) return;

    setSecondsLeft(30);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          closeCurrentPage();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVerified]);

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

  if (isVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xs p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Payment Verified!</h2>
          <p className="text-sm text-slate-600">
            Your internship fee payment of <strong>₹{payment.courseFee.toLocaleString('en-IN')}</strong> has been verified.
          </p>

          <div className="pt-2 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Closing this page in {secondsLeft}s...</span>
            </div>

            <div>
              <button
                type="button"
                onClick={closeCurrentPage}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline"
              >
                Close Now
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (payLater) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xs p-8 text-center space-y-4">
          <Clock className="w-12 h-12 text-amber-500 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Pay Later Selected</h2>
          <p className="text-sm text-slate-600">
            Your registration (<strong>{payment.registrationCode}</strong>) for <strong>{payment.courseName}</strong> is saved.
            You can complete your payment of <strong>₹{payment.courseFee.toLocaleString('en-IN')}</strong> anytime using the link in your email.
          </p>
          <button
            type="button"
            onClick={() => setPayLater(false)}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#C6F432] text-sm font-bold transition-colors"
          >
            Pay Online Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-10 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <img src="/senseapp-logo.png" alt="Senseapp Technology Pvt. Ltd." className="h-6 w-auto object-contain mb-2" />
          <h1 className="text-xl font-bold text-slate-900">Complete Fee Payment</h1>
          <p className="text-sm text-slate-500 mt-1">
            {payment.studentName} • {payment.registrationCode}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Course</span>
            <span className="font-semibold text-slate-900 text-right">{payment.courseName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Fee Amount</span>
            <span className="font-bold text-slate-900">₹{payment.courseFee.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Status</span>
            <StatusBadge status={payment.status} />
          </div>
        </div>

        <div className="space-y-2.5">
          <RazorpayPayButton
            amountRupees={payment.courseFee}
            studentName={payment.studentName}
            description={`${payment.courseName} (${payment.registrationCode})`}
            receipt={payment.registrationCode}
            paymentToken={token}
            label={`Pay ₹${payment.courseFee.toLocaleString('en-IN')} Online with Razorpay`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#C6F432] text-sm font-bold transition-colors"
            onSuccess={() => {
              setPayment((prev) => (prev ? { ...prev, status: 'PAID' } : prev));
              setPaidSuccess(true);
            }}
          />
          <button
            type="button"
            onClick={() => setPayLater(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            Pay Later
          </button>
        </div>
      </div>
    </div>
  );
}
