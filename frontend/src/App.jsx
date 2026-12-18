import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ToastContainer from './components/common/ToastContainer';
import ProtectedRoute from './components/auth/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import FarmerLayout from './layouts/FarmerLayout';
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MarketplacePage from './pages/MarketplacePage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import MarketPricesPage from './pages/MarketPricesPage';
import NearbyFarmersPage from './pages/NearbyFarmersPage';

import FarmerOverviewPage from './pages/farmer/FarmerOverviewPage';
import FarmerProductsPage from './pages/farmer/FarmerProductsPage';
import FarmerAddProductPage from './pages/farmer/FarmerAddProductPage';
import FarmerOrdersPage from './pages/farmer/FarmerOrdersPage';
import FarmerPriceComparisonPage from './pages/farmer/FarmerPriceComparisonPage';
import FarmerMessagesPage from './pages/farmer/FarmerMessagesPage';
import FarmerProfilePage from './pages/farmer/FarmerProfilePage';

import CustomerOverviewPage from './pages/customer/CustomerOverviewPage';
import CustomerSavedPage from './pages/customer/CustomerSavedPage';
import CustomerRequestsPage from './pages/customer/CustomerRequestsPage';
import CustomerMessagesPage from './pages/customer/CustomerMessagesPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';

import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminFarmersPage from './pages/admin/AdminFarmersPage';
import AdminModerationPage from './pages/admin/AdminModerationPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/marketplace/:id" element={<ProductDetailsPage />} />
            <Route path="/market-prices" element={<MarketPricesPage />} />
            <Route path="/nearby" element={<NearbyFarmersPage />} />
          </Route>

          {/* Farmer Dashboard Layout & Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['farmer', 'admin']} />}>
            <Route path="/farmer" element={<FarmerLayout />}>
              <Route index element={<FarmerOverviewPage />} />
              <Route path="products" element={<FarmerProductsPage />} />
              <Route path="add-product" element={<FarmerAddProductPage />} />
              <Route path="orders" element={<FarmerOrdersPage />} />
              <Route path="price-comparison" element={<FarmerPriceComparisonPage />} />
              <Route path="messages" element={<FarmerMessagesPage />} />
              <Route path="profile" element={<FarmerProfilePage />} />
            </Route>
          </Route>

          {/* Customer Dashboard Layout & Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['customer', 'admin']} />}>
            <Route path="/customer" element={<CustomerLayout />}>
              <Route index element={<CustomerOverviewPage />} />
              <Route path="saved" element={<CustomerSavedPage />} />
              <Route path="requests" element={<CustomerRequestsPage />} />
              <Route path="messages" element={<CustomerMessagesPage />} />
              <Route path="profile" element={<CustomerProfilePage />} />
            </Route>
          </Route>

          {/* Admin Dashboard Layout & Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="farmers" element={<AdminFarmersPage />} />
              <Route path="moderation" element={<AdminModerationPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
