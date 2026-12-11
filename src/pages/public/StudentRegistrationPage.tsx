import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, AlertTriangle, Upload, Sparkles, Loader2, ArrowRight, CreditCard, Clock } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import {
  CollegeAutocomplete,
  CollegeEntry,
  getDegreesForCollege,
  getDepartmentsForDegree,
  resolveCollegeByName,
} from '../../components/ui/CollegeAutocomplete';
import { useToast } from '../../context/ToastContext';

const regSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    dob: z.string().min(4, 'Date of birth is required'),
    gender: z.enum(['Male', 'Female', 'Other']),
    phone: z.string().min(10, 'Valid mobile number is required'),
    email: z.string().email('Valid email is required'),
    parentName: z.string().min(2, 'Parent / Guardian name is required'),
    parentPhone: z.string().min(10, 'Parent contact number is required'),
    collegeName: z.string().min(2, 'College name is required'),
    degree: z.string().min(1, 'Select your degree'),
    customDegree: z.string().optional(),
    department: z.string().min(1, 'Select your department'),
    customDepartment: z.string().optional(),
    yearOfStudy: z.string().min(1, 'Select year of study'),
    graduationYear: z.string().optional(),
    fullAddress: z.string().min(5, 'Full address is required'),
    courseId: z.string().min(1, 'Please select a course'),
  })
  .superRefine((data, ctx) => {
    if (data.degree === 'OTHERS' && (!data.customDegree || data.customDegree.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customDegree'],
        message: 'Enter your degree name',
      });
    }
    if (data.department === 'OTHERS' && (!data.customDepartment || data.customDepartment.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customDepartment'],
        message: 'Enter your department name',
      });
    }
    if (data.yearOfStudy === 'Graduate' && (!data.graduationYear || !/^\d{4}$/.test(data.graduationYear.trim()))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['graduationYear'],
        message: 'Enter 4-digit graduation year (e.g., 2024)',
      });
    }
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
  const [selectedCollege, setSelectedCollege] = useState<CollegeEntry | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegValues>({
    resolver: zodResolver(regSchema),
  });

  const genderValue = watch('gender') || 'Male';
  const courseIdValue = watch('courseId') || '';
  const collegeValue = watch('collegeName') || '';
  const degreeValue = watch('degree') || '';
  const departmentValue = watch('department') || '';
  const yearValue = watch('yearOfStudy') || '';
  const hasCollege = collegeValue.trim().length >= 2;
  const hasDegree = hasCollege && Boolean(degreeValue.trim());
  const degreeOptions = hasCollege ? getDegreesForCollege(selectedCollege) : [];
  const departmentOptions = hasDegree ? getDepartmentsForDegree(degreeValue) : [];

  useEffect(() => {
    api
      .get(`/public/registration/${token}`)
      .then(async (res) => {
        setCourses(res.data.courses || []);
        const prefill = res.data.prefill || {};
        reset({
          ...prefill,
          customDegree: '',
          customDepartment: '',
          graduationYear: '',
          gender: 'Male',
        });
        if (prefill.collegeName) {
          const matched = await resolveCollegeByName(prefill.collegeName);
          if (matched) setSelectedCollege(matched);
        }
      })
      .catch((err) => setErrorMsg(getErrorMessage(err, 'Invalid or expired registration link')))
      .finally(() => setLoading(false));
  }, [token, reset]);

  const onSubmit = async (values: RegValues) => {
    try {
      const resolvedDegree = values.degree === 'OTHERS' ? (values.customDegree?.trim() || 'Others') : values.degree;
      const resolvedDept =
        values.department === 'OTHERS' ? (values.customDepartment?.trim() || 'Others') : values.department;
      const resolvedYear =
        values.yearOfStudy === 'Graduate' && values.graduationYear?.trim()
          ? `Graduate (${values.graduationYear.trim()})`
          : values.yearOfStudy;

      const formData = new FormData();
      formData.append('fullName', values.fullName);
      formData.append('dob', values.dob);
      formData.append('gender', values.gender);
      formData.append('phone', values.phone);
      formData.append('email', values.email);
      formData.append('parentName', values.parentName);
      formData.append('parentPhone', values.parentPhone);
      formData.append('collegeName', values.collegeName);
      formData.append('degree', resolvedDegree);
      formData.append('department', resolvedDept);
      formData.append('yearOfStudy', resolvedYear);
      formData.append('fullAddress', values.fullAddress);
      formData.append('courseId', values.courseId);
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

  const headerBar = (
    <header className="relative z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.25)] sticky top-0">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <img
          src="/senseapp-logo.png"
          alt="Senseapp Technology Pvt. Ltd."
          className="h-6 sm:h-7 w-auto object-contain"
        />
        <span className="relative overflow-hidden inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#C6F432] via-[#d8ff58] to-[#C6F432] border border-[#96c412]/50 text-[11px] sm:text-xs font-bold text-[#14181C] shadow-[0_4px_18px_rgba(198,244,50,0.45)]">
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ x: '-120%' }}
              animate={{ x: '220%' }}
              transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-20deg]"
            />
          )}
          <span className="relative flex h-2 w-2">
            {!prefersReducedMotion && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#14181C]/60 opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14181C]" />
          </span>
          <span className="relative z-10 tracking-tight">30-Day Live Online Internships</span>
        </span>
      </div>
    </header>
  );

  if (loading) return <LoadingScreen label="Validating registration link..." />;

  if (errorMsg) {
    return (
      <div className="min-h-screen relative bg-[#14181C] text-slate-100 overflow-x-hidden flex flex-col">
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <div className="absolute -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]" />
          <div className="absolute -bottom-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-sky-500/10 blur-[140px]" />
        </div>
        {headerBar}
        <main className="relative z-10 flex-1 flex items-center justify-center p-4">
          <div
            style={{ '--beam-rgb': '245, 158, 11' } as React.CSSProperties}
            className="max-w-md w-full relative overflow-hidden rounded-[24px] bg-[#1B2026]/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-8 text-center space-y-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white">Registration Link Unavailable</h2>
            <p className="text-sm text-slate-400">{errorMsg}</p>
          </div>
        </main>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen relative bg-[#14181C] text-slate-100 overflow-x-hidden flex flex-col">
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <div className="absolute -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]" />
          <div className="absolute -bottom-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-sky-500/10 blur-[140px]" />
        </div>
        {headerBar}
        <main className="relative z-10 flex-1 flex items-center justify-center p-4">
          <div
            style={{ '--beam-rgb': '198, 244, 50' } as React.CSSProperties}
            className="max-w-md w-full relative overflow-hidden rounded-[24px] bg-[#1B2026]/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-8 text-center space-y-4"
          >
            <div
              aria-hidden="true"
              className="kpi-border-beam pointer-events-none absolute inset-0 rounded-[24px] p-[1.5px] overflow-hidden z-[1]"
              style={{
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            >
              <div className="kpi-border-beam-spinner" />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#C6F432]/15 border border-[#C6F432]/35 text-[#C6F432] flex items-center justify-center mx-auto shadow-[0_0_24px_rgba(198,244,50,0.22)]">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Registration Submitted!</h2>
            <p className="text-sm text-slate-400">
              Thank you, <strong className="text-white">{submitted.fullName}</strong>. Your registration for{' '}
              <strong className="text-white">{submitted.courseName}</strong> has been submitted.
            </p>
            <div className="inline-flex items-center gap-2 bg-[#0F1318] border border-white/[0.08] rounded-xl px-4 py-2.5 text-xs text-slate-400">
              <span>Registration ID:</span>
              <strong className="font-mono text-[#C6F432]">{submitted.registrationCode}</strong>
            </div>
            {deferredPayment ? (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3.5 text-xs text-amber-200 leading-relaxed">
                  No worries! Your registration is saved and your payment link has been sent to your email. You can pay
                  anytime using that link to confirm your seat.
                </div>
                {submitted.paymentLink && (
                  <button
                    type="button"
                    onClick={() => setDeferredPayment(false)}
                    className="text-xs font-semibold text-[#C6F432] hover:underline cursor-pointer"
                  >
                    Back to Payment Options
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {submitted.paymentLink && (
                    <a
                      href={submitted.paymentLink}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-sm font-bold transition-colors shadow-[0_8px_24px_rgba(198,244,50,0.25)]"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Pay Online Now</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeferredPayment(true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>Pay Later</span>
                  </button>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  We have also emailed your payment link. Once payment is completed, your seat will be confirmed and
                  your official Offer Letter PDF will be emailed automatically.
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  const darkInputCls =
    'w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all';

  return (
    <div className="min-h-screen relative bg-[#14181C] text-slate-100 overflow-x-hidden flex flex-col">
      {/* Subtle Ambient Orbs (Obsidian + Electric Lime-Volt) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]" />
        <div className="absolute -bottom-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-sky-500/10 blur-[140px]" />
      </div>

      {headerBar}

      <main className="relative z-10 flex-1 py-8 px-4 sm:px-6">
        <div
          style={{ '--beam-rgb': '198, 244, 50' } as React.CSSProperties}
          className="max-w-3xl mx-auto relative overflow-hidden rounded-[24px] bg-[#1B2026]/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 sm:p-8"
        >
          {/* Flowing Full-Perimeter Lime-Volt Border Light */}
          <div
            aria-hidden="true"
            className="kpi-border-beam pointer-events-none absolute inset-0 rounded-[24px] p-[1.5px] overflow-hidden z-[1]"
            style={{
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          >
            <div className="kpi-border-beam-spinner" />
          </div>

          <div className="border-b border-white/[0.08] pb-5 mb-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C6F432]/10 border border-[#C6F432]/25 text-[10px] font-bold uppercase tracking-[0.12em] text-[#C6F432] mb-2.5">
              <Sparkles className="w-3 h-3" />
              <span>Student Registration</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Complete Student Registration</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Please verify all personal and educational details accurately.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F432] mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432]" />
                Personal Details
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name *</label>
                  <input {...register('fullName')} placeholder="Your full name" className={darkInputCls} />
                  {errors.fullName && <p className="text-xs text-rose-400 mt-1">{errors.fullName.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Date of Birth *</label>
                  <input type="date" {...register('dob')} className={`${darkInputCls} [color-scheme:dark]`} />
                  {errors.dob && <p className="text-xs text-rose-400 mt-1">{errors.dob.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Gender *</label>
                  <CustomSelect
                    value={genderValue}
                    onChange={(val) => setValue('gender', val as 'Male' | 'Female' | 'Other', { shouldValidate: true })}
                    buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                    options={[
                      { value: 'Male', label: 'Male' },
                      { value: 'Female', label: 'Female' },
                      { value: 'Other', label: 'Other' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Mobile Number *</label>
                  <input {...register('phone')} placeholder="10-digit number" className={darkInputCls} />
                  {errors.phone && <p className="text-xs text-rose-400 mt-1">{errors.phone.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Email *</label>
                  <input type="email" {...register('email')} placeholder="you@example.com" className={darkInputCls} />
                  {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Parent / Guardian Name *</label>
                  <input {...register('parentName')} placeholder="Parent / Guardian name" className={darkInputCls} />
                  {errors.parentName && <p className="text-xs text-rose-400 mt-1">{errors.parentName.message}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Parent Contact Number *</label>
                  <input {...register('parentPhone')} placeholder="Parent 10-digit number" className={darkInputCls} />
                  {errors.parentPhone && <p className="text-xs text-rose-400 mt-1">{errors.parentPhone.message}</p>}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.08]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F432] mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432]" />
                Education Details
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">College Name *</label>
                  <CollegeAutocomplete
                    value={collegeValue}
                    onChange={(val) => {
                      setValue('collegeName', val, { shouldValidate: true });
                      if (val.trim().length < 2) {
                        setSelectedCollege(null);
                        setValue('degree', '', { shouldValidate: false });
                        setValue('customDegree', '', { shouldValidate: false });
                        setValue('department', '', { shouldValidate: false });
                        setValue('customDepartment', '', { shouldValidate: false });
                      }
                    }}
                    onSelectCollege={(college) => {
                      setSelectedCollege(college);
                      const nextDegrees = getDegreesForCollege(college);
                      if (degreeValue && degreeValue !== 'OTHERS' && !nextDegrees.includes(degreeValue)) {
                        setValue('degree', '', { shouldValidate: false });
                        setValue('department', '', { shouldValidate: false });
                        setValue('customDepartment', '', { shouldValidate: false });
                      }
                    }}
                    placeholder="Type at least 2 letters (e.g., PSG, SRM, Anna)..."
                  />
                  {errors.collegeName && <p className="text-xs text-rose-400 mt-1">{errors.collegeName.message}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Degree *</label>
                    <CustomSelect
                      value={degreeValue}
                      disabled={!hasCollege}
                      onChange={(val) => {
                        setValue('degree', val, { shouldValidate: true });
                        if (val !== 'OTHERS') {
                          setValue('customDegree', '');
                        }
                        const nextDepts = getDepartmentsForDegree(val);
                        if (departmentValue && departmentValue !== 'OTHERS' && !nextDepts.includes(departmentValue)) {
                          setValue('department', '', { shouldValidate: false });
                          setValue('customDepartment', '', { shouldValidate: false });
                        }
                      }}
                      placeholder="Select"
                      buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                      options={degreeOptions.map((d) => ({
                        value: d === 'Others' ? 'OTHERS' : d,
                        label: d,
                      }))}
                    />
                    {errors.degree && <p className="text-xs text-rose-400 mt-1">{errors.degree.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Department *</label>
                    <CustomSelect
                      value={departmentValue}
                      disabled={!hasDegree}
                      onChange={(val) => {
                        setValue('department', val, { shouldValidate: true });
                        if (val !== 'OTHERS') {
                          setValue('customDepartment', '');
                        }
                      }}
                      placeholder="Select"
                      buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                      options={departmentOptions.map((dept) => ({
                        value: dept === 'Others' ? 'OTHERS' : dept,
                        label: dept,
                      }))}
                    />
                    {errors.department && <p className="text-xs text-rose-400 mt-1">{errors.department.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Year *</label>
                    <CustomSelect
                      value={yearValue}
                      onChange={(val) => {
                        setValue('yearOfStudy', val, { shouldValidate: true });
                        if (val !== 'Graduate') {
                          setValue('graduationYear', '');
                        }
                      }}
                      placeholder="Select"
                      buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                      options={[
                        { value: '1st Year', label: '1st Year' },
                        { value: '2nd Year', label: '2nd Year' },
                        { value: '3rd Year', label: '3rd Year' },
                        { value: 'Final Year', label: 'Final Year' },
                        { value: 'Graduate', label: 'Graduate' },
                      ]}
                    />
                    {errors.yearOfStudy && <p className="text-xs text-rose-400 mt-1">{errors.yearOfStudy.message}</p>}
                  </div>
                </div>

                {degreeValue === 'OTHERS' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Specify Your Degree *</label>
                    <input
                      {...register('customDegree')}
                      placeholder="e.g., B.Arch, B.Pharm, Diploma"
                      className={darkInputCls}
                    />
                    {errors.customDegree && <p className="text-xs text-rose-400 mt-1">{errors.customDegree.message}</p>}
                  </div>
                )}

                {departmentValue === 'OTHERS' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Specify Your Department *</label>
                    <input
                      {...register('customDepartment')}
                      placeholder="e.g., Robotics, Bioinformatics"
                      className={darkInputCls}
                    />
                    {errors.customDepartment && (
                      <p className="text-xs text-rose-400 mt-1">{errors.customDepartment.message}</p>
                    )}
                  </div>
                )}

                {yearValue === 'Graduate' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Graduation Year *</label>
                    <input
                      {...register('graduationYear')}
                      placeholder="e.g., 2024"
                      maxLength={4}
                      inputMode="numeric"
                      className={darkInputCls}
                    />
                    {errors.graduationYear && (
                      <p className="text-xs text-rose-400 mt-1">{errors.graduationYear.message}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.08]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F432] mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432]" />
                Course &amp; Other Details
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Selected Internship Course *</label>
                  <CustomSelect
                    value={courseIdValue}
                    onChange={(val) => setValue('courseId', val, { shouldValidate: true })}
                    placeholder="Select Internship Course"
                    buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                    options={courses.map((c) => ({
                      value: c.id,
                      label: `${c.name} (${c.durationDays} Days — ${c.trainingMode})`,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Address *</label>
                  <textarea
                    rows={3}
                    {...register('fullAddress')}
                    placeholder="Door No, Street, City, State, Pincode"
                    className={darkInputCls}
                  />
                  {errors.fullAddress && <p className="text-xs text-rose-400 mt-1">{errors.fullAddress.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Profile Photo <span className="text-slate-500 font-normal">(JPG / PNG / WEBP, max 5MB)</span>
                  </label>
                  <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-white/[0.16] bg-[#0F1318]/65 cursor-pointer hover:border-[#C6F432]/45 hover:bg-white/[0.03] text-sm text-slate-300 transition-colors">
                    <Upload className="w-4 h-4 text-[#C6F432] shrink-0" />
                    <span className="truncate">{photo ? photo.name : 'Choose profile photo'}</span>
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
              className="w-full bg-[#C6F432] hover:bg-[#d4ff4d] disabled:opacity-60 text-[#14181C] font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(198,244,50,0.28)] hover:shadow-[0_12px_34px_rgba(198,244,50,0.42)] cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Registration...</span>
                </>
              ) : (
                <>
                  <span>Submit Complete Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
