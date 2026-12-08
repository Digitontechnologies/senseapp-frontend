import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Video,
  Award,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  ArrowRight,
  Sparkles,
  Code2,
} from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { useToast } from '../../context/ToastContext';

const enquirySchema = z.object({
  studentName: z.string().min(2, 'Enter your full name'),
  phone: z.string().min(10, 'Enter a valid 10-digit mobile number'),
  email: z.string().email('Enter a valid email address'),
  collegeName: z.string().min(2, 'Enter your college name'),
  degree: z.string().min(1, 'Enter your degree (e.g., B.E / B.Tech / MCA)'),
  department: z.string().min(1, 'Enter your department (e.g., CSE / IT)'),
  yearOfStudy: z.string().min(1, 'Select your current year of study'),
  courseId: z.string().min(1, 'Please select an internship course'),
});

type EnquiryFormValues = z.infer<typeof enquirySchema>;

interface Branding {
  companyName: string;
  officialEmail: string;
  contactNumber: string;
  officeAddress: string;
  logoUrl?: string | null;
}

export function LandingPage() {
  const [searchParams] = useSearchParams();
  const { showSuccess, showError } = useToast();
  const [branding, setBranding] = useState<Branding | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittedLead, setSubmittedLead] = useState<{ leadCode: string; studentName: string; courseName: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
  });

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
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setValue]);

  const onSubmit = async (values: EnquiryFormValues) => {
    try {
      const payload = {
        ...values,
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
      showSuccess('Enquiry submitted! Our team will contact you shortly.');
      reset();
    } catch (err) {
      showError(getErrorMessage(err, 'Failed to submit enquiry'));
    }
  };

  const selectCourseForEnquiry = (courseId: string) => {
    setValue('courseId', courseId);
    document.getElementById('enquiry-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen relative bg-[#0c1322] text-slate-100 overflow-x-hidden">
      {/* Vitreous Bottom-Left Cyan & Top-Right Violet Glow Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -bottom-40 -left-32 w-[38rem] h-[38rem] rounded-full bg-cyan-500/25 blur-[140px]" />
        <div className="absolute -top-40 -right-28 w-[38rem] h-[38rem] rounded-full bg-purple-600/28 blur-[140px]" />
      </div>

      {/* Header */}
      <header className="border-b border-white/10 bg-[#0c1322]/75 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/senseapp-logo-white.png"
              alt={branding?.companyName || 'Senseapp Technology Pvt. Ltd.'}
              className="h-7 sm:h-8 w-auto object-contain"
            />
            <div className="hidden sm:flex items-center gap-3 border-l border-white/15 pl-3">
              <div className="text-xs font-medium text-slate-400">30-Day Live Online Internships</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
              Staff Login
            </Link>
            <a
              href="#enquiry-form"
              className="text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 px-4 py-2 rounded-lg transition-all shadow-[0_4px_20px_rgba(34,211,238,0.28)]"
            >
              Apply Now
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 border-b border-white/10 py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2dd49f]/10 text-[#2dd49f] text-xs font-semibold border border-[#2dd49f]/25">
              <Sparkles className="w-3.5 h-3.5" /> Industry-Focused 30-Day Online Internships
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
              Launch Your Tech Career with{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent">
                Real-World
              </span>{' '}
              Mentorship
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Join Senseapp Technology Pvt. Ltd. for intensive 30-day live online internships conducted via Google Meet.
              Gain hands-on engineering skills, official Offer Letters, and verified Completion Certificates.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div className="flex items-center gap-2.5 text-sm text-slate-200 font-medium">
                <Clock className="w-4 h-4 text-[#2dd49f] shrink-0" /> 30 Days Duration
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-200 font-medium">
                <Video className="w-4 h-4 text-[#0ea5e9] shrink-0" /> Live Google Meet
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-200 font-medium">
                <Award className="w-4 h-4 text-[#2dd49f] shrink-0" /> Offer Letter & Certificate
              </div>
            </div>
          </div>

          {/* Enquiry Form Card */}
          <div id="enquiry-form" className="lg:col-span-5 dark-glass-card rounded-2xl p-6 sm:p-7">
            {submittedLead ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#2dd49f]/15 text-[#2dd49f] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Enquiry Submitted!</h3>
                <p className="text-sm text-slate-300">
                  Thank you, <strong className="text-white">{submittedLead.studentName}</strong>. Your enquiry for{' '}
                  <strong className="text-white">{submittedLead.courseName}</strong> has been received.
                </p>
                <div className="bg-slate-900/70 border border-white/10 rounded-xl p-3 text-sm text-slate-300">
                  <span>Reference Lead ID:</span>{' '}
                  <strong className="text-[#2dd49f] font-mono">{submittedLead.leadCode}</strong>
                </div>
                <button
                  onClick={() => setSubmittedLead(null)}
                  className="text-sm font-medium text-[#2dd49f] hover:underline pt-2"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-bold text-white">Enquire for Internship</h2>
                <p className="text-xs text-slate-400 mt-1 mb-5">
                  Fill in your details below. Our academic counselor will reach out shortly.
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Student Name *</label>
                    <input
                      {...register('studentName')}
                      placeholder="Full Name"
                      className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                    />
                    {errors.studentName && <p className="text-xs text-rose-400 mt-1">{errors.studentName.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Mobile Number *</label>
                      <input
                        {...register('phone')}
                        placeholder="10-digit number"
                        className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                      />
                      {errors.phone && <p className="text-xs text-rose-400 mt-1">{errors.phone.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Email *</label>
                      <input
                        {...register('email')}
                        type="email"
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                      />
                      {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">College Name *</label>
                    <input
                      {...register('collegeName')}
                      placeholder="Your College / University"
                      className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                    />
                    {errors.collegeName && <p className="text-xs text-rose-400 mt-1">{errors.collegeName.message}</p>}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Degree *</label>
                      <input
                        {...register('degree')}
                        placeholder="B.Tech"
                        className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                      />
                      {errors.degree && <p className="text-xs text-rose-400 mt-1">{errors.degree.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Department *</label>
                      <input
                        {...register('department')}
                        placeholder="CSE / IT"
                        className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                      />
                      {errors.department && <p className="text-xs text-rose-400 mt-1">{errors.department.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Year *</label>
                      <select
                        {...register('yearOfStudy')}
                        className="w-full rounded-lg border border-white/15 bg-slate-900/80 text-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                      >
                        <option value="">Select</option>
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="Final Year">Final Year</option>
                        <option value="Graduate">Graduate</option>
                      </select>
                      {errors.yearOfStudy && <p className="text-xs text-rose-400 mt-1">{errors.yearOfStudy.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Interested Course *</label>
                    <select
                      {...register('courseId')}
                      className="w-full rounded-lg border border-white/15 bg-slate-900/80 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.durationDays} Days — {c.trainingMode})
                        </option>
                      ))}
                    </select>
                    {errors.courseId && <p className="text-xs text-rose-400 mt-1">{errors.courseId.message}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || loading}
                    className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-[0_6px_24px_rgba(34,211,238,0.28)]"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Enquiry'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Courses Showcase */}
      <section className="relative z-10 py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Our Internship Programs</h2>
          <p className="text-sm text-slate-400 mt-2">
            Structured 30-day online training programs designed for college students and fresh graduates.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {courses.map((course, idx) => (
            <div
              key={course.id}
              className="dark-glass-card rounded-2xl p-7 hover:border-[#2dd49f]/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#2dd49f]/15 border border-[#2dd49f]/25 text-[#2dd49f] flex items-center justify-center">
                    {idx === 0 ? <Code2 className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
                    {course.durationDays} Days • {course.trainingMode}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">{course.name}</h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">{course.description}</p>

                <ul className="mt-5 space-y-2.5">
                  {course.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-[#2dd49f] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Program Fee</div>
                  <div className="text-xl font-bold text-white">₹{course.currentFee.toLocaleString('en-IN')}</div>
                </div>
                <button
                  onClick={() => selectCourseForEnquiry(course.id)}
                  className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors shadow-[0_4px_18px_rgba(14,165,233,0.28)]"
                >
                  Enquire Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="relative z-10 border-t border-white/10 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid sm:grid-cols-3 gap-6">
          <div className="dark-glass-card p-6 rounded-xl">
            <Video className="w-6 h-6 text-[#0ea5e9] mb-3" />
            <h3 className="font-semibold text-white">Live Google Meet Sessions</h3>
            <p className="text-sm text-slate-400 mt-1">
              Interactive online training directly with experienced industry trainers.
            </p>
          </div>
          <div className="dark-glass-card p-6 rounded-xl">
            <Briefcase className="w-6 h-6 text-[#2dd49f] mb-3" />
            <h3 className="font-semibold text-white">Official Offer Letter</h3>
            <p className="text-sm text-slate-400 mt-1">
              Receive a verified Internship Offer Letter immediately upon registration approval.
            </p>
          </div>
          <div className="dark-glass-card p-6 rounded-xl">
            <Award className="w-6 h-6 text-[#2dd49f] mb-3" />
            <h3 className="font-semibold text-white">Completion Certificate</h3>
            <p className="text-sm text-slate-400 mt-1">
              Earn a verifiable Senseapp Technology Internship Completion Certificate.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-[#080d13]/90 border-t border-white/10 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between gap-6 text-sm text-slate-400">
          <div>
            <div className="font-bold text-white">{branding?.companyName || 'Senseapp Technology Pvt. Ltd.'}</div>
            <div className="flex items-center gap-2 mt-2">
              <MapPin className="w-4 h-4 text-[#2dd49f]" /> {branding?.officeAddress || 'Chennai, Tamil Nadu, India'}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0ea5e9]" /> {branding?.officialEmail || 'admin@senseapp.in'}
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#2dd49f]" /> {branding?.contactNumber || '8807282628'}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
