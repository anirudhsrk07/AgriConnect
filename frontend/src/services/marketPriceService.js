import { env } from '../config/env';
import { apiClient } from './apiClient';
import { readDemoDb } from './store';

export const marketPriceService = {
  async getMarketPrices(filters = {}) {
    if (!env.useMockData) {
      const res = await apiClient.get('/market-prices', { params: filters });
      return res.data;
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

  /**
   * Compares a farmer's per-kg or per-dozen listing price against the closest APMC modal price.
   * APMC prices are reported per Quintal (100 kg).
   */
  getPriceComparisonForCrop(apmcCropKey, farmerPrice, unit = 'kg') {
    const db = readDemoDb();
    const match =
      db.marketPrices.find((m) => m.commodity.toLowerCase() === String(apmcCropKey || '').toLowerCase()) ||
      db.marketPrices.find((m) =>
        String(apmcCropKey || '')
          .toLowerCase()
          .includes(m.commodity.toLowerCase().split(' ')[0]),
      );

    if (!match || unit === 'dozen') return null;

    const modalPerKg = Number((match.modalPrice / 100).toFixed(2));
    const minPerKg = Number((match.minPrice / 100).toFixed(2));
    const maxPerKg = Number((match.maxPrice / 100).toFixed(2));
    const deltaPct = Number((((farmerPrice - modalPerKg) / modalPerKg) * 100).toFixed(1));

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
    };
  },
};
