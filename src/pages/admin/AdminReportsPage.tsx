import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen, PageHeader } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

const REPORT_TYPES = [
  { key: 'daily-new-leads', label: 'Daily New Leads Report' },
  { key: 'telecaller-followup', label: 'Telecaller Follow-up Report' },
  { key: 'course-enquiry', label: 'Course-wise Enquiry Report' },
  { key: 'registration-conversion', label: 'Registration Conversion Report' },
  { key: 'payment-collection', label: 'Payment Collection Report' },
  { key: 'pending-payment', label: 'Pending Payment Report' },
  { key: 'trainer-students', label: 'Trainer-wise Student Report' },
  { key: 'batch-students', label: 'Batch-wise Student Report' },
  { key: 'certificates-issued', label: 'Certificate Issued Report' },
  { key: 'monthly-revenue', label: 'Monthly Revenue Report' },
];

interface ReportResult {
  title: string;
  columns: Array<{ key: string; header: string }>;
  rows: Array<Record<string, string | number>>;
}

export function AdminReportsPage() {
  const { showError } = useToast();
  const [reportType, setReportType] = useState('daily-new-leads');
  const [preset, setPreset] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [courseId, setCourseId] = useState('');
  const [trainerId, setTrainerId] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<Array<{ id: string; name: string }>>([]);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/courses'), api.get('/trainers')])
      .then(([cRes, tRes]) => {
        setCourses(cRes.data.courses || []);
        setTrainers(tRes.data.trainers || []);
      })
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/${reportType}`, {
        params: { preset, startDate, endDate, courseId, trainerId },
      });
      setReport(res.data.report);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [reportType, preset, startDate, endDate, courseId, trainerId, showError]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportFile = async (format: 'xlsx' | 'pdf') => {
    try {
      const token = localStorage.getItem('senseapp_token');
      const params = new URLSearchParams({ format });
      if (preset) params.set('preset', preset);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (courseId) params.set('courseId', courseId);
      if (trainerId) params.set('trainerId', trainerId);

      const res = await fetch(`${API_BASE_URL}/reports/${reportType}/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate and export all 10 operational and financial reports."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportFile('xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Export Excel
            </button>
            <button
              onClick={() => exportFile('pdf')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Download className="w-4 h-4" /> Export PDF
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className="lg:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white font-medium"
        >
          {REPORT_TYPES.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>

        <select
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Time / Custom</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setPreset('');
            setStartDate(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          value={trainerId}
          onChange={(e) => setTrainerId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Trainers</option>
          {trainers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingScreen />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">{report?.title}</h3>
            <span className="text-xs text-slate-500">{report?.rows.length || 0} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  {report?.columns.map((col) => (
                    <th key={col.key} className="px-5 py-3">
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!report?.rows.length ? (
                  <tr>
                    <td colSpan={report?.columns.length || 1} className="px-6 py-10 text-center text-slate-400">
                      No matching records found for selected filters.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      {report.columns.map((col) => (
                        <td key={col.key} className="px-5 py-3 text-slate-700">
                          {String(row[col.key] ?? '-')}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
