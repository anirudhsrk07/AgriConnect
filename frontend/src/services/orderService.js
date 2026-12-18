import { env } from '../config/env';
import { apiClient } from './apiClient';
import { readDemoDb, writeDemoDb } from './store';

export const orderService = {
  async getPurchaseRequests(filters = {}) {
    if (!env.useMockData) {
      const res = await apiClient.get('/purchase-requests', { params: filters });
      return res.data;
    }
    const db = readDemoDb();
    let list = [...db.purchaseRequests];
    if (filters.buyerId) {
      list = list.filter((r) => r.buyerId === filters.buyerId);
    }
    if (filters.farmerId) {
      list = list.filter((r) => r.farmerId === filters.farmerId);
    }
    if (filters.status && filters.status !== 'All') {
      list = list.filter((r) => r.status === filters.status);
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async createPurchaseRequest(payload) {
    if (!env.useMockData) {
      const res = await apiClient.post('/purchase-requests', payload);
      return res.data;
    }
    const db = readDemoDb();
    const product = db.products.find((p) => p.id === payload.productId);
    if (!product) throw new Error('Selected product could not be found.');

    const qty = Number(payload.quantity);
    if (!qty || qty <= 0) throw new Error('Quantity must be greater than zero.');

    const newReq = {
      id: `REQ-${Math.floor(8410 + Math.random() * 1500)}`,
      productId: product.id,
      productName: product.name,
      productImage: product.image,
      unit: product.unit,
      unitPrice: product.price,
      quantity: qty,
      totalAmount: qty * product.price,
      buyerId: payload.buyerId || 'guest-buyer',
      buyerName: payload.buyerName,
      buyerSegment: payload.buyerSegment || 'Consumer',
      buyerPhone: payload.buyerPhone,
      buyerLocation: payload.buyerLocation,
      farmerId: product.farmerId,
      farmerName: product.farmerName,
      farmLocation: `${product.taluk}, ${product.district}`,
      deliveryMode: payload.deliveryMode || 'Direct Farm Van Delivery',
      notes: payload.notes?.trim() || '',
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.purchaseRequests.unshift(newReq);
    writeDemoDb(db);
    return newReq;
  },

  async updatePurchaseRequestStatus(id, status, statusNote) {
    if (!env.useMockData) {
      const res = await apiClient.patch(`/purchase-requests/${id}`, { status, statusNote });
      return res.data;
    }
    const db = readDemoDb();
    const idx = db.purchaseRequests.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Purchase request not found.');

    db.purchaseRequests[idx] = {
      ...db.purchaseRequests[idx],
      status,
      statusNote: statusNote ?? db.purchaseRequests[idx].statusNote,
      updatedAt: new Date().toISOString(),
    };
    writeDemoDb(db);
    return db.purchaseRequests[idx];
  },
};
