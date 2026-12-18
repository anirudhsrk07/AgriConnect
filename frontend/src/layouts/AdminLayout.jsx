import { Outlet } from 'react-router-dom';
import {
  BarChart2,
  Flag,
  PackageCheck,
  ShieldAlert,
  ShoppingCart,
  Users,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';

const ADMIN_NAV = [
  { to: '/admin', label: 'Platform Analytics', icon: BarChart2, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/farmers', label: 'Farmer Verification', icon: ShieldAlert },
  { to: '/admin/moderation', label: 'Product Moderation', icon: PackageCheck },
  { to: '/admin/orders', label: 'Order Monitoring', icon: ShoppingCart },
  { to: '/admin/reports', label: 'Reports & Disputes', icon: Flag },
];

export default function AdminLayout() {
  return (
    <DashboardShell
      portalTitle="Platform Governance"
      portalBadge="Admin Console"
      accentClass="bg-[#143326] text-[#D8F3DC]"
      navItems={ADMIN_NAV}
      demoAccountId="user-admin-1"
    >
      <Outlet />
    </DashboardShell>
  );
}
