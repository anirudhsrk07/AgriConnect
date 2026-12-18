import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  LogOut,
  Menu,
  RotateCcw,
  Sprout,
  X,
} from 'lucide-react';
import { useApp } from '../../context/useApp';
import { DemoBanner } from '../common/StatePrimitives';

export default function DashboardShell({
  portalTitle,
  portalBadge,
  accentClass = 'bg-[#1B4332] text-[#D8F3DC]',
  navItems,
  children,
  demoAccountId,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isLiveMode, logout, loginAsDemo, resetAllDemoData } = useApp();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1E2923] flex">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to dashboard content
      </a>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#143326]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label={`${portalTitle} navigation`}
        className={`fixed inset-y-0 left-0 z-50 w-72 flex flex-col border-r border-[#E2DACB] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#EFE9DC] px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentClass}`}>
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-display text-base font-bold text-[#1B4332] block leading-none">
                AgriConnect
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#526258]">
                {portalBadge}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden rounded-lg p-1.5 text-[#526258] hover:bg-[#FAF8F3]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Active User Card */}
        <div className="border-b border-[#EFE9DC] p-4">
          <div className="rounded-xl bg-[#FAF8F3] p-3 border border-[#E6DFD1]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
              {user ? `${user.role} session` : 'Preview Mode'}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#1E2923] truncate">
              {user?.name || portalTitle}
            </p>
            <p className="text-xs text-[#526258] truncate">
              {user?.organization || 'Karnataka Demo Account'}
            </p>
            {!isLiveMode && demoAccountId && (!user || user.role !== portalBadge.toLowerCase().split(' ')[0]) && (
              <button
                type="button"
                onClick={() => loginAsDemo(demoAccountId)}
                className="mt-2.5 w-full rounded-lg bg-[#D8F3DC] px-2.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#B7E4C7] transition-colors"
              >
                Switch to {portalBadge} Demo
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label={`${portalBadge} sections`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'text-[#37483D] hover:bg-[#F2ECE0] hover:text-[#1B4332]'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="rounded-full bg-[#D8F3DC] px-2 py-0.5 text-[11px] font-bold text-[#1B4332]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="border-t border-[#EFE9DC] p-3 space-y-1.5">
          <Link
            to="/marketplace"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#526258] hover:bg-[#FAF8F3] hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Public Marketplace
          </Link>
          {!isLiveMode && (
            <button
              type="button"
              onClick={resetAllDemoData}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#526258] hover:bg-[#FAF8F3] hover:text-[#1B4332]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Demo Dataset
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF7F6]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2DACB] bg-[#FAF8F3]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open dashboard menu"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-[#DFD6C5] bg-white text-[#1B4332]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B4332] leading-tight">
                {portalTitle}
              </h2>
              <p className="hidden sm:block text-xs text-[#526258]">
                AgriConnect Local Farmer Market Information System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/market-prices"
              className="hidden sm:inline-flex items-center rounded-xl border border-[#D4CAB8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F2ECE0]"
            >
              APMC Rates
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-xl bg-[#D8F3DC] px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#B7E4C7]"
            >
              Switch Role
            </Link>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <DemoBanner
            compact
            extraText="Dashboard mutations persist locally in your browser for interactive demonstration (no live backend secrets required)."
          />
          {children}
        </main>
      </div>
    </div>
  );
}
