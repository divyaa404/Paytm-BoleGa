import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Mic,
  BarChart3,
  IndianRupee,
  FileText,
  ShieldCheck,
  ClipboardList,
  CalendarClock,
  UserCircle,
  ShieldAlert,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const merchantNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/assistant', label: 'Talk to BoleGA', icon: Mic },
    { to: '/analytics', label: 'Business Intelligence', icon: BarChart3 },
    { to: '/credit', label: 'Smart Credit', icon: IndianRupee },
    { to: '/applications', label: 'Applications', icon: FileText },
    { to: '/insurance', label: 'Business Insurance', icon: ShieldCheck },
    { to: '/claims', label: 'Claims', icon: ClipboardList },
    { to: '/repayments', label: 'Repayments', icon: CalendarClock },
    { to: '/profile', label: 'Profile & Consent', icon: UserCircle },
  ];

  const adminNav = [{ to: '/admin', label: 'Admin Console', icon: ShieldAlert }];

  const navItems = user?.role === 'admin' ? adminNav : merchantNav;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] text-[#0F172A]">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <Link to={user?.role === 'admin' ? '/admin' : '/dashboard'} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold">
            B
          </div>
          <span className="font-bold text-lg tracking-tight">Paytm BoleGA</span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-0 z-40 block' : 'hidden'
        } md:block md:w-64 md:shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col justify-between`}
      >
        <div className="p-5">
          <div className="hidden md:flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-lg shadow-sm">
              B
            </div>
            <div>
              <div className="font-bold text-base leading-tight">Paytm BoleGA</div>
              <div className="text-[11px] text-[#64748B] font-medium">Merchant Financial AI</div>
            </div>
          </div>

          <div className="mb-4 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            Simulated Demo Environment
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center font-semibold text-sm">
              {user?.name?.charAt(0) || 'R'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs text-[#64748B] truncate">{user?.mobile}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-8 max-w-7xl mx-auto w-full">{children}</main>
    </div>
  );
}
