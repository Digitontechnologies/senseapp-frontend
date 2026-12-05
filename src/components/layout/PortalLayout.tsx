import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileCheck2,
  CreditCard,
  GraduationCap,
  UserCog,
  Layers,
  Award,
  BookOpen,
  BarChart3,
  Settings,
  PhoneCall,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Leads', to: '/admin/leads', icon: <PhoneCall className="w-4 h-4" /> },
  { label: 'Registrations & Offers', to: '/admin/registrations', icon: <FileCheck2 className="w-4 h-4" /> },
  { label: 'Payments', to: '/admin/payments', icon: <CreditCard className="w-4 h-4" /> },
  { label: 'Confirmed Students', to: '/admin/students', icon: <GraduationCap className="w-4 h-4" /> },
  { label: 'Trainers', to: '/admin/trainers', icon: <UserCog className="w-4 h-4" /> },
  { label: 'Batches', to: '/admin/batches', icon: <Layers className="w-4 h-4" /> },
  { label: 'Certificates', to: '/admin/certificates', icon: <Award className="w-4 h-4" /> },
  { label: 'Courses & Fees', to: '/admin/courses', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
];

const TELECALLER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/telecaller', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Lead Follow-ups', to: '/telecaller/leads', icon: <Users className="w-4 h-4" /> },
  { label: 'Registration Status', to: '/telecaller/registrations', icon: <FileCheck2 className="w-4 h-4" /> },
];

const TRAINER_NAV: NavItem[] = [
  { label: 'Training Portal', to: '/trainer', icon: <GraduationCap className="w-4 h-4" /> },
];

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    user?.role === 'ADMIN' ? ADMIN_NAV : user?.role === 'TELECALLER' ? TELECALLER_NAV : TRAINER_NAV;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between">
        <div>
          <img src="/senseapp-logo.png" alt="Senseapp" className="h-6 w-auto object-contain" />
          <div className="text-[11px] text-blue-600 font-semibold tracking-wider mt-1.5">{user?.role} PORTAL</div>
        </div>
        <button className="lg:hidden text-slate-400 hover:text-slate-600" onClick={() => setMobileOpen(false)}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active =
            item.to === '/admin' || item.to === '/telecaller' || item.to === '/trainer'
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        >
          <span>Public Landing Page</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <div className="px-3 py-2 rounded-lg bg-slate-50">
          <div className="text-xs font-semibold text-slate-800 truncate">{user?.name}</div>
          <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-full h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <button onClick={() => setMobileOpen(true)} className="text-slate-600 hover:text-slate-900">
            <Menu className="w-6 h-6" />
          </button>
          <img src="/senseapp-logo.png" alt="Senseapp" className="h-5 w-auto object-contain" />
          <div className="w-6" />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
