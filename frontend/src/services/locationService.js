import { isLiveMode } from '../config/env';
import { KARNATAKA_PIN_COORDINATES } from '../data/karnatakaMockData';
import { apiClient } from './apiClient';
import { readDemoDb } from './store';

/**
 * Great-circle Haversine distance in kilometers between two {lat, lng} points.
 */
export function calculateHaversineKm(a, b) {
  if (!a || !b) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(1));
}

export function resolveLocationQuery(query) {
  const cleaned = String(query || '').trim();
  if (!cleaned) return null;

  if (KARNATAKA_PIN_COORDINATES[cleaned]) {
    return {
      ...KARNATAKA_PIN_COORDINATES[cleaned],
      matchedBy: 'PIN Code',
      query: cleaned,
    };
  }

  const lower = cleaned.toLowerCase();
  const entry = Object.entries(KARNATAKA_PIN_COORDINATES).find(
    ([pin, info]) =>
      pin.startsWith(lower) ||
      info.place.toLowerCase().includes(lower) ||
      info.district.toLowerCase().includes(lower),
  );

  if (entry) {
    return {
      ...entry[1],
      pinCode: entry[0],
      matchedBy: 'Town / District',
      query: cleaned,
    };
  }

  return null;
}

export const locationService = {
  getPinDirectory() {
    return Object.entries(KARNATAKA_PIN_COORDINATES).map(([pinCode, info]) => ({
      pinCode,
      ...info,
    }));
  },

  getNearbyFarmersAndMarkets({ query = '', coordinates = null, maxDistanceKm = null } = {}) {
    const db = readDemoDb();
    const resolved = coordinates
      ? { place: 'Your Current Coordinates', lat: coordinates.lat, lng: coordinates.lng, matchedBy: 'GPS' }
      : resolveLocationQuery(query);

    const refCoords = resolved ? { lat: resolved.lat, lng: resolved.lng } : null;
    const lowerQ = query.trim().toLowerCase();

    let farmers = db.farmers.map((farmer) => {
      const products = db.products.filter(
        (p) => p.farmerId === farmer.id && p.moderationStatus === 'approved',
      );
      const distanceKm = refCoords ? calculateHaversineKm(refCoords, farmer.coordinates) : null;
      return {
        ...farmer,
        products,
        distanceKm,
      };
    });

    if (!refCoords && lowerQ) {
      farmers = farmers.filter(
        (f) =>
          f.village.toLowerCase().includes(lowerQ) ||
          f.taluk.toLowerCase().includes(lowerQ) ||
          f.district.toLowerCase().includes(lowerQ) ||
          f.pinCode.includes(lowerQ) ||
          f.farmName.toLowerCase().includes(lowerQ) ||
          f.name.toLowerCase().includes(lowerQ),
      );
    }

    if (refCoords && maxDistanceKm) {
      farmers = farmers.filter((f) => f.distanceKm === null || f.distanceKm <= maxDistanceKm);
    }

    if (refCoords) {
      farmers.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    // Deduplicate APMC yards by marketName
    const marketMap = new Map();
    for (const mp of db.marketPrices) {
      if (!marketMap.has(mp.marketName)) {
        marketMap.set(mp.marketName, {
          marketName: mp.marketName,
          district: mp.district,
          pinCode: mp.pinCode,
          coordinates: mp.coordinates,
          commodities: [mp.commodity],
          distanceKm: refCoords ? calculateHaversineKm(refCoords, mp.coordinates) : null,
          lastUpdated: mp.lastUpdated,
        });
      } else {
        marketMap.get(mp.marketName).commodities.push(mp.commodity);
      }
    }

    let markets = Array.from(marketMap.values());
    if (!refCoords && lowerQ) {
      markets = markets.filter(
        (m) =>
          m.marketName.toLowerCase().includes(lowerQ) ||
          m.district.toLowerCase().includes(lowerQ) ||
          m.pinCode.includes(lowerQ),
      );
    }
    if (refCoords) {
      markets.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    // Map-ready GeoJSON FeatureCollection for drop-in Leaflet / Mapbox GL integration
    const geoJson = {
      type: 'FeatureCollection',
      features: [
        ...farmers.map((f) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [f.coordinates.lng, f.coordinates.lat] },
          properties: { id: f.id, kind: 'farmer', name: f.farmName, district: f.district, pinCode: f.pinCode },
        })),
        ...markets.map((m) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [m.coordinates.lng, m.coordinates.lat] },
          properties: { id: m.marketName, kind: 'apmc', name: m.marketName, district: m.district, pinCode: m.pinCode },
        })),
      ],
    };

    return {
      referenceLocation: resolved,
      farmers,
      markets,
      geoJson,
    };
  },

  async fetchNearbyFarmersAndMarkets({ query = '', coordinates = null, maxDistanceKm = null } = {}) {
    if (!isLiveMode) {
      return this.getNearbyFarmersAndMarkets({ query, coordinates, maxDistanceKm });
    }
    const params = {};
    if (query && query.trim()) params.query = query.trim();
    if (coordinates && typeof coordinates.lat === 'number' && typeof coordinates.lng === 'number') {
      params.lat = coordinates.lat;
      params.lng = coordinates.lng;
    }
    if (maxDistanceKm && Number(maxDistanceKm) > 0) {
      params.maxDistanceKm = Number(maxDistanceKm);
    }
    const { data } = await apiClient.get('/nearby', { params });
    return data;
  },
};
