import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen, PageHeader, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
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

  const visibleColumns = (report?.columns || []).filter((col) => col.key !== 'leadCode');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate and export all 10 operational and financial reports."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportFile('xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-slate-200 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C6F432]" /> Export Excel
            </button>
            <button
              onClick={() => exportFile('pdf')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold shadow-[0_6px_20px_rgba(198,244,50,0.25)] transition-colors"
            >
              <Download className="w-4 h-4" /> Export PDF
            </button>
          </div>
        }
      />

      <div className="dark-glass-card rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <CustomSelect
          className="lg:col-span-2"
          value={reportType}
          onChange={setReportType}
          buttonClassName="font-medium"
          options={REPORT_TYPES.map((r) => ({ value: r.key, label: r.label }))}
        />

        <CustomSelect
          value={preset}
          onChange={setPreset}
          options={[
            { value: '', label: 'All Time / Custom' },
            { value: 'today', label: 'Today' },
            { value: 'yesterday', label: 'Yesterday' },
            { value: 'week', label: 'This Week' },
            { value: 'month', label: 'This Month' },
          ]}
        />

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setPreset('');
            setStartDate(e.target.value);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />

        <CustomSelect
          value={courseId}
          onChange={setCourseId}
          options={[
            { value: '', label: 'All Courses' },
            ...courses.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />

        <CustomSelect
          value={trainerId}
          onChange={setTrainerId}
          options={[
            { value: '', label: 'All Trainers' },
            ...trainers.map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
      </div>

      {loading ? (
        <LoadingScreen />
      ) : (
        <div className="dark-glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#C6F432] shadow-[0_0_8px_#C6F432]" />
              <h3 className="text-sm font-semibold text-slate-900">{report?.title}</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#C6F432]/12 border border-[#C6F432]/25 text-[#C6F432] text-[11px] font-semibold">
              {report?.rows.length || 0} records
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] uppercase tracking-wider">
                <tr>
                  {visibleColumns.map((col) => (
                    <th key={col.key} className="px-4 py-3.5 whitespace-nowrap">
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {!report?.rows.length ? (
                  <tr>
                    <td colSpan={visibleColumns.length || 1} className="px-6 py-10 text-center text-slate-400">
                      No matching records found for selected filters.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row, idx) => (
                    <tr key={idx} className="transition-colors">
                      {visibleColumns.map((col) => {
                        const raw = row[col.key];
                        const val = raw === null || raw === undefined || raw === '' ? '-' : String(raw);
                        const k = col.key.toLowerCase();

                        if ((k === 'status' || k === 'emailstatus') && val !== '-') {
                          return (
                            <td key={col.key} className="px-4 py-3.5">
                              <StatusBadge status={val} />
                            </td>
                          );
                        }

                        if (k.includes('code') || k.endsWith('id')) {
                          return (
                            <td key={col.key} className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-[#C6F432]">
                              {val}
                            </td>
                          );
                        }

                        if (k === 'source' && val !== '-') {
                          return (
                            <td key={col.key} className="px-4 py-3.5">
                              <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-white/[0.05] border border-white/[0.08] text-slate-300">
                                {val}
                              </span>
                            </td>
                          );
                        }

                        if (k.includes('date') || k.includes('created')) {
                          return (
                            <td key={col.key} className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                              {val}
                            </td>
                          );
                        }

                        return (
                          <td key={col.key} className="px-4 py-3.5 text-[13px] text-slate-800">
                            {val}
                          </td>
                        );
                      })}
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
