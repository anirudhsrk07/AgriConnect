import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BadgeIndianRupee,
  ClipboardList,
  Package,
  PlusCircle,
  Warehouse,
} from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { FARMER_MONTHLY_SALES_SERIES } from '../../data/karnatakaMockData';
import { productService } from '../../services/productService';
import { orderService } from '../../services/orderService';
import { formatINR, formatNumberIN } from '../../utils/formatters';
import KpiCard from '../../components/common/KpiCard';
import { ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

export default function FarmerOverviewPage() {
  const { user, dataVersion, refreshData, notify } = useApp();
  const farmerId = isLiveMode ? user?.farmerId : user?.farmerId || 'farmer-1';

  const loadKey = `${farmerId || 'none'}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, products: [], orders: [], error: '' });

  useEffect(() => {
    let active = true;
    if (isLiveMode && !farmerId) {
      Promise.resolve().then(() => {
        if (active) setLoadState({ key: loadKey, products: [], orders: [], error: '' });
      });
      return () => {
        active = false;
      };
    }
    Promise.all([
      productService.getProducts({ farmerId, includeUnapproved: true }),
      orderService.getPurchaseRequests({ farmerId }),
    ])
      .then(([prods, reqs]) => {
        if (active) {
          setLoadState({ key: loadKey, products: prods || [], orders: reqs || [], error: '' });
        }
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            products: [],
            orders: [],
            error: err.message || 'Unable to load farmer overview metrics.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, farmerId]);

  const loading = loadState.key !== loadKey;
  const products = loadState.products;
  const orders = loadState.orders;
  const error = loadState.error;

  const totalInventory = products.reduce((sum, p) => sum + (Number(p.availableQty) || 0), 0);
  const pendingRequests = orders.filter((o) => o.status === 'Pending');
  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled' && o.status !== 'Rejected')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const liveMonthlySeries = (() => {
    if (!isLiveMode) return FARMER_MONTHLY_SALES_SERIES;
    const buckets = new Map();
    for (const o of orders) {
      if (o.status === 'Cancelled' || o.status === 'Rejected') continue;
      const month = String(o.createdAt || '').slice(0, 7) || 'Current';
      const val = Number(o.totalAmount || 0);
      const prev = buckets.get(month) || { month, directSales: 0, mandiEstimate: 0 };
      prev.directSales += val;
      prev.mandiEstimate += Math.round(val * 0.8);
      buckets.set(month, prev);
    }
    return Array.from(buckets.values()).sort((a, b) => a.month.localeCompare(b.month));
  })();

  const handleQuickStatus = async (orderId, status) => {
    try {
      await orderService.updatePurchaseRequestStatus(orderId, status);
      refreshData();
      notify(`Order ${orderId} updated to ${status}.`);
    } catch (err) {
      notify(err.message || 'Unable to update purchase request.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-9 w-72 rounded-xl agri-skeleton-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl agri-skeleton-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl agri-skeleton-pulse" />
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Farmer Overview Unavailable" message={error} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            Farmer Studio Overview
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Monitor active harvest inventory, incoming buyer requests, and direct sales realization.
          </p>
        </div>

        <Link
          to="/farmer/add-product"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors shrink-0"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          List New Harvest
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Products"
          value={products.length}
          subtext="Active & pending farm lots"
          icon={Package}
          accent="green"
        />
        <KpiCard
          label="Available Inventory"
          value={`${formatNumberIN(totalInventory)} units`}
          subtext="Across listed harvest crates/kg"
          icon={Warehouse}
          accent="forest"
        />
        <KpiCard
          label="Purchase Requests"
          value={orders.length}
          trendLabel={`${pendingRequests.length} pending`}
          trendPositive={pendingRequests.length > 0}
          subtext="Direct buyer inquiries"
          icon={ClipboardList}
          accent="amber"
        />
        <KpiCard
          label="Sales Summary"
          value={formatINR(totalSales)}
          trendLabel="+24% vs Mandi"
          subtext="Active & fulfilled orders"
          icon={BadgeIndianRupee}
          accent="blue"
        />
      </div>

      {/* Chart + Recent Requests */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 rounded-2xl border border-[#E2DACB] bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
                <h2 className="font-display text-lg font-bold text-[#1B4332]">
                Direct Sales vs. Estimated Mandi Realization (₹)
              </h2>
              <p className="text-xs text-[#526258]">
                {isLiveMode
                  ? 'Order-derived revenue compared against typical ~80% mandi net realization'
                  : '6-month demonstration trend illustrating middleman margin savings'}
              </p>
            </div>
            <span className="rounded-full bg-[#EDF7F0] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
              {isLiveMode ? 'Live Order Analytics' : 'Demo Analytics'}
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveMonthlySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="month" tick={{ fill: '#526258', fontSize: 12 }} />
                <YAxis
                  tick={{ fill: '#526258', fontSize: 12 }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2DACB',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="directSales" name="AgriConnect Direct (₹)" fill="#1B4332" radius={[6, 6, 0, 0]} />
                <Bar dataKey="mandiEstimate" name="Traditional Mandi Net (₹)" fill="#95D5B2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 rounded-2xl border border-[#E2DACB] bg-white p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-[#1B4332]">
              Recent Purchase Requests
            </h2>
            <Link
              to="/farmer/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:underline"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {orders.slice(0, 4).map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl border border-[#EFE9DC] bg-[#FAF8F3] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#1E2923]">{ord.productName}</p>
                    <p className="text-xs text-[#526258]">
                      {ord.buyerName} ({ord.buyerSegment}) · {ord.quantity} {ord.unit}
                    </p>
                  </div>
                  <StatusBadge status={ord.status} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-bold text-[#1B4332] tabular-nums">
                    {formatINR(ord.totalAmount)}
                  </span>
                  {ord.status === 'Pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(ord.id, 'Accepted')}
                        className="rounded-lg bg-[#1B4332] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(ord.id, 'Rejected')}
                        className="rounded-lg border border-[#D4CAB8] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B]"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
