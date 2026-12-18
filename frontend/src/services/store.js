import {
  INITIAL_FARMERS,
  INITIAL_MARKET_PRICES,
  INITIAL_MESSAGES,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASE_REQUESTS,
  INITIAL_REPORTS,
  INITIAL_USERS,
} from '../data/karnatakaMockData';

const DB_STORAGE_KEY = 'agriconnect_demo_db_v1';

function createSeedState() {
  return {
    version: 1,
    isDemoData: true,
    products: structuredClone(INITIAL_PRODUCTS),
    farmers: structuredClone(INITIAL_FARMERS),
    marketPrices: structuredClone(INITIAL_MARKET_PRICES),
    users: structuredClone(INITIAL_USERS),
    purchaseRequests: structuredClone(INITIAL_PURCHASE_REQUESTS),
    messages: structuredClone(INITIAL_MESSAGES),
    reports: structuredClone(INITIAL_REPORTS),
    savedProductIds: {
      'user-customer-1': ['prod-101', 'prod-105', 'prod-106'],
    },
  };
}

export function readDemoDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.products)) {
      const seed = createSeedState();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function writeDemoDb(nextState) {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Handle private mode / quota errors gracefully
  }
  return nextState;
}

export function resetDemoDb() {
  const seed = createSeedState();
  return writeDemoDb(seed);
}
