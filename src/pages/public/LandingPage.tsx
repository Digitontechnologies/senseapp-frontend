import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, ArrowRight, User, Phone, Mail, Sparkles, BookOpen, Clock, Loader2, Share2, Check } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { CollegeAutocomplete } from '../../components/ui/CollegeAutocomplete';
import { useToast } from '../../context/ToastContext';

const enquirySchema = z
  .object({
    studentName: z.string().min(2, 'Enter your full name'),
    phone: z.string().min(10, 'Enter a valid 10-digit mobile number'),
    email: z.string().email('Enter a valid email address'),
    collegeName: z.string().min(2, 'Enter your college name'),
    courseId: z.string().min(1, 'Select a role'),
    customCourseName: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.courseId === 'OTHERS' && (!data.customCourseName || data.customCourseName.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customCourseName'],
        message: 'Please enter your preferred role',
      });
    }
  });

type EnquiryFormValues = z.infer<typeof enquirySchema>;

export function LandingPage() {
  const [searchParams] = useSearchParams();
  const { showSuccess, showError } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [branding, setBranding] = useState<{ companyName: string; officialEmail: string; contactNumber: string; officeAddress: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittedLead, setSubmittedLead] = useState<{ leadCode: string; studentName: string; courseName: string } | null>(
    null
  );
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [linkCopied, setLinkCopied] = useState(false);
  const [btnShake, setBtnShake] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      collegeName: '',
      courseId: '',
      customCourseName: '',
    },
  });

  const collegeValue = watch('collegeName');
  const courseValue = watch('courseId');

  const closeCurrentPage = () => {
    window.close();
    setTimeout(() => {
      setSubmittedLead(null);
    }, 150);
  };

  const handleShareWithFriends = async () => {
    const shareUrl = `${window.location.origin}/?utm_source=Friend%20Referral`;
    const shareText = 'Hey! Apply for Senseapp 30-Day Live Online Internships using this link:';

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Senseapp 30-Day Live Online Internships',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      showSuccess('Enquiry link copied! Share it with your friends.');
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      showError('Unable to copy link. Please copy the page URL from your browser.');
    }
  };

  useEffect(() => {
    if (!submittedLead) return;

    setSecondsLeft(60);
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
  }, [submittedLead]);

  useEffect(() => {
    api
      .get('/public/landing')
      .then((res) => {
        setBranding(res.data.branding);
        setCourses(res.data.courses || []);
        if (res.data.courses?.length > 0) {
          setValue('courseId', res.data.courses[0].id);
        }
      })
      .catch(() => { })
      .finally(() => setLoading(false));
  }, [setValue]);

  const onSubmit = async (values: EnquiryFormValues) => {
    try {
      const payload = {
        ...values,
        customCourseName: values.courseId === 'OTHERS' ? values.customCourseName?.trim() : undefined,
        source: searchParams.get('utm_source') || 'Instagram',
        utmSource: searchParams.get('utm_source') || undefined,
        utmMedium: searchParams.get('utm_medium') || undefined,
        utmCampaign: searchParams.get('utm_campaign') || undefined,
        utmContent: searchParams.get('utm_content') || undefined,
        utmTerm: searchParams.get('utm_term') || undefined,
        adSetId: searchParams.get('adset_id') || undefined,
        adId: searchParams.get('ad_id') || undefined,
      };
      const res = await api.post('/public/leads', payload);
      setSubmittedLead(res.data.lead);
      showSuccess('Enquiry submitted! Registration link sent to your email.');
      reset({
        collegeName: '',
        courseId: courses[0]?.id || '',
        customCourseName: '',
      });
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to submit enquiry'));
    }
  };

  const onInvalid = () => {
    setBtnShake(true);
    setTimeout(() => setBtnShake(false), 450);
  };

  return (
    <div className="min-h-screen relative bg-[#14181C] text-slate-100 overflow-x-hidden flex flex-col">
      {/* Subtle Ambient Orbs (Obsidian + Electric Lime-Volt) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]" />
        <div className="absolute -bottom-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-sky-500/10 blur-[140px]" />
      </div>

      {/* Light Frosted Header Matching Original Brand Logo */}
      <header className="relative z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.25)] sticky top-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <img
            src="/senseapp-logo.png"
            alt={branding?.companyName || 'Senseapp Technology Pvt. Ltd.'}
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

      {/* Modern Centered Enquiry Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-8 px-4 sm:px-6">
        <div
          id="enquiry-form"
          style={{ '--beam-rgb': '198, 244, 50' } as React.CSSProperties}
          className="w-full max-w-lg relative overflow-hidden rounded-[24px] bg-[#1B2026]/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-6 sm:p-8"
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

          <AnimatePresence mode="wait">
            {submittedLead ? (
              <motion.div
                key="enquiry-success"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="text-center py-6 space-y-4 relative"
              >
                <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                  {/* Expanding Lime-Volt Pulse Ring */}
                  {!prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.7, opacity: 0.75 }}
                      animate={{ scale: 1.85, opacity: 0 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-2xl border-2 border-[#C6F432]"
                    />
                  )}
                  {/* Celebratory Sparkle Burst */}
                  {!prefersReducedMotion &&
                    [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg, idx) => {
                      const rad = (deg * Math.PI) / 180;
                      const dist = idx % 2 === 0 ? 46 : 36;
                      return (
                        <motion.span
                          key={deg}
                          aria-hidden="true"
                          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                          animate={{
                            x: Math.cos(rad) * dist,
                            y: Math.sin(rad) * dist,
                            scale: [0, 1.2, 0],
                            opacity: [1, 1, 0],
                          }}
                          transition={{ duration: 0.75, delay: 0.08, ease: 'easeOut' }}
                          className={`absolute w-1.5 h-1.5 rounded-full ${idx % 2 === 0 ? 'bg-[#C6F432]' : 'bg-emerald-400'
                            }`}
                        />
                      );
                    })}
                  <motion.div
                    initial={prefersReducedMotion ? false : { scale: 0, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.05 }}
                    className="w-14 h-14 rounded-2xl bg-[#C6F432]/15 border border-[#C6F432]/40 text-[#C6F432] flex items-center justify-center shadow-[0_0_24px_rgba(198,244,50,0.28)]"
                  >
                    <CheckCircle2 className="w-7 h-7" />
                  </motion.div>
                </div>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.14 }}
                  className="space-y-1.5"
                >
                  <h3 className="text-xl font-bold text-white tracking-tight">Enquiry Submitted!</h3>
                  <p className="text-sm text-slate-400">
                    Thank you, <strong className="text-white">{submittedLead.studentName}</strong>. Your registration link for{' '}
                    <strong className="text-white">{submittedLead.courseName}</strong> has been sent to your email.
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.22 }}
                  className="inline-flex items-center gap-2 bg-[#0F1318] border border-white/[0.08] rounded-xl px-4 py-2.5 text-xs text-slate-400"
                >
                  <span>Reference ID:</span>
                  <strong className="text-[#C6F432] font-mono">{submittedLead.leadCode}</strong>
                </motion.div>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.28 }}
                  className="pt-1 space-y-2.5"
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-[#C6F432]" />
                    <span>Closing this page in {secondsLeft}s...</span>
                  </div>
                  <div className="flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={closeCurrentPage}
                      className="text-xs font-semibold text-slate-400 hover:text-white underline"
                    >
                      Close Now
                    </button>
                    <button
                      type="button"
                      onClick={handleShareWithFriends}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/35 text-xs font-semibold text-[#C6F432] transition-colors cursor-pointer"
                    >
                      {linkCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Link Copied!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share with Friends</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="enquiry-form-body"
                initial={false}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="mb-6">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C6F432]/10 border border-[#C6F432]/25 text-[10px] font-bold uppercase tracking-[0.12em] text-[#C6F432] mb-2.5">
                    <Sparkles className="w-3 h-3" />
                    <span>Internship Enquiry</span>
                  </div>
                  <h1 className="text-2xl font-bold text-white tracking-tight">Enquire for Internship</h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Fill in your details below to receive your registration link instantly.
                  </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Student Name *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        {...register('studentName')}
                        placeholder="Full Name"
                        className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
                      />
                    </div>
                    {errors.studentName && <p className="text-xs text-rose-400 mt-1">{errors.studentName.message}</p>}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Mobile Number *</label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          {...register('phone')}
                          placeholder="10-digit number"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
                        />
                      </div>
                      {errors.phone && <p className="text-xs text-rose-400 mt-1">{errors.phone.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Email *</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          {...register('email')}
                          type="email"
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
                        />
                      </div>
                      {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">College Name *</label>
                    <CollegeAutocomplete
                      value={collegeValue || ''}
                      onChange={(val) => setValue('collegeName', val, { shouldValidate: true })}
                      placeholder="Type at least 2 letters (e.g., PSG, SRM, Anna)..."
                    />
                    {errors.collegeName && <p className="text-xs text-rose-400 mt-1">{errors.collegeName.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Interested Role *</label>
                    <CustomSelect
                      value={courseValue || ''}
                      onChange={(val) => {
                        setValue('courseId', val, { shouldValidate: true });
                        if (val !== 'OTHERS') {
                          setValue('customCourseName', '');
                        }
                      }}
                      placeholder="Select a role"
                      buttonClassName="py-2.5 !bg-[#0F1318]/85 !border-white/[0.1]"
                      options={[
                        ...courses.map((c) => ({
                          value: c.id,
                          label: `${c.name} (${c.durationDays} Days — ${c.trainingMode})`,
                        })),
                        { value: 'OTHERS', label: 'Others' },
                      ]}
                    />
                    {errors.courseId && <p className="text-xs text-rose-400 mt-1">{errors.courseId.message}</p>}
                  </div>

                  {courseValue === 'OTHERS' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Specify Your Role *</label>
                      <div className="relative">
                        <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          {...register('customCourseName')}
                          placeholder="e.g., Data Analyst, Cyber Security, UI/UX"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
                        />
                      </div>
                      {errors.customCourseName && (
                        <p className="text-xs text-rose-400 mt-1">{errors.customCourseName.message}</p>
                      )}
                    </div>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting || loading}
                    onClick={() => setRippleKey((k) => k + 1)}
                    whileHover={prefersReducedMotion || isSubmitting ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={prefersReducedMotion || isSubmitting ? undefined : { scale: 0.97 }}
                    animate={
                      btnShake && !prefersReducedMotion
                        ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.38 }}
                    className="group relative overflow-hidden w-full mt-2 bg-[#C6F432] hover:bg-[#d4ff4d] disabled:opacity-75 text-[#14181C] font-bold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(198,244,50,0.28)] hover:shadow-[0_12px_34px_rgba(198,244,50,0.42)] cursor-pointer"
                  >
                    {/* Hover Sheen Sweep */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/40 to-transparent"
                    />

                    {/* Click Ripple Burst */}
                    {rippleKey > 0 && !prefersReducedMotion && (
                      <motion.span
                        key={rippleKey}
                        aria-hidden="true"
                        initial={{ scale: 0.2, opacity: 0.45 }}
                        animate={{ scale: 2.8, opacity: 0 }}
                        transition={{ duration: 0.55, ease: 'easeOut' }}
                        className="pointer-events-none absolute w-24 h-24 rounded-full bg-white/60"
                      />
                    )}

                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting Enquiry...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Enquiry</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </motion.button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
