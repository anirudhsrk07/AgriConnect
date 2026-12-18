import { Outlet } from 'react-router-dom';
import {
  BookmarkCheck,
  ClipboardCheck,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';

const CUSTOMER_NAV = [
  { to: '/customer', label: 'Browse & Overview', icon: LayoutDashboard, end: true },
  { to: '/customer/saved', label: 'Saved Products', icon: BookmarkCheck },
  { to: '/customer/requests', label: 'My Purchase Requests', icon: ClipboardCheck },
  { to: '/customer/messages', label: 'Farmer Messages', icon: MessageSquare },
  { to: '/customer/profile', label: 'Profile Settings', icon: Settings },
  { to: '/marketplace', label: 'Full Marketplace', icon: ShoppingBag },
];

export default function CustomerLayout() {
  return (
    <DashboardShell
      portalTitle="Buyer & Customer Hub"
      portalBadge="Customer Portal"
      accentClass="bg-[#2D6A4F] text-white"
      navItems={CUSTOMER_NAV}
      demoAccountId="user-customer-1"
    >
      <Outlet />
    </DashboardShell>
  );
}
