import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, RotateCcw, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { marketPriceService } from '../services/marketPriceService';
import { formatINR, formatNumberIN } from '../utils/formatters';
import SortableTable from '../components/common/SortableTable';
import { EmptyState, ErrorState } from '../components/common/StatePrimitives';

export default function MarketPricesPage() {
  const [reloadKey, setReloadKey] = useState(0);
  const [loadState, setLoadState] = useState({ key: null, rows: [], error: '' });
  const [query, setQuery] = useState('');
  const [commodityFilter, setCommodityFilter] = useState('All');
  const [marketFilter, setMarketFilter] = useState('All');
  const [unitMode, setUnitMode] = useState('quintal'); // 'quintal' | 'kg'
  const [selectedRowId, setSelectedRowId] = useState('mp-1');

  useEffect(() => {
    let active = true;
    marketPriceService
      .getMarketPrices()
      .then((data) => {
        if (!active) return;
        setLoadState({ key: reloadKey, rows: data || [], error: '' });
        if (data?.length) {
          setSelectedRowId((prev) => (data.some((d) => d.id === prev) ? prev : data[0].id));
        }
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: reloadKey,
            rows: [],
            error: err.message || 'Unable to load APMC market prices.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const loading = loadState.key !== reloadKey;
  const allRows = loadState.rows;
  const error = loadState.error;

  const commodities = useMemo(
    () => ['All', ...new Set(allRows.map((r) => r.commodity))],
    [allRows],
  );
  const markets = useMemo(
    () => ['All', ...new Set(allRows.map((r) => r.marketName))],
    [allRows],
  );

  const filteredRows = useMemo(() => {
    return allRows.filter((r) => {
      const matchComm = commodityFilter === 'All' || r.commodity === commodityFilter;
      const matchMkt = marketFilter === 'All' || r.marketName === marketFilter;
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        r.commodity.toLowerCase().includes(q) ||
        r.variety.toLowerCase().includes(q) ||
        r.marketName.toLowerCase().includes(q) ||
        r.district.toLowerCase().includes(q);
      return matchComm && matchMkt && matchQ;
    });
  }, [allRows, commodityFilter, marketFilter, query]);

  const activeChartRecord = useMemo(() => {
    return (
      filteredRows.find((r) => r.id === selectedRowId) ||
      filteredRows[0] ||
      allRows[0] ||
      null
    );
  }, [filteredRows, selectedRowId, allRows]);

  const divisor = unitMode === 'kg' ? 100 : 1;
  const unitSuffix = unitMode === 'kg' ? '/kg' : '/qtl';

  const chartSeries = useMemo(() => {
    if (!activeChartRecord) return [];
    return activeChartRecord.history.map((pt) => ({
      date: pt.date,
      min: Number((pt.min / divisor).toFixed(2)),
      modal: Number((pt.modal / divisor).toFixed(2)),
      max: Number((pt.max / divisor).toFixed(2)),
    }));
  }, [activeChartRecord, divisor]);

  const comparisonBars = useMemo(() => {
    return filteredRows.slice(0, 8).map((r) => ({
      label: `${r.commodity.split(' ')[0]} (${r.district.slice(0, 6)})`,
      modal: Number((r.modalPrice / divisor).toFixed(2)),
      min: Number((r.minPrice / divisor).toFixed(2)),
      max: Number((r.maxPrice / divisor).toFixed(2)),
    }));
  }, [filteredRows, divisor]);

  const columns = [
    {
      key: 'commodity',
      label: 'Commodity & Variety',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setSelectedRowId(r.id)}
          className="text-left group"
        >
          <p className="font-bold text-[#1B4332] group-hover:underline">{r.commodity}</p>
          <p className="text-xs text-[#526258]">{r.variety}</p>
        </button>
      ),
    },
    {
      key: 'marketName',
      label: 'Market & Location',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1E2923]">{r.marketName}</p>
          <p className="text-xs text-[#526258]">
            {r.district} ({r.pinCode})
          </p>
        </div>
      ),
    },
    {
      key: 'minPrice',
      label: `Min (${unitSuffix})`,
      type: 'number',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-[#526258]">
          {formatINR(r.minPrice / divisor)}
        </span>
      ),
    },
    {
      key: 'modalPrice',
      label: `Modal (${unitSuffix})`,
      type: 'number',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="font-bold text-[#1B4332] tabular-nums">
          {formatINR(r.modalPrice / divisor)}
        </span>
      ),
    },
    {
      key: 'maxPrice',
      label: `Max (${unitSuffix})`,
      type: 'number',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-[#1E2923]">
          {formatINR(r.maxPrice / divisor)}
        </span>
      ),
    },
    {
      key: 'trendPct',
      label: '7d Trend',
      type: 'number',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
            r.trendPct >= 0
              ? 'bg-[#D8F3DC] text-[#1B4332]'
              : 'bg-[#FEE2E2] text-[#991B1B]'
          }`}
        >
          {r.trendPct >= 0 ? (
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
          ) : (
            <TrendingDown className="h-3 w-3" aria-hidden="true" />
          )}
          {r.trendPct >= 0 ? `+${r.trendPct}%` : `${r.trendPct}%`}
        </span>
      ),
    },
    {
      key: 'lastUpdated',
      label: 'Updated & Source',
      sortable: true,
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-[#1E2923]">{r.lastUpdated}</p>
          <p className="text-[11px] text-[#526258]">{r.source}</p>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6" aria-busy="true">
        <div className="h-10 w-72 rounded-xl agri-skeleton-pulse" />
        <div className="h-64 rounded-2xl agri-skeleton-pulse" />
        <div className="h-72 rounded-2xl agri-skeleton-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          title="Unable to Load APMC Market Prices"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Clear Demo Label */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
            Agricultural Market Information System
          </p>
          <h1 className="font-display text-3xl font-bold text-[#1B4332] mt-1">
            Karnataka Market Price Board
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Inspect minimum, modal, and maximum wholesale rates across major Karnataka APMC yards.
          </p>
        </div>

        {/* Unit Toggle */}
        <div
          role="group"
          aria-label="Price display unit"
          className="inline-flex rounded-xl border border-[#D4CAB8] bg-white p-1 self-start"
        >
          <button
            type="button"
            onClick={() => setUnitMode('quintal')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              unitMode === 'quintal'
                ? 'bg-[#1B4332] text-white'
                : 'text-[#526258] hover:text-[#1B4332]'
            }`}
          >
            ₹ / Quintal (100 kg)
          </button>
          <button
            type="button"
            onClick={() => setUnitMode('kg')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              unitMode === 'kg'
                ? 'bg-[#1B4332] text-white'
                : 'text-[#526258] hover:text-[#1B4332]'
            }`}
          >
            ₹ / kg Equivalent
          </button>
        </div>
      </div>

      {/* Prominent Demo Data Notice */}
      <div
        role="note"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-3.5 text-sm text-[#92400E]"
      >
        <div className="flex items-start gap-3">
          <Database className="h-5 w-5 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
          <div>
            <strong className="font-bold">Demonstration Market Data Notice:</strong> All crop prices,
            arrival tonnes, and historical trends on this page are realistic sample records modeled
            after Karnataka Krishi Marata Vahini / APMC formats for project demonstration. Live
            Agmarknet / FastAPI ingestion plugs into <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs">marketPriceService.js</code>.
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl border border-[#E2DACB] bg-white p-4 shadow-xs">
        <search className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#526258]" aria-hidden="true" />
          <label htmlFor="mp-search" className="visually-hidden">
            Search crop or market
          </label>
          <input
            id="mp-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search crop, variety, market..."
            className="w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] py-2.5 pl-9 pr-3 text-sm"
          />
        </search>

        <div>
          <label htmlFor="mp-comm" className="visually-hidden">
            Filter by crop
          </label>
          <select
            id="mp-comm"
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium"
          >
            {commodities.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Commodities' : c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mp-mkt" className="visually-hidden">
            Filter by APMC market
          </label>
          <select
            id="mp-mkt"
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value)}
            className="w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium"
          >
            {markets.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Karnataka Markets' : m}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setQuery('');
            setCommodityFilter('All');
            setMarketFilter('All');
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#FAF8F3]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Filters
        </button>
      </div>

      {/* Historical Price & Cross-Market Charts */}
      {activeChartRecord && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-7 rounded-2xl border border-[#E2DACB] bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                  30-Day Historical Price Band (Demo)
                </p>
                <h2 className="font-display text-lg font-bold text-[#1B4332]">
                  {activeChartRecord.commodity} — {activeChartRecord.marketName}
                </h2>
              </div>

              <select
                aria-label="Select commodity record for historical chart"
                value={activeChartRecord.id}
                onChange={(e) => setSelectedRowId(e.target.value)}
                className="rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold"
              >
                {allRows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.commodity} ({r.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                  <XAxis dataKey="date" tick={{ fill: '#526258', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: '#526258', fontSize: 12 }}
                    tickFormatter={(v) => `₹${formatNumberIN(v)}`}
                  />
                  <Tooltip formatter={(val) => `${formatINR(val)} ${unitSuffix}`} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="max"
                    name={`Max (${unitSuffix})`}
                    stroke="#D97706"
                    fill="#FEF3C7"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="modal"
                    name={`Modal (${unitSuffix})`}
                    stroke="#1B4332"
                    fill="#D8F3DC"
                    strokeWidth={2.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="min"
                    name={`Min (${unitSuffix})`}
                    stroke="#526258"
                    fill="#FAF8F3"
                    strokeWidth={1.8}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="xl:col-span-5 rounded-2xl border border-[#E2DACB] bg-white p-6 shadow-xs">
            <div className="mb-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                Cross-Market Modal Snapshot
              </p>
              <h2 className="font-display text-lg font-bold text-[#1B4332]">
                Current Modal Price Comparison ({unitSuffix})
              </h2>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonBars} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                  <XAxis type="number" tick={{ fill: '#526258', fontSize: 11 }} />
                  <YAxis
                    dataKey="label"
                    type="category"
                    width={110}
                    tick={{ fill: '#1E2923', fontSize: 11 }}
                  />
                  <Tooltip formatter={(val) => `${formatINR(val)} ${unitSuffix}`} />
                  <Bar dataKey="modal" name={`Modal (${unitSuffix})`} fill="#2D6A4F" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Sortable APMC Price Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#1B4332]">
            Daily Market Price Table ({filteredRows.length} records)
          </h2>
          <p className="text-xs text-[#526258]">
            Click any commodity name to update the historical trend chart above
          </p>
        </div>

        <SortableTable
          caption="Karnataka APMC Market Crop Prices (Demonstration Dataset)"
          columns={columns}
          rows={filteredRows}
          initialSortKey="commodity"
          emptyContent={
            <EmptyState
              title="No matching APMC crop records"
              description="Clear the commodity or market filter to view all Karnataka market prices."
              actionLabel="Show All Markets"
              onAction={() => {
                setQuery('');
                setCommodityFilter('All');
                setMarketFilter('All');
              }}
            />
          }
        />
      </section>
    </div>
  );
}
