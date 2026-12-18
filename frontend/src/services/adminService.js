import { ADMIN_PLATFORM_ANALYTICS } from '../data/karnatakaMockData';
import { readDemoDb, writeDemoDb } from './store';

export const adminService = {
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
