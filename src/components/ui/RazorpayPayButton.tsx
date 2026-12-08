import { useState } from 'react';
import { CreditCard, Loader2 } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', handler: (res: RazorpayFailedResponse) => void) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayPayButtonProps {
  amountRupees: number;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  description?: string;
  receipt?: string;
  paymentToken?: string;
  paymentId?: string;
  label?: string;
  className?: string;
  onSuccess?: () => void;
}

export function RazorpayPayButton({
  amountRupees,
  studentName,
  studentEmail,
  studentPhone,
  description = 'Senseapp Internship Fee',
  receipt,
  paymentToken,
  paymentId,
  label = 'Pay with Razorpay',
  className = '',
  onSuccess,
}: RazorpayPayButtonProps) {
  const { showSuccess, showError } = useToast();
  const [busy, setBusy] = useState(false);

  const handlePay = async () => {
    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
    if (!razorpayKey) {
      showError('Razorpay key is not configured (VITE_RAZORPAY_KEY_ID missing)');
      return;
    }

    if (!window.Razorpay) {
      showError('Razorpay Checkout SDK failed to load. Please refresh and try again.');
      return;
    }

    const amountPaise = Math.round(amountRupees * 100);
    if (amountPaise < 100) {
      showError('Minimum payable amount is ₹1 (100 paise)');
      return;
    }

    setBusy(true);
    try {
      const orderRes = await api.post('/create-order', {
        amount: amountPaise,
        currency: 'INR',
        receipt: receipt || `rcpt_${Date.now()}`,
        paymentToken,
        paymentId,
      });

      const { order_id, amount, currency } = orderRes.data;

      const rzp = new window.Razorpay({
        key: razorpayKey,
        amount,
        currency,
        name: 'Senseapp Technology Pvt. Ltd.',
        description,
        order_id,
        prefill: {
          name: studentName,
          email: studentEmail,
          contact: studentPhone,
        },
        theme: {
          color: '#C6F432',
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            showError('Payment cancelled by user');
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            await api.post('/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentToken,
              paymentId,
            });
            showSuccess('Payment verified successfully!');
            onSuccess?.();
          } catch (verifyErr) {
            showError(getErrorMessage(verifyErr, 'Payment signature verification failed'));
          } finally {
            setBusy(false);
          }
        },
      });

      rzp.on('payment.failed', (failedRes: RazorpayFailedResponse) => {
        setBusy(false);
        showError(failedRes?.error?.description || 'Payment failed. Please try again.');
      });

      rzp.open();
    } catch (err) {
      setBusy(false);
      showError(getErrorMessage(err, 'Failed to initiate Razorpay checkout'));
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handlePay}
      className={
        className ||
        'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold shadow-[0_6px_20px_rgba(198,244,50,0.25)] disabled:opacity-60 transition-colors'
      }
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
      <span>{busy ? 'Opening Checkout...' : label}</span>
    </button>
  );
}
