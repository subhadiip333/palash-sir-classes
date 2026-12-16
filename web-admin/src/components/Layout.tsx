import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Badge } from './ui';
import {
  LayoutDashboard,
  GraduationCap,
  Video,
  FileText,
  FileQuestion,
  Users,
  LogOut,
  ShieldAlert,
  Radio,
  BookOpen,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  section: 'overview' | 'academics' | 'admin';
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher'], section: 'overview' },
  { label: 'Courses & Batches', path: '/batches', icon: BookOpen, roles: ['admin', 'teacher'], section: 'academics' },
  { label: 'Live Classes', path: '/live-classes', icon: Radio, roles: ['admin', 'teacher'], section: 'academics' },
  { label: 'Recordings', path: '/recordings', icon: Video, roles: ['admin', 'teacher'], section: 'academics' },
  { label: 'Notes & PDFs', path: '/notes', icon: FileText, roles: ['admin', 'teacher'], section: 'academics' },
  { label: 'Mock Tests', path: '/mock-tests', icon: FileQuestion, roles: ['admin', 'teacher'], section: 'academics' },
  { label: 'User Directory', path: '/users', icon: Users, roles: ['admin'], section: 'admin' },
  { label: 'Play Store Compliance', path: '/compliance', icon: ShieldAlert, roles: ['admin'], section: 'admin' },
];

const routeTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/batches': 'Courses & Batches',
  '/live-classes': 'Live Classes',
  '/recordings': 'Recordings Archive',
  '/notes': 'Notes & Study PDFs',
  '/mock-tests': 'Mock Tests',
  '/users': 'User Directory',
  '/compliance': 'Play Store Compliance',
};

export const Layout: React.FC = () => {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const allowedNav = navItems.filter((item) => item.roles.includes(role));
  const sections: { key: NavItem['section']; label: string }[] = [
    { key: 'overview', label: 'Workspace' },
    { key: 'academics', label: 'Teaching & Content' },
    { key: 'admin', label: 'Administration' },
  ];

  const currentTitle =
    routeTitles[location.pathname] ||
    (location.pathname.includes('/editor')
      ? 'Question Studio'
      : location.pathname.includes('/results')
      ? 'Test Performance'
      : 'Console');

  const initials = (profile?.fullName || 'U')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90">
      {/* Brand */}
      <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-subtle flex-shrink-0">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-slate-900 text-sm tracking-tight truncate">
              Palash Sir Classes
            </h1>
            <p className="text-[11px] text-slate-500 capitalize truncate">{role} Console</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {sections.map((sec) => {
          const items = allowedNav.filter((i) => i.section === sec.key);
          if (items.length === 0) return null;
          return (
            <div key={sec.key}>
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {sec.label}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-indigo-50/90 text-indigo-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`h-4 w-4 flex-shrink-0 ${
                              isActive ? 'text-indigo-600' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50/80 border border-slate-200/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-900 block truncate">
                {profile?.fullName || 'User'}
              </span>
              <span className="text-[11px] text-slate-500 block truncate">
                {profile?.email}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 flex-shrink-0 z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10 shadow-elevated">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-14 bg-white/90 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between z-10 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-400 font-medium">Console</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h2 className="font-semibold text-slate-900 truncate">{currentTitle}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="success" dot>
              <span className="hidden sm:inline">Free Tier · </span>150 Cap Active
            </Badge>
          </div>
        </header>

        {/* Dynamic page container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
