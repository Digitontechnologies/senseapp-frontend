import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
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
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SubNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  to?: string;
  icon: React.ReactNode;
  children?: SubNavItem[];
}

interface NavSection {
  section: string;
  items: NavItem[];
}

const ADMIN_SECTIONS: NavSection[] = [
  {
    section: 'MAIN',
    items: [
      { id: 'dashboard', label: 'Dashboard', to: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    ],
  },
  {
    section: 'ADMISSIONS',
    items: [
      {
        id: 'admissions',
        label: 'Admissions Hub',
        icon: <PhoneCall className="w-4 h-4" />,
        children: [
          { label: 'Leads', to: '/admin/leads', icon: <Users className="w-3.5 h-3.5" /> },
          { label: 'Registrations & Offers', to: '/admin/registrations', icon: <FileCheck2 className="w-3.5 h-3.5" /> },
          { label: 'Payments', to: '/admin/payments', icon: <CreditCard className="w-3.5 h-3.5" /> },
        ],
      },
    ],
  },
  {
    section: 'TRAINING',
    items: [
      {
        id: 'training',
        label: 'Training & Delivery',
        icon: <Briefcase className="w-4 h-4" />,
        children: [
          { label: 'Confirmed Students', to: '/admin/students', icon: <GraduationCap className="w-3.5 h-3.5" /> },
          { label: 'Trainers', to: '/admin/trainers', icon: <UserCog className="w-3.5 h-3.5" /> },
          { label: 'Batches', to: '/admin/batches', icon: <Layers className="w-3.5 h-3.5" /> },
          { label: 'Certificates', to: '/admin/certificates', icon: <Award className="w-3.5 h-3.5" /> },
        ],
      },
      { id: 'courses', label: 'Courses & Fees', to: '/admin/courses', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'reports', label: 'Reports & Analytics', to: '/admin/reports', icon: <BarChart3 className="w-4 h-4" /> },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
    ],
  },
];

const TELECALLER_SECTIONS: NavSection[] = [
  {
    section: 'MAIN',
    items: [
      { id: 'tc-dash', label: 'Dashboard', to: '/telecaller', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'tc-leads', label: 'Lead Follow-ups', to: '/telecaller/leads', icon: <Users className="w-4 h-4" /> },
      { id: 'tc-regs', label: 'Registration Status', to: '/telecaller/registrations', icon: <FileCheck2 className="w-4 h-4" /> },
    ],
  },
];

const TRAINER_SECTIONS: NavSection[] = [
  {
    section: 'MAIN',
    items: [
      { id: 'tr-dash', label: 'Training Portal', to: '/trainer', icon: <GraduationCap className="w-4 h-4" /> },
    ],
  },
];

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState<boolean>(() => {
    return localStorage.getItem('senseapp_sidebar') !== 'hidden';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return localStorage.getItem('senseapp_theme') === 'light' ? 'light' : 'dark';
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    admissions: true,
    training: true,
  });

  const sections =
    user?.role === 'ADMIN' ? ADMIN_SECTIONS : user?.role === 'TELECALLER' ? TELECALLER_SECTIONS : TRAINER_SECTIONS;

  const isRouteActive = (to: string) =>
    to === '/admin' || to === '/telecaller' || to === '/trainer'
      ? location.pathname === to
      : location.pathname.startsWith(to);

  useEffect(() => {
    sections.forEach((sec) => {
      sec.items.forEach((item) => {
        if (item.children?.some((c) => isRouteActive(c.to))) {
          setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
        }
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSidebar = () => {
    setSidebarVisible((prev) => {
      const next = !prev;
      localStorage.setItem('senseapp_sidebar', next ? 'visible' : 'hidden');
      return next;
    });
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('senseapp_theme', next);
      return next;
    });
  };

  const initials = (user?.name || 'SA')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full dark-glass-sidebar">
      {/* Sidebar Header: Logo + Collapse Icon */}
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <img
          src={theme === 'dark' ? '/senseapp-logo-white.png' : '/senseapp-logo.png'}
          alt="Senseapp"
          className="h-5 w-auto object-contain"
        />
        <button
          onClick={toggleSidebar}
          title="Hide Menu"
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
        <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setMobileOpen(false)}>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Grouped Navigation Sections */}
      <nav className="flex-1 px-3 py-3 space-y-4">
        {sections.map((sec) => (
          <div key={sec.section}>
            <div className="flex items-center gap-2 px-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C6F432] shadow-[0_0_8px_#C6F432]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A949E]">
                {sec.section}
              </span>
            </div>

            <div className="space-y-1">
              {sec.items.map((item) => {
                if (item.children) {
                  const hasActiveChild = item.children.some((c) => isRouteActive(c.to));
                  const isOpen = Boolean(openGroups[item.id]);

                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 ${hasActiveChild
                          ? theme === 'dark'
                            ? 'bg-[#C6F432]/12 border border-[#C6F432]/30 text-white shadow-[0_0_18px_rgba(198,244,50,0.12)]'
                            : 'bg-[#14181C]/5 border border-slate-300 text-slate-900 font-semibold'
                          : theme === 'dark'
                            ? 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                          }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${hasActiveChild
                              ? 'bg-[#C6F432] text-[#14181C] shadow-[0_0_12px_rgba(198,244,50,0.35)]'
                              : theme === 'dark'
                                ? 'bg-white/5 border border-white/10 text-slate-400'
                                : 'bg-slate-100 border border-slate-200 text-slate-500'
                              }`}
                          >
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden mt-1 ml-5 pl-3 border-l border-white/12 space-y-1"
                          >
                            {item.children.map((sub) => {
                              const subActive = isRouteActive(sub.to);
                              return (
                                <Link
                                  key={sub.to}
                                  to={sub.to}
                                  onClick={() => setMobileOpen(false)}
                                  className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors duration-200 group ${
                                    subActive
                                      ? theme === 'dark'
                                        ? 'text-[#C6F432] font-semibold'
                                        : 'bg-[#14181C] text-[#C6F432] keep-white font-semibold'
                                      : theme === 'dark'
                                        ? 'text-[#8A949E] hover:text-white hover:bg-white/5'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                  }`}
                                >
                                  {subActive && theme === 'dark' && (
                                    <motion.span
                                      layoutId="activeNavIndicator"
                                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                      className="absolute inset-0 rounded-lg bg-[#C6F432]/15 border border-[#C6F432]/30 -z-10"
                                    />
                                  )}
                                  <span className={`hover-icon ${subActive ? 'text-[#C6F432]' : 'text-slate-500 group-hover:text-slate-300'}`}>
                                    {sub.icon}
                                  </span>
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                const active = item.to ? isRouteActive(item.to) : false;
                return (
                  <Link
                    key={item.id}
                    to={item.to || '#'}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 ${active
                      ? theme === 'dark'
                        ? 'bg-[#C6F432]/12 border border-[#C6F432]/30 text-white shadow-[0_0_18px_rgba(198,244,50,0.12)]'
                        : 'bg-[#14181C] text-[#C6F432] keep-white font-semibold'
                      : theme === 'dark'
                        ? 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${active
                          ? 'bg-[#C6F432] text-[#14181C] shadow-[0_0_12px_rgba(198,244,50,0.35)]'
                          : theme === 'dark'
                            ? 'bg-white/5 border border-white/10 text-slate-400'
                            : 'bg-slate-100 border border-slate-200 text-slate-500'
                          }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`${theme === 'dark' ? 'portal-dark bg-[#14181C]' : 'portal-light bg-[#F4F6F8]'
          } min-h-screen flex relative overflow-x-clip transition-colors duration-300`}
      >
        {/* Ambient Orbs (Obsidian + Electric Lime-Volt) */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          {theme === 'dark' ? (
            <>
              <motion.div
                animate={{ scale: [1, 1.08, 1], x: [0, 18, 0], y: [0, -14, 0] }}
                transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-36 -right-24 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]"
              />
              <motion.div
                animate={{ scale: [1, 1.1, 1], x: [0, -16, 0], y: [0, 14, 0] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-40 -left-28 w-[34rem] h-[34rem] rounded-full bg-[#E6FF7A]/8 blur-[140px]"
              />
            </>
          ) : (
            <>
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-36 -left-28 w-[34rem] h-[34rem] rounded-full bg-sky-300/25 blur-[130px]"
              />
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-32 -right-24 w-[34rem] h-[34rem] rounded-full bg-indigo-300/20 blur-[130px]"
              />
            </>
          )}
        </div>

        {/* Desktop Sidebar */}
        {sidebarVisible && (
          <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-0 h-screen overflow-y-auto z-20">
            {sidebarContent}
          </aside>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
            <div className="relative w-64 max-w-full h-full z-10">{sidebarContent}</div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          <header className="dark-glass-sidebar border-b border-white/10 h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden text-slate-400 hover:text-white p-1.5 rounded-lg"
                title="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              {!sidebarVisible && (
                <>
                  <button
                    onClick={toggleSidebar}
                    className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Show Menu"
                  >
                    <PanelLeftOpen className="w-4 h-4 text-[#C6F432]" />
                    <span>Show Menu</span>
                  </button>
                  <img
                    src={theme === 'dark' ? '/senseapp-logo-white.png' : '/senseapp-logo.png'}
                    alt="Senseapp"
                    className="hidden lg:block h-5 w-auto object-contain"
                  />
                </>
              )}
              <img
                src={theme === 'dark' ? '/senseapp-logo-white.png' : '/senseapp-logo.png'}
                alt="Senseapp"
                className="lg:hidden h-5 w-auto object-contain"
              />
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#C6F432]" />
                    <span className="hidden sm:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-slate-700" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                )}
              </button>

              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-xs">
                <span className="w-6 h-6 rounded-full bg-[#C6F432] text-[#14181C] font-bold text-[10px] flex items-center justify-center">
                  {initials}
                </span>
                <span className="font-medium text-white">{user?.name}</span>
              </div>

              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </header>
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto"
          >
            {children}
          </motion.main>
        </div>
      </div>
    </MotionConfig>
  );
}
