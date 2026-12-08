import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, XCircle, Download } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage } from '../../api/client';
import { LoadingScreen, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface RecommendationItem {
  id: string;
  status: string;
  remarks?: string | null;
  recommendedAt: string;
  trainer: { name: string };
  student: {
    studentCode: string;
    registration: { fullName: string; email: string };
    course: { name: string };
  };
  certificate?: {
    id: string;
    certificateCode: string;
    emailStatus: string;
  } | null;
}

export function AdminCertificatesPage() {
  const { showSuccess, showError } = useToast();
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/certificates/recommendations');
      setRecommendations(res.data.recommendations || []);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReview = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await api.patch(`/certificates/recommendations/${id}/review`, { decision });
      showSuccess(
        decision === 'APPROVED'
          ? 'Certificate approved, PDF generated, and emailed to student!'
          : 'Certificate recommendation rejected'
      );
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const downloadCertificate = async (certId: string, certCode: string) => {
    try {
      const token = localStorage.getItem('senseapp_token');
      const res = await fetch(`${API_BASE_URL}/certificates/${certId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to download certificate');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${certCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificate Management"
        subtitle="Review trainer recommendations, approve & generate PDF certificates, and track email delivery."
      />

      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Course</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Recommended By</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Certificate ID</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {recommendations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No certificate recommendations submitted yet.
                  </td>
                </tr>
              ) : (
                recommendations.map((rec) => {
                  const initials = (rec.student.registration.fullName || 'ST')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={rec.id} className="transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[13px] text-slate-900 truncate">
                              {rec.student.registration.fullName}
                            </div>
                            <div className="text-xs text-slate-500 font-mono truncate">{rec.student.studentCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] font-medium text-slate-800">{rec.student.course.name}</td>
                      <td className="px-4 py-3.5">
                        <div className="text-[13px] font-medium text-slate-800">{rec.trainer.name}</div>
                        {rec.remarks && <div className="text-xs text-slate-500 truncate max-w-xs">{rec.remarks}</div>}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        {rec.certificate ? (
                          <div className="space-y-1">
                            <div className="font-mono text-xs font-semibold text-[#C6F432] whitespace-nowrap">
                              {rec.certificate.certificateCode}
                            </div>
                            <StatusBadge status={rec.certificate.emailStatus} />
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                        {rec.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleReview(rec.id, 'REJECTED')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 text-xs font-medium transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                            <button
                              onClick={() => handleReview(rec.id, 'APPROVED')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/30 text-[#C6F432] text-xs font-semibold transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Issue
                            </button>
                          </>
                        )}
                        {rec.certificate && (
                          <button
                            onClick={() => downloadCertificate(rec.certificate!.id, rec.certificate!.certificateCode)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" /> Download PDF
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
