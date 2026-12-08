import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, AlertTriangle, Upload } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

const regSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  dob: z.string().min(4, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  phone: z.string().min(10, 'Valid mobile number is required'),
  email: z.string().email('Valid email is required'),
  parentName: z.string().min(2, 'Parent / Guardian name is required'),
  parentPhone: z.string().min(10, 'Parent contact number is required'),
  collegeName: z.string().min(2, 'College name is required'),
  degree: z.string().min(1, 'Degree is required'),
  department: z.string().min(1, 'Department is required'),
  yearOfStudy: z.string().min(1, 'Year of study is required'),
  fullAddress: z.string().min(5, 'Full address is required'),
  courseId: z.string().min(1, 'Please select a course'),
});

type RegValues = z.infer<typeof regSchema>;

export function StudentRegistrationPage() {
  const { token } = useParams();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState<{
    registrationCode: string;
    fullName: string;
    courseName: string;
    paymentLink?: string;
  } | null>(null);
  const [deferredPayment, setDeferredPayment] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegValues>({
    resolver: zodResolver(regSchema),
  });

  useEffect(() => {
    api
      .get(`/public/registration/${token}`)
      .then((res) => {
        setCourses(res.data.courses || []);
        reset({
          ...res.data.prefill,
          gender: 'Male',
        });
      })
      .catch((err) => setErrorMsg(getErrorMessage(err, 'Invalid or expired registration link')))
      .finally(() => setLoading(false));
  }, [token, reset]);

  const onSubmit = async (values: RegValues) => {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([k, v]) => formData.append(k, v));
      if (photo) formData.append('profilePhoto', photo);

      const res = await api.post(`/public/registration/${token}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSubmitted({ ...res.data.registration, paymentLink: res.data.paymentLink });
      showSuccess('Registration submitted! Payment link sent to your email.');
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to submit registration'));
    }
  };

  if (loading) return <LoadingScreen label="Validating registration link..." />;

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Registration Link Unavailable</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Registration Submitted!</h2>
          <p className="text-sm text-slate-600">
            Thank you, <strong>{submitted.fullName}</strong>. Your registration for <strong>{submitted.courseName}</strong> has been submitted.
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm">
            Registration ID: <strong className="font-mono text-blue-700">{submitted.registrationCode}</strong>
          </div>
          {deferredPayment ? (
            <div className="space-y-3 pt-1">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
                No worries! Your registration is saved and your payment link has been sent to your email. You can pay anytime using that link to confirm your seat.
              </div>
              {submitted.paymentLink && (
                <button
                  type="button"
                  onClick={() => setDeferredPayment(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                >
                  Back to Payment Options
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-2.5">
                {submitted.paymentLink && (
                  <a
                    href={submitted.paymentLink}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#C6F432] text-sm font-bold transition-colors"
                  >
                    Pay Online Now
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setDeferredPayment(true)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
                >
                  Pay Later
                </button>
              </div>
              <p className="text-xs text-slate-500">
                We have also emailed your payment link. Once payment is completed, your seat will be confirmed and your official Offer Letter PDF will be emailed automatically.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-5 mb-6">
          <img src="/senseapp-logo.png" alt="Senseapp Technology Pvt. Ltd." className="h-7 w-auto object-contain mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">Complete Student Registration</h1>
          <p className="text-sm text-slate-500 mt-1">Please verify all personal and educational details accurately.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Personal Details</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input {...register('fullName')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth *</label>
                <input type="date" {...register('dob')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.dob && <p className="text-xs text-rose-600 mt-1">{errors.dob.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gender *</label>
                <select {...register('gender')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
                <input {...register('phone')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input type="email" {...register('email')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Parent / Guardian Name *</label>
                <input {...register('parentName')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.parentName && <p className="text-xs text-rose-600 mt-1">{errors.parentName.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Parent Contact Number *</label>
                <input {...register('parentPhone')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.parentPhone && <p className="text-xs text-rose-600 mt-1">{errors.parentPhone.message}</p>}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Education Details</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">College Name *</label>
                <input {...register('collegeName')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.collegeName && <p className="text-xs text-rose-600 mt-1">{errors.collegeName.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Degree *</label>
                <input {...register('degree')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.degree && <p className="text-xs text-rose-600 mt-1">{errors.degree.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Department *</label>
                <input {...register('department')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.department && <p className="text-xs text-rose-600 mt-1">{errors.department.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Current Year of Study *</label>
                <input {...register('yearOfStudy')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.yearOfStudy && <p className="text-xs text-rose-600 mt-1">{errors.yearOfStudy.message}</p>}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Course & Other Details</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Selected Internship Course *</label>
                <select {...register('courseId')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — ₹{c.currentFee.toLocaleString('en-IN')} ({c.durationDays} Days)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Address *</label>
                <textarea rows={3} {...register('fullAddress')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                {errors.fullAddress && <p className="text-xs text-rose-600 mt-1">{errors.fullAddress.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Profile Photo (JPG / PNG / WEBP, max 5MB)</label>
                <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-slate-300 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>{photo ? photo.name : 'Choose profile photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg text-sm transition-colors"
          >
            {isSubmitting ? 'Submitting Registration...' : 'Submit Complete Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}
