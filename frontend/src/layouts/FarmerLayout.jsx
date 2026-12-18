import { Outlet } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  Package,
  PlusCircle,
  UserCheck,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';

const FARMER_NAV = [
  { to: '/farmer', label: 'Overview & Sales', icon: LayoutDashboard, end: true },
  { to: '/farmer/products', label: 'My Produce Inventory', icon: Package },
  { to: '/farmer/add-product', label: 'Add New Produce', icon: PlusCircle },
  { to: '/farmer/orders', label: 'Purchase Requests', icon: ClipboardList },
  { to: '/farmer/price-comparison', label: 'APMC Price Compare', icon: BarChart3 },
  { to: '/farmer/messages', label: 'Buyer Messages', icon: MessageSquare },
  { to: '/farmer/profile', label: 'Farm Profile', icon: UserCheck },
];

export default function FarmerLayout() {
  return (
    <DashboardShell
      portalTitle="Farmer Studio"
      portalBadge="Farmer Portal"
      accentClass="bg-[#1B4332] text-[#D8F3DC]"
      navItems={FARMER_NAV}
      demoAccountId="user-farmer-1"
    >
      <Outlet />
    </DashboardShell>
  );
}
