import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  RotateCcw,
  Sprout,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/useApp';

export default function Navbar() {
  const { user, isAuthenticated, isLiveMode, logout, resetAllDemoData } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardHref =
    user?.role === 'farmer'
      ? '/farmer'
      : user?.role === 'admin'
      ? '/admin'
      : '/customer';

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/market-prices', label: 'Market Prices', icon: TrendingUp },
    { to: '/nearby', label: 'Nearby Farmers', icon: MapPin },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DACB] bg-[#FAF8F3]/95 backdrop-blur-md">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#1B4332] hover:opacity-90 transition-opacity shrink-0"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-[#D8F3DC] shadow-xs">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-[#1B4332] block">
              AgriConnect
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-[#526258]">
              Karnataka Direct Farm Market
            </span>
          </div>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#D8F3DC] text-[#1B4332]'
                    : 'text-[#37483D] hover:bg-[#EFE9DC] hover:text-[#1B4332]'
                }`
              }
            >
              {item.icon && <item.icon className="h-4 w-4" aria-hidden="true" />}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Auth & Dashboard Controls */}
        <div className="hidden lg:flex items-center gap-2.5">
          {!isLiveMode && (
            <button
              type="button"
              onClick={resetAllDemoData}
              title="Reset local demonstration data"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD6C5] bg-white px-3 py-2 text-xs font-semibold text-[#526258] hover:border-[#2D6A4F] hover:text-[#1B4332] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo
            </button>
          )}

          {isAuthenticated ? (
            <>
              <Link
                to={dashboardHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {user.role === 'farmer'
                  ? 'Farmer Portal'
                  : user.role === 'admin'
                  ? 'Admin Console'
                  : 'Customer Portal'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFD6C5] bg-white text-[#526258] hover:bg-[#FEF7F6] hover:text-[#991B1B] transition-colors"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4CAB8] bg-white px-4 py-2 text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE0] transition-colors"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Sign In
              </Link>
              <Link
                to="/register?role=farmer"
                className="inline-flex items-center rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors"
              >
                Join as Farmer
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close menu' : 'Open navigation menu'}
          className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-xl border border-[#DFD6C5] bg-white text-[#1B4332]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-t border-[#E2DACB] bg-white px-4 py-4 space-y-2 shadow-lg"
        >
          <nav aria-label="Mobile Primary" className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                    isActive
                      ? 'bg-[#D8F3DC] text-[#1B4332]'
                      : 'text-[#37483D] hover:bg-[#FAF8F3]'
                  }`
                }
              >
                {item.icon && <item.icon className="h-4 w-4" aria-hidden="true" />}
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#EFE9DC] flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#DFD6C5] px-4 py-2.5 text-sm font-semibold text-[#991B1B]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#D4CAB8] px-4 py-2.5 text-sm font-semibold text-[#1B4332]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register?role=farmer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Join as Farmer
                </Link>
              </div>
            )}
            {!isLiveMode && (
              <button
                type="button"
                onClick={() => {
                  resetAllDemoData();
                  setMobileOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#526258]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Demonstration Dataset
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
