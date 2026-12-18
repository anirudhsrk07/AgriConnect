import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flag, PackageCheck, ShieldCheck, ShoppingCart, Users } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { adminService } from '../../services/adminService';
import { formatINR } from '../../utils/formatters';
import KpiCard from '../../components/common/KpiCard';
import { ErrorState } from '../../components/common/StatePrimitives';

export default function AdminOverviewPage() {
  const { dataVersion } = useApp();
  const [loadState, setLoadState] = useState({ key: null, analytics: null, error: '' });

  useEffect(() => {
    let active = true;
    adminService
      .fetchPlatformAnalytics()
      .then((data) => {
        if (active) setLoadState({ key: dataVersion, analytics: data, error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: dataVersion,
            analytics: null,
            error: err.message || 'Unable to load platform analytics.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const loading = loadState.key !== dataVersion;
  const analytics = loadState.analytics;
  const error = loadState.error;

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-9 w-72 rounded-xl agri-skeleton-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl agri-skeleton-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-2xl agri-skeleton-pulse" />
      </div>
    );
  }

  if (error || !analytics) {
    return <ErrorState title="Analytics Unavailable" message={error} />;
  }

  const { summary, monthlySeries, categoryBreakdown } = analytics;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Platform Analytics &amp; Operations
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Monitor grower verification, active produce supply, order volume, and governance reports.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          label="Registered Users"
          value={summary.totalUsers}
          subtext="Consumers, retailers & growers"
          icon={Users}
          accent="green"
        />
        <KpiCard
          label="Verified Farmers"
          value={`${summary.verifiedFarmers} / ${summary.totalFarmers}`}
          subtext="FPO & field-verified"
          icon={ShieldCheck}
          accent="forest"
        />
        <KpiCard
          label="Active Listings"
          value={summary.activeListings}
          trendLabel={summary.pendingModeration ? `${summary.pendingModeration} review` : 'All clear'}
          trendPositive={summary.pendingModeration === 0}
          icon={PackageCheck}
          accent="blue"
        />
        <KpiCard
          label="Order Volume"
          value={formatINR(summary.totalOrderValue)}
          subtext={`${summary.totalOrders} tracked requests`}
          icon={ShoppingCart}
          accent="green"
        />
        <KpiCard
          label="Open Reports"
          value={summary.openReports}
          trendPositive={summary.openReports === 0}
          subtext="Quality & price alerts"
          icon={Flag}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 rounded-2xl border border-[#E2DACB] bg-white p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-[#1B4332]">
              Monthly Direct Trade Volume (₹ GMV — Demo Trend)
            </h2>
            <p className="text-xs text-[#526258]">
              Cumulative monthly purchase request value routed directly to farmers
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="month" tick={{ fill: '#526258', fontSize: 12 }} />
                <YAxis
                  tick={{ fill: '#526258', fontSize: 12 }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Area
                  type="monotone"
                  dataKey="gmv"
                  name="Direct GMV (₹)"
                  stroke="#1B4332"
                  fill="#D8F3DC"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 rounded-2xl border border-[#E2DACB] bg-white p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-[#1B4332]">
              Active Listings by Produce Category
            </h2>
            <p className="text-xs text-[#526258]">
              Live count from the demonstration marketplace database
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#526258', fontSize: 12 }} />
                <YAxis
                  dataKey="category"
                  type="category"
                  width={120}
                  tick={{ fill: '#1E2923', fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Listings" fill="#2D6A4F" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
