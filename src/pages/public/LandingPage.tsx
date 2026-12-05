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
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-100 bg-white/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={branding?.logoUrl || '/senseapp-logo.png'}
              alt={branding?.companyName || 'Senseapp Technology Pvt. Ltd.'}
              className="h-7 sm:h-8 w-auto object-contain"
            />
            <div className="hidden sm:flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="text-xs font-medium text-slate-500">30-Day Live Online Internships</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#enquiry-form"
              className="text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
            >
              Apply Now
            </a>
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              Staff Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-slate-50 border-b border-slate-100 py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
              <Sparkles className="w-3.5 h-3.5" /> Industry-Focused 30-Day Online Internships
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
              Launch Your Tech Career with Real-World Mentorship
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Join Senseapp Technology Pvt. Ltd. for intensive 30-day live online internships conducted via Google Meet.
              Gain hands-on engineering skills, official Offer Letters, and verified Completion Certificates.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div className="flex items-center gap-2.5 text-sm text-slate-700 font-medium">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" /> 30 Days Duration
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-700 font-medium">
                <Video className="w-4 h-4 text-blue-600 shrink-0" /> Live Google Meet
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-700 font-medium">
                <Award className="w-4 h-4 text-blue-600 shrink-0" /> Offer Letter & Certificate
              </div>
            </div>
          </div>

          {/* Enquiry Form Card */}
          <div id="enquiry-form" className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7">
            {submittedLead ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Enquiry Submitted!</h3>
                <p className="text-sm text-slate-600">
                  Thank you, <strong>{submittedLead.studentName}</strong>. Your enquiry for{' '}
                  <strong>{submittedLead.courseName}</strong> has been received.
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm">
                  <span className="text-slate-500">Reference Lead ID:</span>{' '}
                  <strong className="text-blue-700 font-mono">{submittedLead.leadCode}</strong>
                </div>
                <button
                  onClick={() => setSubmittedLead(null)}
                  className="text-sm font-medium text-blue-600 hover:underline pt-2"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900">Enquire for Internship</h2>
                <p className="text-xs text-slate-500 mt-1 mb-5">
                  Fill in your details below. Our academic counselor will reach out shortly.
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Student Name *</label>
                    <input
                      {...register('studentName')}
                      placeholder="Full Name"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {errors.studentName && <p className="text-xs text-rose-600 mt-1">{errors.studentName.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
                      <input
                        {...register('phone')}
                        placeholder="10-digit number"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                      <input
                        {...register('email')}
                        type="email"
                        placeholder="you@example.com"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">College Name *</label>
                    <input
                      {...register('collegeName')}
                      placeholder="Your College / University"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {errors.collegeName && <p className="text-xs text-rose-600 mt-1">{errors.collegeName.message}</p>}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Degree *</label>
                      <input
                        {...register('degree')}
                        placeholder="B.Tech"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.degree && <p className="text-xs text-rose-600 mt-1">{errors.degree.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Department *</label>
                      <input
                        {...register('department')}
                        placeholder="CSE / IT"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.department && <p className="text-xs text-rose-600 mt-1">{errors.department.message}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Year *</label>
                      <select
                        {...register('yearOfStudy')}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select</option>
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="Final Year">Final Year</option>
                        <option value="Graduate">Graduate</option>
                      </select>
                      {errors.yearOfStudy && <p className="text-xs text-rose-600 mt-1">{errors.yearOfStudy.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Interested Course *</label>
                    <select
                      {...register('courseId')}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.durationDays} Days — {c.trainingMode})
                        </option>
                      ))}
                    </select>
                    {errors.courseId && <p className="text-xs text-rose-600 mt-1">{errors.courseId.message}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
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
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Our Internship Programs</h2>
          <p className="text-sm text-slate-500 mt-2">
            Structured 30-day online training programs designed for college students and fresh graduates.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {courses.map((course, idx) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 p-7 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    {idx === 0 ? <Code2 className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                    {course.durationDays} Days • {course.trainingMode}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{course.name}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{course.description}</p>

                <ul className="mt-5 space-y-2.5">
                  {course.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Program Fee</div>
                  <div className="text-xl font-bold text-slate-900">₹{course.currentFee.toLocaleString('en-IN')}</div>
                </div>
                <button
                  onClick={() => selectCourseForEnquiry(course.id)}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
                >
                  Enquire Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-slate-50 border-t border-slate-100 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid sm:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200/80">
            <Video className="w-6 h-6 text-blue-600 mb-3" />
            <h3 className="font-semibold text-slate-900">Live Google Meet Sessions</h3>
            <p className="text-sm text-slate-600 mt-1">
              Interactive online training directly with experienced industry trainers.
            </p>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200/80">
            <Briefcase className="w-6 h-6 text-blue-600 mb-3" />
            <h3 className="font-semibold text-slate-900">Official Offer Letter</h3>
            <p className="text-sm text-slate-600 mt-1">
              Receive a verified Internship Offer Letter immediately upon registration approval.
            </p>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200/80">
            <Award className="w-6 h-6 text-blue-600 mb-3" />
            <h3 className="font-semibold text-slate-900">Completion Certificate</h3>
            <p className="text-sm text-slate-600 mt-1">
              Earn a verifiable Senseapp Technology Internship Completion Certificate.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between gap-6 text-sm text-slate-600">
          <div>
            <div className="font-bold text-slate-900">{branding?.companyName || 'Senseapp Technology Pvt. Ltd.'}</div>
            <div className="flex items-center gap-2 mt-2">
              <MapPin className="w-4 h-4 text-slate-400" /> {branding?.officeAddress || 'Chennai, Tamil Nadu, India'}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400" /> {branding?.officialEmail || 'admin@senseapp.in'}
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-400" /> {branding?.contactNumber || '8807282628'}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
