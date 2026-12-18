import { useEffect, useState } from 'react';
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
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { productService } from '../../services/productService';
import { marketPriceService } from '../../services/marketPriceService';
import { formatINR } from '../../utils/formatters';
import { ErrorState } from '../../components/common/StatePrimitives';

export default function FarmerPriceComparisonPage() {
  const { user, dataVersion } = useApp();
  const farmerId = isLiveMode ? user?.farmerId : user?.farmerId || 'farmer-1';
  const loadKey = `${farmerId || 'none'}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, comparisons: [], error: '' });

  useEffect(() => {
    let active = true;
    if (isLiveMode && !farmerId) {
      Promise.resolve().then(() => {
        if (active) setLoadState({ key: loadKey, comparisons: [], error: '' });
      });
      return () => {
        active = false;
      };
    }
    Promise.all([
      productService.getProducts({ farmerId, includeUnapproved: true }),
      marketPriceService.getMarketPrices(),
    ])
      .then(([items, prices]) => {
        if (!active) return;
        const enriched = items.map((p) => ({
          product: p,
          apmc: marketPriceService.computeComparisonFromRows(prices, p.apmcCropKey, p.price, p.unit),
        }));
        setLoadState({ key: loadKey, comparisons: enriched, error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            comparisons: [],
            error: err.message || 'Unable to load market comparison data.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, farmerId]);

  const loading = loadState.key !== loadKey;
  const comparisons = loadState.comparisons;
  const error = loadState.error;

  const chartData = comparisons
    .filter((c) => c.apmc)
    .map((c) => ({
      name: c.product.name.split('(')[0].trim().slice(0, 22),
      farmerPrice: c.product.price,
      apmcModal: c.apmc.modalPerKg,
      apmcMax: c.apmc.maxPerKg,
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Market Price Comparison (Farm-Gate vs. APMC)
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Benchmark your listing prices against Karnataka regulated APMC modal rates.
        </p>
      </div>

      <div
        role="note"
        className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs sm:text-sm text-[#92400E]"
      >
        <strong className="font-bold">Sample APMC Benchmark Dataset:</strong> Benchmark comparisons use
        stored Karnataka APMC demonstration prices (₹/kg derived from ₹/Quintal). Verify timestamps and
        data source labels in the Market Prices board before pricing.
      </div>

      {loading && (
        <div className="h-44 rounded-2xl agri-skeleton-pulse" aria-busy="true" />
      )}

      {!loading && error && (
        <ErrorState title="Unable to load market comparison" message={error} />
      )}

      {!loading && !error && chartData.length > 0 && (
        <section className="rounded-2xl border border-[#E2DACB] bg-white p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#1B4332] mb-4">
            Your Price vs. APMC Modal &amp; Max Rate (₹ / kg)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="name" tick={{ fill: '#526258', fontSize: 12 }} />
                <YAxis tick={{ fill: '#526258', fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(val) => `₹${val}/kg`} />
                <Legend />
                <Bar dataKey="farmerPrice" name="Your Direct Rate (₹/kg)" fill="#1B4332" radius={[6, 6, 0, 0]} />
                <Bar dataKey="apmcModal" name="APMC Modal (₹/kg)" fill="#52B788" radius={[6, 6, 0, 0]} />
                <Bar dataKey="apmcMax" name="APMC Max (₹/kg)" fill="#D97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {comparisons.map(({ product, apmc }) => (
          <div
            key={product.id}
            className="rounded-2xl border border-[#E2DACB] bg-white p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#1B4332]">{product.name}</h3>
                <p className="text-xs text-[#526258]">{product.category} · Listed at {formatINR(product.price)}/{product.unit}</p>
              </div>
              {apmc && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    apmc.deltaPct >= 0 ? 'bg-[#D8F3DC] text-[#1B4332]' : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {apmc.deltaPct >= 0 ? `+${apmc.deltaPct}%` : `${apmc.deltaPct}%`} vs APMC Modal
                </span>
              )}
            </div>

            {apmc ? (
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF8F3] p-3 text-xs border border-[#EFE9DC]">
                <div>
                  <span className="text-[#526258] block">APMC Min</span>
                  <strong className="text-[#1E2923] tabular-nums">₹{apmc.minPerKg}/kg</strong>
                </div>
                <div>
                  <span className="text-[#526258] block">APMC Modal</span>
                  <strong className="text-[#1B4332] tabular-nums">₹{apmc.modalPerKg}/kg</strong>
                </div>
                <div>
                  <span className="text-[#526258] block">APMC Max</span>
                  <strong className="text-[#1E2923] tabular-nums">₹{apmc.maxPerKg}/kg</strong>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#526258] rounded-xl bg-[#FAF8F3] p-3">
                No direct APMC quintal benchmark linked for unit “{product.unit}”.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
