import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';

/**
 * Role-based route guard.
 * - In Demo Mode (VITE_USE_MOCK_DATA=true): allows exploring role portals freely.
 * - In Live Mode (VITE_USE_MOCK_DATA=false): enforces authenticated Supabase session
 *   and checks that user.role is in allowedRoles.
 */
export default function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, user, authLoading } = useApp();
  const location = useLocation();

  if (!isLiveMode) {
    return <Outlet />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E2DACB] bg-white p-6 space-y-4" aria-busy="true">
          <div className="h-6 w-1/2 rounded-lg agri-skeleton-pulse" />
          <div className="h-4 w-3/4 rounded-lg agri-skeleton-pulse" />
          <div className="h-24 w-full rounded-xl agri-skeleton-pulse" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallbackHome =
      user.role === 'farmer' ? '/farmer' : user.role === 'admin' ? '/admin' : '/customer';
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full rounded-3xl border border-[#F2C8C4] bg-white p-8 text-center shadow-sm space-y-4"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#991B1B]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1B4332]">Access Restricted</h1>
          <p className="text-sm text-[#526258]">
            Your account role (<strong>{user.role}</strong>) does not have permission to view this portal.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to={fallbackHome}
              className="rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              Go to My Portal
            </Link>
            <Link
              to="/marketplace"
              className="rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-4 py-2.5 text-sm font-semibold text-[#1B4332]"
            >
              Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
