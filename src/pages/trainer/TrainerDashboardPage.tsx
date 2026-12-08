import { useCallback, useEffect, useState } from 'react';
import { Video, Users, Layers, Award, ExternalLink } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatCard, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { useToast } from '../../context/ToastContext';

interface TrainerDashboardResponse {
  trainer: {
    id: string;
    name: string;
    email: string;
    specialization?: string;
    meetLink: string;
    batches: Array<{
      id: string;
      batchCode: string;
      name: string;
      startDate: string;
      endDate: string;
      meetLink: string;
      status: string;
      course: { name: string; durationDays: number };
      _count: { students: number };
    }>;
    students: Array<{
      id: string;
      studentCode: string;
      trainingStatus: 'NOT_STARTED' | 'ONGOING' | 'COMPLETED';
      course: { name: string; durationDays: number; trainingMode: string };
      batch?: { name: string; startDate: string; endDate: string } | null;
      registration: {
        fullName: string;
        email: string;
        phone: string;
        collegeName: string;
        degree: string;
        department: string;
        yearOfStudy: string;
      };
      certificateRecommendation?: { id: string; status: string } | null;
      certificate?: { id: string; certificateCode: string } | null;
    }>;
  };
}

export function TrainerDashboardPage() {
  const { showSuccess, showError } = useToast();
  const [data, setData] = useState<TrainerDashboardResponse['trainer'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [recommendStudentId, setRecommendStudentId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/trainers/me/dashboard');
      setData(res.data.trainer);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const updateTrainingStatus = async (studentId: string, trainingStatus: string) => {
    try {
      await api.patch(`/students/${studentId}/training-status`, { trainingStatus });
      showSuccess('Training status updated');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const submitRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recommendStudentId) return;
    try {
      await api.post('/certificates/recommend', { studentId: recommendStudentId, remarks });
      showSuccess('Certificate recommendation submitted to Admin');
      setRecommendStudentId(null);
      setRemarks('');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${data.name}`}
        subtitle={`${data.specialization || 'Internship Trainer'} • 30-Day Online Training Portal`}
        action={
          <a
            href={data.meetLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Video className="w-4 h-4" /> Open My Google Meet <ExternalLink className="w-3.5 h-3.5" />
          </a>
        }
      />

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Assigned Students" value={data.students.length} icon={<Users className="w-4 h-4" />} />
        <StatCard label="Assigned Batches" value={data.batches.length} icon={<Layers className="w-4 h-4" />} />
        <StatCard
          label="Completed Training"
          value={data.students.filter((s) => s.trainingStatus === 'COMPLETED').length}
          icon={<Award className="w-4 h-4" />}
        />
      </div>

      {/* Batches */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Assigned Batches</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Batch Code</th>
                <th className="px-5 py-3">Batch Name</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Meet Link</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                    No batches assigned yet.
                  </td>
                </tr>
              ) : (
                data.batches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{b.batchCode}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{b.name}</td>
                    <td className="px-5 py-3.5 text-slate-700">{b.course.name}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {new Date(b.startDate).toLocaleDateString('en-IN')} – {new Date(b.endDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">{b._count.students}</td>
                    <td className="px-5 py-3.5">
                      <a href={b.meetLink} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs font-medium">
                        Join Meet
                      </a>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assigned Students */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Assigned Students</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Student ID</th>
                <th className="px-5 py-3">Student Details</th>
                <th className="px-5 py-3">Course / Batch</th>
                <th className="px-5 py-3">Training Status</th>
                <th className="px-5 py-3">Certificate Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No students assigned yet.
                  </td>
                </tr>
              ) : (
                data.students.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{s.studentCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{s.registration.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {s.registration.email} • {s.registration.collegeName}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800 font-medium">{s.course.name}</div>
                      <div className="text-xs text-slate-500">{s.batch?.name || 'No Batch Assigned'}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <CustomSelect
                        size="sm"
                        value={s.trainingStatus}
                        onChange={(val) => updateTrainingStatus(s.id, val)}
                        options={[
                          { value: 'NOT_STARTED', label: 'Not Started' },
                          { value: 'ONGOING', label: 'Ongoing' },
                          { value: 'COMPLETED', label: 'Completed' },
                        ]}
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      {s.certificate ? (
                        <StatusBadge status="APPROVED" />
                      ) : s.certificateRecommendation ? (
                        <StatusBadge status={s.certificateRecommendation.status} />
                      ) : (
                        <span className="text-xs text-slate-400">Not Recommended</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {s.trainingStatus === 'COMPLETED' && !s.certificateRecommendation && (
                        <button
                          onClick={() => setRecommendStudentId(s.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg"
                        >
                          Recommend Certificate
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

      <Modal
        open={Boolean(recommendStudentId)}
        onClose={() => setRecommendStudentId(null)}
        title="Recommend Student for Certificate"
      >
        <form onSubmit={submitRecommendation} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Trainer Remarks</label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Student completed all 30 days of online training successfully."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRecommendStudentId(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              Submit Recommendation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
