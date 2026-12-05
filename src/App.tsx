import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { UserRole } from './types';
import { LoadingScreen } from './components/ui/Common';
import { PortalLayout } from './components/layout/PortalLayout';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { StudentRegistrationPage } from './pages/public/StudentRegistrationPage';
import { PaymentProofPage } from './pages/public/PaymentProofPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminTrainersPage } from './pages/admin/AdminTrainersPage';
import { AdminBatchesPage } from './pages/admin/AdminBatchesPage';
import { AdminCertificatesPage } from './pages/admin/AdminCertificatesPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

import { TelecallerDashboardPage } from './pages/telecaller/TelecallerDashboardPage';
import { LeadsListPage } from './pages/telecaller/TelecallerLeadsPage';
import { TelecallerRegistrationsPage } from './pages/telecaller/TelecallerRegistrationsPage';
import { LeadDetailsPage } from './pages/telecaller/LeadDetailsPage';

import { TrainerDashboardPage } from './pages/trainer/TrainerDashboardPage';

function RequireRole({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user.role === 'TELECALLER') return <Navigate to="/telecaller" replace />;
    return <Navigate to="/trainer" replace />;
  }
  return <PortalLayout>{children}</PortalLayout>;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register/:token" element={<StudentRegistrationPage />} />
            <Route path="/payment-proof/:token" element={<PaymentProofPage />} />

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/leads"
              element={
                <RequireRole roles={['ADMIN']}>
                  <LeadsListPage basePath="/admin" />
                </RequireRole>
              }
            />
            <Route
              path="/admin/leads/:id"
              element={
                <RequireRole roles={['ADMIN']}>
                  <LeadDetailsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminRegistrationsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminPaymentsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/students"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminStudentsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/trainers"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminTrainersPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/batches"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminBatchesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/certificates"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminCertificatesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/courses"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminCoursesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminReportsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RequireRole roles={['ADMIN']}>
                  <AdminSettingsPage />
                </RequireRole>
              }
            />

            {/* Telecaller Portal */}
            <Route
              path="/telecaller"
              element={
                <RequireRole roles={['TELECALLER', 'ADMIN']}>
                  <TelecallerDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/telecaller/leads"
              element={
                <RequireRole roles={['TELECALLER', 'ADMIN']}>
                  <LeadsListPage basePath="/telecaller" />
                </RequireRole>
              }
            />
            <Route
              path="/telecaller/leads/:id"
              element={
                <RequireRole roles={['TELECALLER', 'ADMIN']}>
                  <LeadDetailsPage />
                </RequireRole>
              }
            />
            <Route
              path="/telecaller/registrations"
              element={
                <RequireRole roles={['TELECALLER', 'ADMIN']}>
                  <TelecallerRegistrationsPage />
                </RequireRole>
              }
            />

            {/* Trainer Portal */}
            <Route
              path="/trainer"
              element={
                <RequireRole roles={['TRAINER']}>
                  <TrainerDashboardPage />
                </RequireRole>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
