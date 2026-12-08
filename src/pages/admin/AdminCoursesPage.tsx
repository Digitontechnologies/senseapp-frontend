import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, History } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { Course } from '../../types';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface FeeHistoryItem {
  id: string;
  previousFee: number;
  newFee: number;
  reason?: string | null;
  createdAt: string;
  changedBy: { name: string; email: string };
}

export function AdminCoursesPage() {
  const { showSuccess, showError } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [historyCourse, setHistoryCourse] = useState<Course | null>(null);
  const [feeHistory, setFeeHistory] = useState<FeeHistoryItem[]>([]);

  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    durationDays: 30,
    trainingMode: 'Online',
    platform: 'Google Meet',
    currentFee: 4999,
    feeChangeReason: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/courses');
      setCourses(res.data.courses || []);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      description: '',
      durationDays: 30,
      trainingMode: 'Online',
      platform: 'Google Meet',
      currentFee: 4999,
      feeChangeReason: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      code: c.code,
      name: c.name,
      description: c.description,
      durationDays: c.durationDays,
      trainingMode: c.trainingMode,
      platform: c.platform,
      currentFee: c.currentFee,
      feeChangeReason: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/courses/${editing.id}`, {
          ...form,
          currentFee: Number(form.currentFee),
          durationDays: Number(form.durationDays),
        });
        showSuccess('Course & fee settings updated (existing registrations retain their fee snapshot)');
      } else {
        await api.post('/courses', {
          ...form,
          currentFee: Number(form.currentFee),
          durationDays: Number(form.durationDays),
        });
        showSuccess('New course created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const toggleCourse = async (id: string) => {
    try {
      await api.patch(`/courses/${id}/toggle`);
      showSuccess('Course status updated');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const openHistory = async (c: Course) => {
    setHistoryCourse(c);
    try {
      const res = await api.get(`/courses/${c.id}/fee-history`);
      setFeeHistory(res.data.history || []);
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course & Fee Settings"
        subtitle="Configure internship courses, descriptions, active status, and course fees."
        action={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold px-4 py-2.5 rounded-xl shadow-[0_6px_20px_rgba(198,244,50,0.25)] transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Course
          </button>
        }
      />

      <div className="grid md:grid-cols-2 gap-5">
        {courses.map((c) => (
          <div key={c.id} className="dark-glass-card relative overflow-hidden rounded-[20px] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#C6F432] mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432]" />
                  <span>{c.code}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">{c.name}</h3>
              </div>
              <StatusBadge status={c.isActive ? 'ACTIVE' : 'CANCELLED'} />
            </div>

            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{c.description}</p>

            {/* Key-Value Specifications Table */}
            <div className="rounded-xl border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]">
              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Current Fee
                </div>
                <div className="px-4 py-2.5 text-[13px] font-bold text-[#C6F432]">
                  ₹{c.currentFee.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Duration &amp; Mode
                </div>
                <div className="px-4 py-2.5 text-[13px] font-medium text-slate-800">
                  {c.durationDays} Days • {c.trainingMode} ({c.platform})
                </div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Pipeline
                </div>
                <div className="px-4 py-2.5 text-[13px] font-semibold text-slate-900">
                  {c._count?.leads || 0} Leads • {c._count?.registrations || 0} Regs • {c._count?.students || 0} Students
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                onClick={() => openHistory(c)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
              >
                <History className="w-3.5 h-3.5" /> Fee History
              </button>
              <button
                onClick={() => openEdit(c)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onClick={() => toggleCourse(c.id)}
                className="px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
              >
                {c.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Course' : 'Add New Course'}>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course Code *</label>
              <input
                required
                disabled={Boolean(editing)}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fee (INR) *</label>
              <input
                type="number"
                required
                min={0}
                value={form.currentFee}
                onChange={(e) => setForm({ ...form, currentFee: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {editing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Fee Change (if changed)</label>
              <input
                value={form.feeChangeReason}
                onChange={(e) => setForm({ ...form, feeChangeReason: e.target.value })}
                placeholder="e.g., Seasonal discount or cohort revision"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
            >
              {editing ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyCourse)} onClose={() => setHistoryCourse(null)} title={`Fee History: ${historyCourse?.name}`}>
        <div className="space-y-3">
          {feeHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No fee changes recorded yet.</p>
          ) : (
            feeHistory.map((h) => (
              <div key={h.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div className="font-semibold text-slate-900">
                  ₹{h.previousFee.toLocaleString('en-IN')} → ₹{h.newFee.toLocaleString('en-IN')}
                </div>
                {h.reason && <div className="text-slate-600">{h.reason}</div>}
                <div className="text-slate-400">
                  By {h.changedBy.name} on {new Date(h.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
