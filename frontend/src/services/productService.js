import { isLiveMode } from '../config/env';
import { apiClient } from './apiClient';
import { readDemoDb, writeDemoDb } from './store';

export const productService = {
  async getProducts(filters = {}) {
    if (isLiveMode) {
      const params = {};
      if (filters.includeUnapproved) params.includeUnapproved = true;
      if (filters.farmerId) params.farmerId = filters.farmerId;
      if (filters.category && filters.category !== 'All') params.category = filters.category;
      if (filters.district && filters.district !== 'All') params.district = filters.district;
      if (filters.availability && filters.availability !== 'All') params.availability = filters.availability;
      if (filters.organicOnly) params.organicOnly = true;
      if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
        params.minPrice = filters.minPrice;
      }
      if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
        params.maxPrice = filters.maxPrice;
      }
      if (filters.query && filters.query.trim()) params.query = filters.query.trim();
      if (filters.sortBy) params.sortBy = filters.sortBy;

      const { data } = await apiClient.get('/products', { params });
      return data;
    }

    const db = readDemoDb();
    let list = [...db.products];

    if (!filters.includeUnapproved) {
      list = list.filter((p) => p.moderationStatus === 'approved');
    }
    if (filters.farmerId) {
      list = list.filter((p) => p.farmerId === filters.farmerId);
    }
    if (filters.category && filters.category !== 'All') {
      list = list.filter((p) => p.category === filters.category);
    }
    if (filters.district && filters.district !== 'All') {
      list = list.filter((p) => p.district === filters.district);
    }
    if (filters.availability && filters.availability !== 'All') {
      list = list.filter((p) => p.availability === filters.availability);
    }
    if (filters.organicOnly) {
      list = list.filter((p) => p.isOrganic);
    }
    if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
      list = list.filter((p) => p.price >= filters.minPrice);
    }
    if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
      list = list.filter((p) => p.price <= filters.maxPrice);
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.variety?.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.farmerName.toLowerCase().includes(q) ||
          p.farmName.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.taluk.toLowerCase().includes(q) ||
          p.pinCode.includes(q),
      );
    }

    switch (filters.sortBy) {
      case 'price_asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'freshness':
        list.sort((a, b) => new Date(b.harvestDate) - new Date(a.harvestDate));
        break;
      case 'stock_desc':
        list.sort((a, b) => b.availableQty - a.availableQty);
        break;
      default:
        list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }

    return list;
  },

  async getProductById(id) {
    if (isLiveMode) {
      try {
        const { data } = await apiClient.get(`/products/${id}`);
        return data;
      } catch (err) {
        if (err?.status === 404) return null;
        throw err;
      }
    }
    const db = readDemoDb();
    const product = db.products.find((p) => p.id === id);
    if (!product) return null;
    const farmer = db.farmers.find((f) => f.id === product.farmerId) || null;
    return { ...product, farmer };
  },

  async createProduct(payload) {
    if (isLiveMode) {
      const { data } = await apiClient.post('/products', payload);
      return data;
    }

    const db = readDemoDb();
    const farmer = db.farmers.find((f) => f.id === payload.farmerId) || db.farmers[0];
    const qty = Number(payload.availableQty) || 0;
    const newProduct = {
      id: `prod-${Date.now()}`,
      name: payload.name.trim(),
      variety: payload.variety?.trim() || 'Farm Grade Standard',
      category: payload.category,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmName: farmer.farmName,
      district: payload.district || farmer.district,
      taluk: payload.taluk || farmer.taluk,
      pinCode: payload.pinCode || farmer.pinCode,
      coordinates: farmer.coordinates,
      price: Number(payload.price),
      unit: payload.unit || 'kg',
      minOrderQty: Number(payload.minOrderQty) || 1,
      availableQty: qty,
      harvestDate: payload.harvestDate || new Date().toISOString().slice(0, 10),
      shelfLife: payload.shelfLife || '7 days',
      grade: payload.grade || 'Grade A Farm Gate',
      isOrganic: Boolean(payload.isOrganic),
      availability: payload.availability || (qty === 0 ? 'Out of Stock' : qty < 100 ? 'Low Stock' : 'In Stock'),
      moderationStatus: 'approved',
      image: payload.image || '/images/vegetables.jpg',
      apmcCropKey: payload.apmcCropKey || payload.category,
      featured: false,
      description: payload.description?.trim() || 'Direct farm harvest listed on AgriConnect.',
      highlights: ['Direct farm supply', 'Freshly listed lot'],
    };

    db.products.unshift(newProduct);
    writeDemoDb(db);
    return newProduct;
  },

  async updateProduct(id, updates) {
    if (isLiveMode) {
      const { data } = await apiClient.patch(`/products/${id}`, updates);
      return data;
    }

    const db = readDemoDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Product listing not found.');
    db.products[idx] = {
      ...db.products[idx],
      ...updates,
      price: updates.price !== undefined ? Number(updates.price) : db.products[idx].price,
      availableQty:
        updates.availableQty !== undefined ? Number(updates.availableQty) : db.products[idx].availableQty,
      minOrderQty:
        updates.minOrderQty !== undefined ? Number(updates.minOrderQty) : db.products[idx].minOrderQty,
    };
    writeDemoDb(db);
    return db.products[idx];
  },

  async deleteProduct(id) {
    if (isLiveMode) {
      await apiClient.delete(`/products/${id}`);
      return true;
    }
    const db = readDemoDb();
    db.products = db.products.filter((p) => p.id !== id);
    writeDemoDb(db);
    return true;
  },

  async moderateProduct(id, moderationStatus) {
    if (isLiveMode) {
      const { data } = await apiClient.patch(`/admin/products/${id}/moderate`, {
        moderationStatus,
      });
      return data;
    }
    return this.updateProduct(id, { moderationStatus });
  },

  getSavedIds(userId) {
    if (isLiveMode) return [];
    const db = readDemoDb();
    return db.savedProductIds?.[userId] || [];
  },

  async fetchSavedIds(userId) {
    if (!isLiveMode) {
      return this.getSavedIds(userId);
    }
    if (!userId) return [];
    const { data } = await apiClient.get('/saved-products');
    return data || [];
  },

  async toggleSavedProductAsync(userId, productId, currentlySaved) {
    if (!isLiveMode) {
      return this.toggleSavedProduct(userId, productId);
    }
    if (currentlySaved) {
      await apiClient.delete(`/saved-products/${productId}`);
    } else {
      await apiClient.post('/saved-products', { productId });
    }
    const ids = await this.fetchSavedIds(userId);
    return { saved: !currentlySaved, ids };
  },

  toggleSavedProduct(userId, productId) {
    const db = readDemoDb();
    const current = db.savedProductIds?.[userId] || [];
    const exists = current.includes(productId);
    const next = exists ? current.filter((id) => id !== productId) : [productId, ...current];
    db.savedProductIds = {
      ...(db.savedProductIds || {}),
      [userId]: next,
    };
    writeDemoDb(db);
    return { saved: !exists, ids: next };
  },
};
