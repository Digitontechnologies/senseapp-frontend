import { useCallback, useEffect, useState } from 'react';
import { UserCheck, History } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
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

      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Course</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Assigned Trainer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Batch</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Training Status</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No confirmed students yet.
                  </td>
                </tr>
              ) : (
                students.map((s) => {
                  const initials = (s.registration.fullName || 'ST')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={s.id} className="transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {initials}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[13px] text-slate-900 truncate">
                              {s.registration.fullName}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{s.registration.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] font-medium text-slate-800">{s.course.name}</td>
                      <td className="px-4 py-3.5">
                        {s.trainer ? (
                          <div>
                            <div className="font-medium text-[13px] text-slate-900">{s.trainer.name}</div>
                            <div className="text-xs text-[#C6F432] truncate max-w-[180px]">{s.trainer.meetLink}</div>
                          </div>
                        ) : (
                          <StatusBadge status="NOT_STARTED" />
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {s.batch ? s.batch.name : 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5">
                        <CustomSelect
                          size="sm"
                          value={s.trainingStatus}
                          onChange={(val) => handleTrainingStatus(s.id, val)}
                          options={[
                            { value: 'NOT_STARTED', label: 'Not Started' },
                            { value: 'ONGOING', label: 'Ongoing' },
                            { value: 'COMPLETED', label: 'Completed' },
                          ]}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setAssignTarget(s);
                            setTrainerId(s.trainer?.id || trainers[0]?.id || '');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6F432]/15 hover:bg-[#C6F432]/25 border border-[#C6F432]/30 text-[#C6F432] text-xs font-semibold transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> {s.trainer ? 'Change Trainer' : 'Assign Trainer'}
                        </button>
                        <button
                          onClick={() => setHistoryTarget(s)}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-slate-300 transition-colors"
                          title="Assignment History"
                        >
                          <History className="w-3.5 h-3.5" />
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

      <Modal open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title="Assign / Change Trainer">
        <form onSubmit={handleAssignTrainer} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Trainer *</label>
            <CustomSelect
              value={trainerId}
              onChange={setTrainerId}
              options={trainers
                .filter((t) => t.isActive)
                .map((t) => ({ value: t.id, label: t.name }))}
            />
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
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
            >
              Assign &amp; Email Student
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
