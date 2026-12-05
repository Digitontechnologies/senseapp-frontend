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
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" /> Add Trainer
          </button>
        }
      />

      <div className="grid md:grid-cols-2 gap-5">
        {trainers.map((t) => (
          <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{t.name}</h3>
                <p className="text-xs text-blue-600 font-medium">{t.specialization || 'Internship Trainer'}</p>
              </div>
              <StatusBadge status={t.isActive ? 'ACTIVE' : 'CANCELLED'} />
            </div>

            <div className="text-sm text-slate-600 space-y-1">
              <div>Email: {t.email}</div>
              <div>Phone: {t.phone}</div>
              <div className="flex items-center gap-1.5 text-blue-600">
                <Video className="w-4 h-4 shrink-0" />
                <a href={t.meetLink} target="_blank" rel="noreferrer" className="truncate hover:underline">
                  {t.meetLink}
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
              <div className="text-slate-500">
                <strong>{t._count.students}</strong> Students • <strong>{t._count.batches}</strong> Batches
              </div>
              <div className="space-x-2">
                <button
                  onClick={() => openEdit(t)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => toggleActive(t)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  {t.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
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
          {!editing && (
            <>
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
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
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium">
              {editing ? 'Save Changes' : 'Create Trainer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
