import { useEffect, useState } from 'react';
import { Check, ClipboardList, Truck, X } from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { orderService } from '../../services/orderService';
import { formatDateTimeShort, formatINR } from '../../utils/formatters';
import { EmptyState, ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

const STATUS_TABS = ['All', 'Pending', 'Accepted', 'Dispatched', 'Completed', 'Rejected'];

export default function FarmerOrdersPage() {
  const { user, dataVersion, refreshData, notify } = useApp();
  const farmerId = isLiveMode ? user?.farmerId : user?.farmerId || 'farmer-1';

  const [statusFilter, setStatusFilter] = useState('All');
  const loadKey = `${farmerId || 'none'}:${statusFilter}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, orders: [], error: '' });

  useEffect(() => {
    let active = true;
    if (isLiveMode && !farmerId) {
      Promise.resolve().then(() => {
        if (active) setLoadState({ key: loadKey, orders: [], error: '' });
      });
      return () => {
        active = false;
      };
    }
    orderService
      .getPurchaseRequests({ farmerId, status: statusFilter })
      .then((list) => {
        if (active) setLoadState({ key: loadKey, orders: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            orders: [],
            error: err.message || 'Unable to load purchase requests.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, farmerId, statusFilter]);

  const loading = loadState.key !== loadKey;
  const orders = loadState.orders;
  const error = loadState.error;

  const updateStatus = async (id, nextStatus) => {
    try {
      await orderService.updatePurchaseRequestStatus(id, nextStatus);
      refreshData();
      notify(`Order ${id} marked as ${nextStatus}.`);
    } catch (err) {
      notify(err.message || 'Unable to update purchase request.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Purchase Requests &amp; Order Management
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Review buyer requests, confirm harvest availability, and update dispatch progress.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              statusFilter === tab
                ? 'bg-[#1B4332] text-white'
                : 'bg-white border border-[#E2DACB] text-[#37483D] hover:bg-[#F2ECE0]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-32 rounded-2xl agri-skeleton-pulse" />
          <div className="h-32 rounded-2xl agri-skeleton-pulse" />
        </div>
      ) : error ? (
        <ErrorState title="Purchase Requests Unavailable" message={error} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={`No ${statusFilter === 'All' ? '' : statusFilter.toLowerCase()} orders`}
          description="Purchase requests submitted by consumers, retailers, and wholesalers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <article
              key={ord.id}
              className="rounded-2xl border border-[#E2DACB] bg-white p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                <img
                  src={ord.productImage}
                  alt={ord.productName}
                  className="h-16 w-16 rounded-xl object-cover shrink-0 bg-[#F2ECE0]"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#526258]">{ord.id}</span>
                    <StatusBadge status={ord.status} />
                    <span className="rounded-full bg-[#FAF8F3] border border-[#E2DACB] px-2.5 py-0.5 text-xs font-medium text-[#37483D]">
                      {ord.deliveryMode}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#1B4332]">{ord.productName}</h2>
                  <p className="text-xs text-[#526258]">
                    Buyer: <strong className="text-[#1E2923]">{ord.buyerName}</strong> ({ord.buyerSegment}) · {ord.buyerLocation} · {ord.buyerPhone}
                  </p>
                  {ord.notes && (
                    <p className="text-xs text-[#37483D] bg-[#FAF8F3] rounded-lg px-3 py-1.5 border border-[#EFE9DC]">
                      Note: “{ord.notes}”
                    </p>
                  )}
                  <p className="text-[11px] text-[#6B7A70]">
                    Requested {formatDateTimeShort(ord.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#EFE9DC]">
                <div className="lg:text-right">
                  <p className="text-lg font-bold text-[#1B4332] tabular-nums">
                    {formatINR(ord.totalAmount)}
                  </p>
                  <p className="text-xs text-[#526258] tabular-nums">
                    {ord.quantity} {ord.unit} @ {formatINR(ord.unitPrice)}/{ord.unit}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ord.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateStatus(ord.id, 'Accepted')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Accept Request
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(ord.id, 'Rejected')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-3.5 py-2 text-xs font-semibold text-[#991B1B]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Decline
                      </button>
                    </>
                  )}
                  {ord.status === 'Accepted' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(ord.id, 'Dispatched')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#075985] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0369A1]"
                    >
                      <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Dispatched
                    </button>
                  )}
                  {ord.status === 'Dispatched' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(ord.id, 'Completed')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
