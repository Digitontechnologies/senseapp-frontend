import { useCallback, useEffect, useState } from 'react';
import { UserCheck, History } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface StudentItem {
  id: string;
  studentCode: string;
  trainingStatus: string;
  confirmationDate: string;
  registration: { fullName: string; email: string; phone: string; collegeName: string };
  course: { id: string; name: string };
  trainer?: { id: string; name: string; meetLink: string } | null;
  batch?: { id: string; batchCode: string; name: string } | null;
  trainerAssignmentHistory?: Array<{
    id: string;
    previousTrainer?: { name: string } | null;
    newTrainer: { name: string };
    note?: string | null;
    createdAt: string;
  }>;
}

interface TrainerOption {
  id: string;
  name: string;
  meetLink: string;
  isActive: boolean;
}

export function AdminStudentsPage() {
  const { showSuccess, showError } = useToast();
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [trainers, setTrainers] = useState<TrainerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignTarget, setAssignTarget] = useState<StudentItem | null>(null);
  const [trainerId, setTrainerId] = useState('');
  const [note, setNote] = useState('');
  const [historyTarget, setHistoryTarget] = useState<StudentItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, tRes] = await Promise.all([api.get('/students'), api.get('/trainers')]);
      setStudents(sRes.data.students || []);
      setTrainers(tRes.data.trainers || []);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssignTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !trainerId) return;
    try {
      await api.patch(`/students/${assignTarget.id}/assign-trainer`, { trainerId, note });
      showSuccess('Trainer assigned and student notified with Google Meet link');
      setAssignTarget(null);
      setNote('');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleTrainingStatus = async (studentId: string, trainingStatus: string) => {
    try {
      await api.patch(`/students/${studentId}/training-status`, { trainingStatus });
      showSuccess('Training status updated');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Confirmed Students"
        subtitle="Manage confirmed students, trainer allocations, and 30-day online training progress."
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Student ID</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Assigned Trainer</th>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">Training Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No confirmed students yet.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{s.studentCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{s.registration.fullName}</div>
                      <div className="text-xs text-slate-500">{s.registration.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{s.course.name}</td>
                    <td className="px-5 py-3.5">
                      {s.trainer ? (
                        <div>
                          <div className="font-medium text-slate-900">{s.trainer.name}</div>
                          <div className="text-xs text-blue-600 truncate max-w-[180px]">{s.trainer.meetLink}</div>
                        </div>
                      ) : (
                        <StatusBadge status="NOT_STARTED" />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{s.batch ? s.batch.name : 'Unassigned'}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={s.trainingStatus}
                        onChange={(e) => handleTrainingStatus(s.id, e.target.value)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="NOT_STARTED">Not Started</option>
                        <option value="ONGOING">Ongoing</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setAssignTarget(s);
                          setTrainerId(s.trainer?.id || trainers[0]?.id || '');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> {s.trainer ? 'Change Trainer' : 'Assign Trainer'}
                      </button>
                      <button
                        onClick={() => setHistoryTarget(s)}
                        className="inline-flex items-center p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        title="Assignment History"
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title="Assign / Change Trainer">
        <form onSubmit={handleAssignTrainer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Trainer *</label>
            <select
              required
              value={trainerId}
              onChange={(e) => setTrainerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {trainers
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assignment Note</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              Assign & Email Student
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title="Trainer Assignment History">
        <div className="space-y-3">
          {!historyTarget?.trainerAssignmentHistory?.length ? (
            <p className="text-sm text-slate-500">No trainer assignment history recorded.</p>
          ) : (
            historyTarget.trainerAssignmentHistory.map((h) => (
              <div key={h.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div className="font-semibold text-slate-900">
                  {h.previousTrainer ? `${h.previousTrainer.name} → ` : ''}
                  {h.newTrainer.name}
                </div>
                {h.note && <div className="text-slate-600">{h.note}</div>}
                <div className="text-slate-400">{new Date(h.createdAt).toLocaleString('en-IN')}</div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
