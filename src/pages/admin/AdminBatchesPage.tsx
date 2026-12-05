import { useCallback, useEffect, useState } from 'react';
import { Plus, UserPlus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface BatchItem {
  id: string;
  batchCode: string;
  name: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  meetLink: string;
  status: string;
  course: { id: string; name: string };
  trainer: { id: string; name: string };
  students: Array<{
    id: string;
    studentCode: string;
    registration: { fullName: string; email: string };
  }>;
}

interface TrainerOption {
  id: string;
  name: string;
  meetLink: string;
}

interface StudentOption {
  id: string;
  studentCode: string;
  batch?: { id: string } | null;
  registration: { fullName: string };
}

export function AdminBatchesPage() {
  const { showSuccess, showError } = useToast();
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<TrainerOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [manageBatch, setManageBatch] = useState<BatchItem | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [form, setForm] = useState({
    name: '',
    courseId: '',
    trainerId: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    meetLink: '',
    description: '',
    status: 'UPCOMING',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes, tRes, sRes] = await Promise.all([
        api.get('/batches'),
        api.get('/courses'),
        api.get('/trainers'),
        api.get('/students'),
      ]);
      setBatches(bRes.data.batches || []);
      setCourses(cRes.data.courses || []);
      setTrainers(tRes.data.trainers || []);
      setStudents(sRes.data.students || []);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/batches', { ...form, durationDays: 30 });
      showSuccess('Batch created manually');
      setCreateOpen(false);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const updateBatchStatus = async (id: string, status: string) => {
    try {
      await api.put(`/batches/${id}`, { status });
      showSuccess('Batch status updated');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageBatch || !selectedStudentId) return;
    try {
      await api.post(`/batches/${manageBatch.id}/students`, { studentId: selectedStudentId });
      showSuccess('Student added to batch');
      setSelectedStudentId('');
      setManageBatch(null);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleRemoveStudent = async (batchId: string, studentId: string) => {
    try {
      await api.delete(`/batches/${batchId}/students/${studentId}`);
      showSuccess('Student removed from batch');
      setManageBatch(null);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch Management"
        subtitle="Manually create and manage 30-day online training batches and student allocations."
        action={
          <button
            onClick={() => {
              const t = trainers[0];
              setForm({
                ...form,
                courseId: courses[0]?.id || '',
                trainerId: t?.id || '',
                meetLink: t?.meetLink || '',
              });
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" /> Create Batch
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Batch Code</th>
                <th className="px-5 py-3">Name & Course</th>
                <th className="px-5 py-3">Trainer</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No batches created yet.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{b.batchCode}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{b.name}</div>
                      <div className="text-xs text-slate-500">{b.course.name}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{b.trainer.name}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {new Date(b.startDate).toLocaleDateString('en-IN')} – {new Date(b.endDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{b.students.length}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={b.status}
                        onChange={(e) => updateBatchStatus(b.id, e.target.value)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="UPCOMING">Upcoming</option>
                        <option value="ACTIVE">Active</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setManageBatch(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Students
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Batch Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Batch">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Batch Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Java Batch - May 2026"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course *</label>
              <select
                required
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Trainer *</label>
              <select
                required
                value={form.trainerId}
                onChange={(e) => {
                  const t = trainers.find((tr) => tr.id === e.target.value);
                  setForm({ ...form, trainerId: e.target.value, meetLink: t?.meetLink || form.meetLink });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date *</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Google Meet Link *</label>
            <input
              type="url"
              required
              value={form.meetLink}
              onChange={(e) => setForm({ ...form, meetLink: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              Create Batch
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Batch Students Modal */}
      <Modal open={Boolean(manageBatch)} onClose={() => setManageBatch(null)} title={`Batch Students: ${manageBatch?.name}`}>
        {manageBatch && (
          <div className="space-y-5">
            <form onSubmit={handleAddStudent} className="flex gap-2">
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Select confirmed student to add...</option>
                {students
                  .filter((s) => s.batch?.id !== manageBatch.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentCode} — {s.registration.fullName}
                    </option>
                  ))}
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
                Add
              </button>
            </form>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase text-slate-500">Enrolled Students ({manageBatch.students.length})</h4>
              {manageBatch.students.map((st) => (
                <div key={st.id} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-sm">
                  <div>
                    <span className="font-mono text-xs text-blue-700 mr-2">{st.studentCode}</span>
                    <span className="font-medium">{st.registration.fullName}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveStudent(manageBatch.id, st.id)}
                    className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
