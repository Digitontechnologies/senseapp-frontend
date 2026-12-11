import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, UserPlus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { FilterBar } from '../../components/ui/FilterBar';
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
  trainingStatus?: string;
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
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const courseOptions = useMemo(
    () => Array.from(new Set([...courses.map((c) => c.name), ...batches.map((b) => b.course.name)])).sort(),
    [courses, batches]
  );

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (courseFilter && b.course.name !== courseFilter) return false;
      if (statusFilter && b.status !== statusFilter) return false;
      if (q) {
        const studentNames = b.students.map((s) => `${s.registration.fullName} ${s.registration.email}`).join(' ');
        const hay = `${b.name} ${b.batchCode} ${b.course.name} ${b.trainer.name} ${studentNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [batches, search, courseFilter, statusFilter]);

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
            className="inline-flex items-center gap-2 bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold px-4 py-2.5 rounded-xl shadow-[0_6px_20px_rgba(198,244,50,0.25)] transition-colors"
          >
            <Plus className="w-4 h-4" /> Create Batch
          </button>
        }
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search batch, trainer, course, student..."
        courseValue={courseFilter}
        onCourseChange={setCourseFilter}
        courses={courseOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { value: '', label: 'All Statuses' },
          { value: 'UPCOMING', label: 'Upcoming' },
          { value: 'ACTIVE', label: 'Active' },
          { value: 'COMPLETED', label: 'Completed' },
          { value: 'CANCELLED', label: 'Cancelled' },
        ]}
      />

      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Name &amp; Course</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Trainer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Dates</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Students</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    {batches.length === 0 ? 'No batches created yet.' : 'No matching batches found.'}
                  </td>
                </tr>
              ) : (
                filteredBatches.map((b) => {
                  const trainerInitials = (b.trainer.name || 'TR')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={b.id} className="transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[13px] text-slate-900">{b.name}</div>
                        <div className="text-xs text-slate-500">{b.course.name}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[10px] flex items-center justify-center shrink-0">
                            {trainerInitials}
                          </span>
                          <span className="text-[13px] font-medium text-slate-800 whitespace-nowrap">
                            {b.trainer.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                        {new Date(b.startDate).toLocaleDateString('en-IN')} – {new Date(b.endDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{b.students.length}</td>
                      <td className="px-4 py-3.5">
                        <CustomSelect
                          size="sm"
                          value={b.status}
                          onChange={(val) => updateBatchStatus(b.id, val)}
                          options={[
                            { value: 'UPCOMING', label: 'Upcoming' },
                            { value: 'ACTIVE', label: 'Active' },
                            { value: 'COMPLETED', label: 'Completed' },
                            { value: 'CANCELLED', label: 'Cancelled' },
                          ]}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setManageBatch(b)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Students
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
              <CustomSelect
                value={form.courseId}
                onChange={(val) => setForm({ ...form, courseId: val })}
                options={courses.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Trainer *</label>
              <CustomSelect
                value={form.trainerId}
                onChange={(val) => {
                  const t = trainers.find((tr) => tr.id === val);
                  setForm({ ...form, trainerId: val, meetLink: t?.meetLink || form.meetLink });
                }}
                options={trainers.map((t) => ({ value: t.id, label: t.name }))}
              />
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
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
            >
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
              <CustomSelect
                className="flex-1"
                value={selectedStudentId}
                onChange={setSelectedStudentId}
                placeholder="Select confirmed student to add..."
                options={[
                  { value: '', label: 'Select confirmed student to add...' },
                  ...students
                    .filter(
                      (s) =>
                        s.batch?.id !== manageBatch.id &&
                        s.trainingStatus !== 'COMPLETED' &&
                        s.trainingStatus !== 'DROPPED'
                    )
                    .map((s) => ({
                      value: s.id,
                      label: `${s.studentCode} — ${s.registration.fullName}`,
                    })),
                ]}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
              >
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
