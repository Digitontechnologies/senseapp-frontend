import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Download, Send, Loader2, Trash2, Eye, Calendar } from 'lucide-react';
import { api, API_BASE_URL, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { FilterBar } from '../../components/ui/FilterBar';
import { useToast } from '../../context/ToastContext';

interface RecommendationItem {
  id: string;
  status: string;
  remarks?: string | null;
  recommendedAt: string;
  trainer: { name: string };
  student: {
    studentCode: string;
    confirmationDate?: string;
    trainingStartedAt?: string | null;
    trainingCompletedAt?: string | null;
    registration: { fullName: string; email: string };
    course: { name: string; durationDays?: number };
    batch?: { startDate?: string; endDate?: string } | null;
  };
  certificate?: {
    id: string;
    certificateCode: string;
    emailStatus: string;
    startDate?: string;
    endDate?: string;
  } | null;
}

function toDateInput(d?: string | Date | null): string {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toISOString().slice(0, 10);
}

export function AdminCertificatesPage() {
  const { showSuccess, showError } = useToast();
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTargetRec, setDeleteTargetRec] = useState<RecommendationItem | null>(null);
  const [dateModalRec, setDateModalRec] = useState<RecommendationItem | null>(null);
  const [joiningDate, setJoiningDate] = useState('');
  const [exitingDate, setExitingDate] = useState('');
  const [previewRec, setPreviewRec] = useState<RecommendationItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const courseOptions = useMemo(
    () => Array.from(new Set(recommendations.map((r) => r.student.course.name))).sort(),
    [recommendations]
  );

  const filteredRecommendations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recommendations.filter((rec) => {
      if (courseFilter && rec.student.course.name !== courseFilter) return false;
      if (statusFilter) {
        if (statusFilter === 'EMAIL_SENT' && rec.certificate?.emailStatus !== 'SENT') return false;
        if (statusFilter === 'EMAIL_PENDING' && rec.certificate?.emailStatus === 'SENT') return false;
        if (['PENDING', 'APPROVED', 'REJECTED'].includes(statusFilter) && rec.status !== statusFilter) return false;
      }
      if (q) {
        const hay = `${rec.student.registration.fullName} ${rec.student.registration.email} ${rec.student.studentCode} ${rec.student.course.name} ${rec.trainer.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recommendations, search, courseFilter, statusFilter]);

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

  const handleSendCertificate = async (certId: string) => {
    setSendingId(certId);
    try {
      const res = await api.post(`/certificates/${certId}/send`);
      const emailStatus = res.data?.certificate?.emailStatus;
      if (emailStatus === 'SENT') {
        showSuccess('Certificate emailed to student successfully!');
      } else {
        showError('Certificate email could not be delivered. Check SMTP settings.');
      }
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setSendingId(null);
    }
  };

  const getDefaultDates = (rec: RecommendationItem) => {
    const startRaw =
      rec.certificate?.startDate ||
      rec.student.batch?.startDate ||
      rec.student.trainingStartedAt ||
      rec.student.confirmationDate ||
      new Date().toISOString();
    const startDt = new Date(startRaw);
    const rawEnd =
      rec.certificate?.endDate ||
      rec.student.batch?.endDate ||
      rec.student.trainingCompletedAt ||
      new Date().toISOString();
    let endDt = new Date(rawEnd);
    if (endDt.toDateString() === startDt.toDateString()) {
      const days = Math.max((rec.student.course.durationDays || 30) - 1, 1);
      endDt = new Date(startDt.getTime() + days * 86400000);
    }
    return { startDt, endDt };
  };

  const openDateModal = (rec: RecommendationItem) => {
    const { startDt, endDt } = getDefaultDates(rec);
    setJoiningDate(toDateInput(startDt));
    setExitingDate(toDateInput(endDt));
    setDateModalRec(rec);
  };

  const handleDateModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateModalRec) return;
    setGeneratingId(dateModalRec.id);
    try {
      await api.post(`/certificates/recommendations/${dateModalRec.id}/generate`, {
        startDate: joiningDate || undefined,
        endDate: exitingDate || undefined,
      });
      showSuccess('Certificate approved & PDF generated! Click Preview to verify, then Send.');
      setDateModalRec(null);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setGeneratingId(null);
    }
  };

  const closePreviewModal = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewRec(null);
  };

  const openPreviewModal = async (rec: RecommendationItem) => {
    if (!rec.certificate) return;
    setPreviewRec(rec);
    setPreviewLoading(true);
    try {
      const token = localStorage.getItem('senseapp_token');
      const res = await fetch(`${API_BASE_URL}/certificates/${rec.certificate.id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load certificate preview');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err) {
      showError(getErrorMessage(err));
      setPreviewRec(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetRec) return;
    setDeletingId(deleteTargetRec.id);
    try {
      await api.delete(`/certificates/recommendations/${deleteTargetRec.id}`);
      showSuccess('Certificate record deleted.');
      setDeleteTargetRec(null);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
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

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search student, trainer, course, ID..."
        courseValue={courseFilter}
        onCourseChange={setCourseFilter}
        courses={courseOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: '', label: 'All Statuses' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'EMAIL_SENT', label: 'Email Sent' },
          { value: 'EMAIL_PENDING', label: 'Email Pending' },
        ]}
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
                <th className="px-4 py-3.5 whitespace-nowrap">Email Status</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRecommendations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    {recommendations.length === 0
                      ? 'No certificate recommendations submitted yet.'
                      : 'No matching certificate records found.'}
                  </td>
                </tr>
              ) : (
                filteredRecommendations.map((rec) => {
                  const initials = (rec.student.registration.fullName || 'ST')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  const { startDt, endDt } = getDefaultDates(rec);
                  const dateRangeLabel = `${startDt.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })} → ${endDt.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}`;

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
                      <td className="px-4 py-3.5">
                        <div className="text-[13px] font-medium text-slate-800">{rec.student.course.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{dateRangeLabel}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[13px] font-medium text-slate-800">{rec.trainer.name}</div>
                        <div className="text-xs text-slate-500 truncate max-w-xs">
                          {rec.certificate?.emailStatus === 'SENT'
                            ? 'Certificate approved and emailed to student.'
                            : rec.status === 'APPROVED' && rec.certificate
                            ? 'Certificate generated — ready to preview & send.'
                            : rec.status === 'REJECTED'
                            ? 'Certificate recommendation rejected.'
                            : rec.remarks || 'Training completed — ready for certificate generation.'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        {rec.certificate ? (
                          <StatusBadge status={rec.certificate.emailStatus} />
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                        {rec.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleReview(rec.id, 'REJECTED')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 text-xs font-medium transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                            <button
                              onClick={() => openDateModal(rec)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/30 text-[#C6F432] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Generate
                            </button>
                          </>
                        )}
                        {!rec.certificate && rec.status !== 'PENDING' && (
                          <button
                            onClick={() => openDateModal(rec)}
                            disabled={generatingId === rec.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/35 text-[#C6F432] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Generate PDF
                          </button>
                        )}
                        {rec.certificate && (
                          <>
                            <button
                              onClick={() => openPreviewModal(rec)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                              title="Preview Certificate PDF"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview
                            </button>
                            <button
                              onClick={() => handleSendCertificate(rec.certificate!.id)}
                              disabled={sendingId === rec.certificate.id}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                                rec.certificate.emailStatus === 'SENT'
                                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200'
                                  : 'bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/35 text-[#C6F432]'
                              }`}
                            >
                              {sendingId === rec.certificate.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              <span>{rec.certificate.emailStatus === 'SENT' ? 'Resend' : 'Send'}</span>
                            </button>
                            <button
                              onClick={() => downloadCertificate(rec.certificate!.id, rec.certificate!.certificateCode)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" /> Download PDF
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setDeleteTargetRec(rec)}
                          disabled={deletingId === rec.id}
                          title="Delete Certificate"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-400 transition-colors cursor-pointer disabled:opacity-60 align-middle"
                        >
                          {deletingId === rec.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(dateModalRec)}
        onClose={() => setDateModalRec(null)}
        title={dateModalRec?.certificate ? 'Edit Dates & Regenerate PDF' : 'Verify Dates & Generate Certificate'}
        maxWidth="max-w-md"
      >
        {dateModalRec && (
          <form onSubmit={handleDateModalSubmit} className="space-y-4">
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-2.5 text-xs text-slate-300">
              <div className="font-semibold text-white">{dateModalRec.student.registration.fullName}</div>
              <div className="text-slate-400 mt-0.5">{dateModalRec.student.course.name}</div>
              <div className="text-[11px] text-[#C6F432] mt-1">
                Verify Joining &amp; Exiting Dates to generate the PDF. You can preview it before clicking Send.
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Joining Date *</label>
                <input
                  type="date"
                  required
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318] text-white px-3 py-2 text-sm focus:outline-none focus:border-[#C6F432]/60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Exiting Date *</label>
                <input
                  type="date"
                  required
                  value={exitingDate}
                  onChange={(e) => setExitingDate(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318] text-white px-3 py-2 text-sm focus:outline-none focus:border-[#C6F432]/60"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDateModalRec(null)}
                className="px-4 py-2 rounded-xl border border-white/[0.1] text-xs font-medium text-slate-300 hover:bg-white/[0.05] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={generatingId === dateModalRec.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {generatingId === dateModalRec.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{dateModalRec.certificate ? 'Update & Regenerate' : 'Approve & Generate'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(previewRec)}
        onClose={closePreviewModal}
        title={previewRec ? `Certificate Preview — ${previewRec.student.registration.fullName}` : 'Certificate Preview'}
        maxWidth="max-w-3xl"
      >
        {previewRec && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-[#0F1318] h-[65vh] flex items-center justify-center">
              {previewLoading ? (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#C6F432]" />
                  <span>Loading certificate preview...</span>
                </div>
              ) : previewUrl ? (
                <iframe
                  src={`${previewUrl}#toolbar=0`}
                  title="Certificate PDF Preview"
                  className="w-full h-full border-0"
                />
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = previewRec;
                  closePreviewModal();
                  openDateModal(target);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/[0.1] text-xs font-medium text-slate-200 hover:bg-white/[0.06] cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" /> Edit Dates
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closePreviewModal}
                  className="px-4 py-2 rounded-xl border border-white/[0.1] text-xs font-medium text-slate-300 hover:bg-white/[0.05] cursor-pointer"
                >
                  Close
                </button>
                {previewRec.certificate && (
                  <button
                    type="button"
                    disabled={sendingId === previewRec.certificate.id}
                    onClick={async () => {
                      await handleSendCertificate(previewRec.certificate!.id);
                      closePreviewModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {sendingId === previewRec.certificate.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{previewRec.certificate.emailStatus === 'SENT' ? 'Resend to Student' : 'Send to Student'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTargetRec)}
        onClose={() => setDeleteTargetRec(null)}
        title="Delete Certificate"
        maxWidth="max-w-md"
      >
        {deleteTargetRec && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-rose-500/10 border border-rose-500/25 p-3.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to delete the certificate record for{' '}
                <strong className="text-white">{deleteTargetRec.student.registration.fullName}</strong> (
                <span className="text-slate-400">{deleteTargetRec.student.course.name}</span>)? This will also remove
                the generated PDF file.
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTargetRec(null)}
                className="px-4 py-2 rounded-xl border border-white/[0.1] text-xs font-medium text-slate-300 hover:bg-white/[0.05] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === deleteTargetRec.id}
                onClick={confirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deletingId === deleteTargetRec.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Certificate</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
