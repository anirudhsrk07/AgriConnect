import { isLiveMode } from '../config/env';
import { apiClient } from './apiClient';
import { readDemoDb } from './store';

export const marketPriceService = {
  async getMarketPrices(filters = {}) {
    if (isLiveMode) {
      const params = {};
      if (filters.commodity && filters.commodity !== 'All') params.commodity = filters.commodity;
      if (filters.category && filters.category !== 'All') params.category = filters.category;
      if (filters.marketName && filters.marketName !== 'All') params.marketName = filters.marketName;
      if (filters.district && filters.district !== 'All') params.district = filters.district;
      if (filters.query && filters.query.trim()) params.query = filters.query.trim();

      const { data } = await apiClient.get('/market-prices', { params });
      return data;
    }

    const db = readDemoDb();
    let rows = [...db.marketPrices];

    if (filters.commodity && filters.commodity !== 'All') {
      rows = rows.filter((r) => r.commodity === filters.commodity);
    }
    if (filters.marketName && filters.marketName !== 'All') {
      rows = rows.filter((r) => r.marketName === filters.marketName);
    }
    if (filters.district && filters.district !== 'All') {
      rows = rows.filter((r) => r.district === filters.district);
    }
    if (filters.category && filters.category !== 'All') {
      rows = rows.filter((r) => r.category === filters.category);
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.commodity.toLowerCase().includes(q) ||
          r.variety.toLowerCase().includes(q) ||
          r.marketName.toLowerCase().includes(q) ||
          r.district.toLowerCase().includes(q),
      );
    }
    return rows;
  },

  async fetchPriceComparison(apmcCropKey, farmerPrice, unit = 'kg') {
    if (!apmcCropKey || unit === 'dozen') return null;
    if (!isLiveMode) {
      return this.getPriceComparisonForCrop(apmcCropKey, farmerPrice, unit);
    }
    const { data } = await apiClient.get('/market-prices/compare', {
      params: { crop: apmcCropKey, farmerPrice, unit },
    });
    return data?.comparison || null;
  },

  computeComparisonFromRows(rows, apmcCropKey, farmerPrice, unit = 'kg') {
    if (!apmcCropKey || !Array.isArray(rows) || unit === 'dozen') return null;
    const key = String(apmcCropKey).toLowerCase();
    const match =
      rows.find((m) => String(m.commodity || '').toLowerCase() === key) ||
      rows.find((m) => key.includes(String(m.commodity || '').toLowerCase().split(' ')[0]));
    if (!match) return null;

    const modalPerKg = Number((match.modalPrice / 100).toFixed(2));
    const minPerKg = Number((match.minPrice / 100).toFixed(2));
    const maxPerKg = Number((match.maxPrice / 100).toFixed(2));
    const deltaPct = modalPerKg > 0 ? Number((((farmerPrice - modalPerKg) / modalPerKg) * 100).toFixed(1)) : 0;

    return {
      marketName: match.marketName,
      district: match.district,
      commodity: match.commodity,
      modalPerKg,
      minPerKg,
      maxPerKg,
      modalPerQuintal: match.modalPrice,
      deltaPct,
      lastUpdated: match.lastUpdated,
      source: match.source,
      isDemoData: match.isDemoData,
    };
  },

  /**
   * Compares a farmer's per-kg or per-dozen listing price against the closest APMC modal price.
   * APMC prices are reported per Quintal (100 kg).
   */
  getPriceComparisonForCrop(apmcCropKey, farmerPrice, unit = 'kg') {
    if (isLiveMode) {
      return null;
    }
    const db = readDemoDb();
    return this.computeComparisonFromRows(db.marketPrices, apmcCropKey, farmerPrice, unit);
  },
};
