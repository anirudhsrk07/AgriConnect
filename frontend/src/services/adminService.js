import { isLiveMode } from '../config/env';
import { ADMIN_PLATFORM_ANALYTICS } from '../data/karnatakaMockData';
import { apiClient } from './apiClient';
import { orderService } from './orderService';
import { productService } from './productService';
import { readDemoDb, writeDemoDb } from './store';

export const adminService = {
  async fetchPlatformAnalytics() {
    if (!isLiveMode) return this.getPlatformAnalytics();
    const { data } = await apiClient.get('/admin/analytics');
    return data;
  },

  async fetchUsers() {
    if (!isLiveMode) return this.getUsers();
    const { data } = await apiClient.get('/admin/users');
    return data;
  },

  async updateUserStatus(userId, nextStatus) {
    if (!isLiveMode) return this.toggleUserStatus(userId);
    const { data } = await apiClient.patch(`/admin/users/${userId}/status`, {
      status: nextStatus,
    });
    return data;
  },

  async fetchFarmers() {
    if (!isLiveMode) return this.getFarmers();
    const { data } = await apiClient.get('/admin/farmers');
    return data;
  },

  async fetchMyFarmerProfile(farmerId) {
    if (!isLiveMode) {
      return this.getFarmers().find((item) => item.id === farmerId) || null;
    }
    const { data } = await apiClient.get('/farmers/me');
    return data;
  },

  async updateMyFarmerProfile(payload) {
    if (!isLiveMode) return null;
    const { data } = await apiClient.patch('/farmers/me', payload);
    return data;
  },

  async verifyFarmer(farmerId, verificationStatus) {
    if (!isLiveMode) return this.updateFarmerVerification(farmerId, verificationStatus);
    const { data } = await apiClient.patch(`/admin/farmers/${farmerId}/verify`, {
      verificationStatus,
    });
    return data;
  },

  async moderateProduct(productId, moderationStatus) {
    if (!isLiveMode) return productService.moderateProduct(productId, moderationStatus);
    const { data } = await apiClient.patch(`/admin/products/${productId}/moderate`, {
      moderationStatus,
    });
    return data;
  },

  async fetchOrders(filters = {}) {
    if (!isLiveMode) return orderService.getPurchaseRequests(filters);
    const params = {};
    if (filters.status && filters.status !== 'All') params.status = filters.status;
    const { data } = await apiClient.get('/admin/orders', { params });
    return data;
  },

  async fetchReports() {
    if (!isLiveMode) return this.getReports();
    const { data } = await apiClient.get('/admin/reports');
    return data;
  },

  async updateReportStatusAsync(reportId, status, resolutionNotes) {
    if (!isLiveMode) return this.updateReportStatus(reportId, status);
    const { data } = await apiClient.patch(`/admin/reports/${reportId}`, {
      status,
      ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
    });
    return data;
  },

  getUsers() {
    return readDemoDb().users;
  },

  toggleUserStatus(userId) {
    const db = readDemoDb();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    const nextStatus = db.users[idx].status === 'Active' ? 'Suspended' : 'Active';
    db.users[idx] = { ...db.users[idx], status: nextStatus };
    writeDemoDb(db);
    return db.users[idx];
  },

  getFarmers() {
    return readDemoDb().farmers;
  },

  updateFarmerVerification(farmerId, verificationStatus) {
    const db = readDemoDb();
    const idx = db.farmers.findIndex((f) => f.id === farmerId);
    if (idx === -1) throw new Error('Farmer not found.');
    db.farmers[idx] = {
      ...db.farmers[idx],
      verificationStatus,
      verified: verificationStatus === 'Verified',
    };
    writeDemoDb(db);
    return db.farmers[idx];
  },

  getReports() {
    return readDemoDb().reports;
  },

  updateReportStatus(reportId, status) {
    const db = readDemoDb();
    const idx = db.reports.findIndex((r) => r.id === reportId);
    if (idx === -1) throw new Error('Report not found.');
    db.reports[idx] = { ...db.reports[idx], status };
    writeDemoDb(db);
    return db.reports[idx];
  },

  getPlatformAnalytics() {
    const db = readDemoDb();
    const totalGmv = db.purchaseRequests.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
    const categoryMap = new Map();
    for (const p of db.products) {
      categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + 1);
    }
    return {
      summary: {
        totalUsers: db.users.length,
        verifiedFarmers: db.farmers.filter((f) => f.verified).length,
        totalFarmers: db.farmers.length,
        activeListings: db.products.filter((p) => p.moderationStatus === 'approved').length,
        pendingModeration: db.products.filter((p) => p.moderationStatus !== 'approved').length,
        totalOrders: db.purchaseRequests.length,
        totalOrderValue: totalGmv,
        openReports: db.reports.filter((r) => r.status !== 'Resolved').length,
      },
      monthlySeries: ADMIN_PLATFORM_ANALYTICS,
      categoryBreakdown: Array.from(categoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      })),
    };
  },
};
