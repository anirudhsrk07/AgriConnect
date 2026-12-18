import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Leaf,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { KARNATAKA_DISTRICTS, PRODUCT_CATEGORIES } from '../data/karnatakaMockData';
import { productService } from '../services/productService';
import { useApp } from '../context/useApp';
import ProductCard from '../components/marketplace/ProductCard';
import {
  DemoBanner,
  EmptyState,
  ErrorState,
  ProductGridSkeleton,
} from '../components/common/StatePrimitives';

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { dataVersion } = useApp();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [district, setDistrict] = useState('All');
  const [availability, setAvailability] = useState('All');
  const [maxPrice, setMaxPrice] = useState(750);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [retryToken, setRetryToken] = useState(0);

  const [fetchState, setFetchState] = useState({
    signature: '',
    products: [],
    error: '',
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const currentSignature = JSON.stringify({
    query,
    category,
    district,
    availability,
    maxPrice,
    organicOnly,
    sortBy,
    dataVersion,
    retryToken,
  });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await productService.getProducts({
          query,
          category,
          district,
          availability,
          maxPrice,
          organicOnly,
          sortBy,
        });
        if (active) {
          setFetchState({ signature: currentSignature, products: data, error: '' });
        }
      } catch (err) {
        if (active) {
          setFetchState({
            signature: currentSignature,
            products: [],
            error: err.message || 'Could not load marketplace produce.',
          });
        }
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, category, district, availability, maxPrice, organicOnly, sortBy, dataVersion, retryToken, currentSignature]);

  const loading = fetchState.signature !== currentSignature;
  const products = fetchState.products;
  const error = fetchState.error;

  const resetFilters = () => {
    setQuery('');
    setCategory('All');
    setDistrict('All');
    setAvailability('All');
    setMaxPrice(750);
    setOrganicOnly(false);
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
            Direct Farm Procurement
          </p>
          <h1 className="font-display text-3xl font-bold text-[#1B4332] mt-1">
            Karnataka Farmer Marketplace
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Filter fresh harvest lots by crop category, district, price ceiling, and availability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="inline-flex lg:hidden items-center justify-center gap-2 rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B4332]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {mobileFiltersOpen ? 'Hide Filters' : 'Filters & Price'}
        </button>
      </div>

      <DemoBanner compact />

      {/* Category Quick Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory('All')}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            category === 'All'
              ? 'bg-[#1B4332] text-white'
              : 'bg-white border border-[#E2DACB] text-[#37483D] hover:bg-[#F2ECE0]'
          }`}
        >
          All Crops
        </button>
        {PRODUCT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              category === c.id
                ? 'bg-[#1B4332] text-white'
                : 'bg-white border border-[#E2DACB] text-[#37483D] hover:bg-[#F2ECE0]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Filter Sidebar */}
        <aside
          aria-label="Marketplace filters"
          className={`lg:col-span-3 rounded-2xl border border-[#E2DACB] bg-white p-5 space-y-5 shadow-xs ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#EFE9DC] pb-3">
            <h2 className="font-display text-lg font-bold text-[#1B4332]">Filter Produce</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <search>
            <label htmlFor="market-search" className="block text-xs font-bold uppercase tracking-wider text-[#526258]">
              Search Crop / Farmer / PIN
            </label>
            <div className="relative mt-1.5">
              <Search className="absolute left-3 top-3 h-4 w-4 text-[#6B7A70]" aria-hidden="true" />
              <input
                id="market-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tomato, Ragi, Kolar..."
                className="w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
          </search>

          <div>
            <label htmlFor="filter-district" className="block text-xs font-bold uppercase tracking-wider text-[#526258]">
              Karnataka District
            </label>
            <select
              id="filter-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm"
            >
              <option value="All">All Districts</option>
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="filter-max-price" className="text-xs font-bold uppercase tracking-wider text-[#526258]">
                Max Price
              </label>
              <span className="text-sm font-bold text-[#1B4332] tabular-nums">
                Up to ₹{maxPrice} / unit
              </span>
            </div>
            <input
              id="filter-max-price"
              type="range"
              min={25}
              max={750}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B4332]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-[#526258]">
              <span>₹25</span>
              <span>₹350</span>
              <span>₹750+</span>
            </div>
          </div>

          <div>
            <label htmlFor="filter-availability" className="block text-xs font-bold uppercase tracking-wider text-[#526258]">
              Availability
            </label>
            <select
              id="filter-availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm"
            >
              <option value="All">All Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Pre-Harvest">Pre-Harvest</option>
            </select>
          </div>

          <div className="pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#EFE9DC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium text-[#1E2923]">
              <input
                type="checkbox"
                checked={organicOnly}
                onChange={(e) => setOrganicOnly(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
              <Leaf className="h-4 w-4 text-[#2D6A4F]" aria-hidden="true" />
              Natural / Organic Only
            </label>
          </div>
        </aside>

        {/* Product Listing Column */}
        <div className="lg:col-span-9 space-y-5">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2DACB] bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#526258]">
              <span className="font-bold text-[#1B4332]">{products.length}</span> harvest lots found
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EDF7F0] px-2.5 py-0.5 text-xs font-semibold text-[#1B4332]"
                >
                  “{query}”
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-semibold text-[#526258]">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2 text-sm font-medium text-[#1E2923]"
              >
                <option value="featured">Featured Lots</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="freshness">Harvest Date: Newest</option>
                <option value="stock_desc">Highest Stock Available</option>
              </select>
            </div>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => setRetryToken((t) => t + 1)} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching farm produce lots"
              description="Try widening the price range, switching districts, or clearing search terms."
              actionLabel="Reset All Filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
