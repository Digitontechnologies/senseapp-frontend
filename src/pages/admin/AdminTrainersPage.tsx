import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Video } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface TrainerItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialization?: string | null;
  bio?: string | null;
  meetLink: string;
  isActive: boolean;
  _count: { students: number; batches: number };
}

export function AdminTrainersPage() {
  const { showSuccess, showError } = useToast();
  const [trainers, setTrainers] = useState<TrainerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainerItem | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialization: '',
    meetLink: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/trainers');
      setTrainers(res.data.trainers || []);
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
    setForm({ name: '', email: '', password: '', phone: '', specialization: '', meetLink: 'https://meet.google.com/' });
    setModalOpen(true);
  };

  const openEdit = (t: TrainerItem) => {
    setEditing(t);
    setForm({
      name: t.name,
      email: t.email,
      password: '',
      phone: t.phone,
      specialization: t.specialization || '',
      meetLink: t.meetLink,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/trainers/${editing.id}`, {
          name: form.name,
          email: form.email,
          ...(form.password.trim() ? { password: form.password } : {}),
          phone: form.phone,
          specialization: form.specialization,
          meetLink: form.meetLink,
        });
        showSuccess('Trainer updated');
      } else {
        await api.post('/trainers', form);
        showSuccess('Trainer created with login credentials');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const toggleActive = async (t: TrainerItem) => {
    try {
      await api.put(`/trainers/${t.id}`, { isActive: !t.isActive });
      showSuccess(`Trainer ${t.isActive ? 'deactivated' : 'activated'}`);
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Management"
        subtitle="Manage internship trainers, permanent Google Meet links, and trainer allocations."
        action={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold px-4 py-2.5 rounded-xl shadow-[0_6px_20px_rgba(198,244,50,0.25)] transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Trainer
          </button>
        }
      />

      <div className="grid md:grid-cols-2 gap-5">
        {trainers.map((t) => (
          <div key={t.id} className="dark-glass-card relative overflow-hidden rounded-[20px] p-5 sm:p-6 space-y-4">
            {/* Header: Eyebrow + Title Left, Status Pill Right */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#C6F432] mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432]" />
                  <span>Trainer Profile</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">{t.name}</h3>
              </div>
              <StatusBadge status={t.isActive ? 'ACTIVE' : 'CANCELLED'} />
            </div>

            {/* Key-Value Specifications Table */}
            <div className="rounded-xl border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]">
              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Specialization
                </div>
                <div className="px-4 py-2.5 text-[13px] font-semibold text-slate-900 truncate">
                  {t.specialization || 'Internship Trainer'}
                </div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Email
                </div>
                <div className="px-4 py-2.5 text-[13px] font-medium text-slate-800 truncate">{t.email}</div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Phone
                </div>
                <div className="px-4 py-2.5 text-[13px] font-medium text-slate-800">{t.phone}</div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Meet Link
                </div>
                <div className="px-4 py-2.5 text-[13px] font-medium flex items-center gap-1.5 min-w-0">
                  <Video className="w-3.5 h-3.5 text-[#C6F432] shrink-0" />
                  <a
                    href={t.meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#C6F432] hover:underline truncate"
                  >
                    {t.meetLink}
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[155px_1fr]">
                <div className="px-4 py-2.5 bg-white/[0.025] text-[11px] font-semibold uppercase tracking-wider text-[#8A949E] flex items-center">
                  Allocations
                </div>
                <div className="px-4 py-2.5 text-[13px] font-semibold text-slate-900">
                  {t._count.students} Students • {t._count.batches} Batches
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => openEdit(t)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onClick={() => toggleActive(t)}
                className="px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
              >
                {t.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Trainer' : 'Add New Trainer'}>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Login Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {editing ? 'New Password (leave blank to keep current)' : 'Initial Password *'}
            </label>
            <input
              type="password"
              required={!editing}
              minLength={8}
              placeholder={editing ? 'Minimum 8 characters (optional)' : 'Minimum 8 characters'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
            <input
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Permanent Google Meet Link *</label>
            <input
              type="url"
              required
              value={form.meetLink}
              onChange={(e) => setForm({ ...form, meetLink: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
            >
              {editing ? 'Save Changes' : 'Create Trainer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
