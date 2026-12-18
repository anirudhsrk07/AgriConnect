import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  CheckCircle2,
  ClipboardCheck,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { productService } from '../../services/productService';
import { orderService } from '../../services/orderService';
import { formatINR } from '../../utils/formatters';
import KpiCard from '../../components/common/KpiCard';
import ProductCard from '../../components/marketplace/ProductCard';
import { ErrorState } from '../../components/common/StatePrimitives';

export default function CustomerOverviewPage() {
  const { user, savedIds, dataVersion } = useApp();
  const buyerId = isLiveMode ? user?.id : user?.id || 'user-customer-1';

  const [search, setSearch] = useState('');
  const loadKey = `${buyerId || 'none'}:${search}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, products: [], requests: [], error: '' });

  useEffect(() => {
    let active = true;
    const reqPromise =
      isLiveMode && !buyerId ? Promise.resolve([]) : orderService.getPurchaseRequests({ buyerId });
    Promise.all([productService.getProducts({ query: search }), reqPromise])
      .then(([list, reqs]) => {
        if (active) {
          setLoadState({
            key: loadKey,
            products: (list || []).slice(0, 6),
            requests: reqs || [],
            error: '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            products: [],
            requests: [],
            error: err.message || 'Unable to load customer dashboard.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, buyerId, search]);

  const loading = loadState.key !== loadKey;
  const products = loadState.products;
  const requests = loadState.requests;
  const error = loadState.error;

  const activeCount = requests.filter((r) => ['Pending', 'Accepted', 'Dispatched'].includes(r.status)).length;
  const completedCount = requests.filter((r) => r.status === 'Completed').length;
  const totalValue = requests.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            Welcome, {user?.name || 'Ananya Deshpande'}
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Browse farm-direct produce, manage saved lots, and track order fulfillment.
          </p>
        </div>

        <Link
          to="/marketplace"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] shrink-0"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          Open Full Marketplace
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Saved Produce Lots"
          value={savedIds.length}
          subtext="Bookmarked farm listings"
          icon={BookmarkCheck}
          accent="green"
        />
        <KpiCard
          label="Active Requests"
          value={activeCount}
          subtext="Pending / Accepted / In Transit"
          icon={Truck}
          accent="amber"
        />
        <KpiCard
          label="Completed Orders"
          value={completedCount}
          subtext="Delivered directly from farms"
          icon={CheckCircle2}
          accent="forest"
        />
        <KpiCard
          label="Total Direct Spend"
          value={formatINR(totalValue)}
          subtext="Zero broker commission"
          icon={ClipboardCheck}
          accent="blue"
        />
      </div>

      {/* Quick Browse Products inside Customer Dashboard */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1B4332]">
              Quick Browse Local Produce
            </h2>
            <p className="text-xs text-[#526258]">
              Search verified Karnataka harvests without leaving your dashboard.
            </p>
          </div>
          <search className="w-full sm:w-80">
            <label htmlFor="cust-browse-search" className="visually-hidden">
              Filter quick browse products
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#526258]" aria-hidden="true" />
              <input
                id="cust-browse-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search crop, district, farmer..."
                className="w-full rounded-xl border border-[#D4CAB8] bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </search>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-64 rounded-2xl agri-skeleton-pulse" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="Unable to Load Produce" message={error} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
