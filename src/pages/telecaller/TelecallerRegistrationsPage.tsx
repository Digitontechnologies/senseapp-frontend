import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, PageHeader, StatusBadge } from '../../components/ui/Common';
import { useToast } from '../../context/ToastContext';

interface RegSummary {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  status: string;
  submittedAt: string;
  course: { name: string };
}

export function TelecallerRegistrationsPage() {
  const { showError } = useToast();
  const [registrations, setRegistrations] = useState<RegSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/registrations')
      .then((res) => setRegistrations(res.data.registrations || []))
      .catch((err) => showError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [showError]);

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registration Status"
        subtitle="Read-only view of student registration progress and conversion history."
      />
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Reg ID</th>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Submitted</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700">{r.registrationCode}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{r.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {r.phone} • {r.email}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{r.course.name}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {new Date(r.submittedAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
