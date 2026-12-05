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

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Recommended By</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Certificate ID</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recommendations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No certificate recommendations submitted yet.
                  </td>
                </tr>
              ) : (
                recommendations.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{rec.student.registration.fullName}</div>
                      <div className="text-xs text-slate-500 font-mono">{rec.student.studentCode}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{rec.student.course.name}</td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{rec.trainer.name}</div>
                      {rec.remarks && <div className="text-xs text-slate-500 truncate max-w-xs">{rec.remarks}</div>}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      {rec.certificate ? (
                        <div className="space-y-1">
                          <div className="font-mono text-xs font-semibold text-blue-700">{rec.certificate.certificateCode}</div>
                          <StatusBadge status={rec.certificate.emailStatus} />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {rec.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleReview(rec.id, 'REJECTED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                          <button
                            onClick={() => handleReview(rec.id, 'APPROVED')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Issue
                          </button>
                        </>
                      )}
                      {rec.certificate && (
                        <button
                          onClick={() => downloadCertificate(rec.certificate!.id, rec.certificate!.certificateCode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                        >
                          <Download className="w-3.5 h-3.5" /> Download PDF
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
