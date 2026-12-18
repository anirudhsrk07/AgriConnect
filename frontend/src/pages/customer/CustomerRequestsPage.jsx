import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { orderService } from '../../services/orderService';
import { formatDateTimeShort, formatINR } from '../../utils/formatters';
import { EmptyState, ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

const STEPS = ['Pending', 'Accepted', 'Dispatched', 'Completed'];

export default function CustomerRequestsPage() {
  const { user, dataVersion, refreshData, notify } = useApp();
  const buyerId = isLiveMode ? user?.id : user?.id || 'user-customer-1';

  const [filter, setFilter] = useState('All');
  const loadKey = `${buyerId || 'none'}:${filter}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, requests: [], error: '' });

  useEffect(() => {
    let active = true;
    if (isLiveMode && !buyerId) {
      Promise.resolve().then(() => {
        if (active) setLoadState({ key: loadKey, requests: [], error: '' });
      });
      return () => {
        active = false;
      };
    }
    orderService
      .getPurchaseRequests({ buyerId, status: filter })
      .then((list) => {
        if (active) setLoadState({ key: loadKey, requests: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            requests: [],
            error: err.message || 'Unable to load purchase requests.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, buyerId, filter]);

  const loading = loadState.key !== loadKey;
  const requests = loadState.requests;
  const error = loadState.error;

  const handleCancel = async (id) => {
    try {
      await orderService.updatePurchaseRequestStatus(id, 'Cancelled');
      refreshData();
      notify(`Purchase request ${id} cancelled.`, 'info');
    } catch (err) {
      notify(err.message || 'Unable to cancel purchase request.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          My Purchase Requests &amp; Order Status
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Track live approval, farm dispatch, and completion milestones for your requests.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['All', 'Pending', 'Accepted', 'Dispatched', 'Completed', 'Cancelled'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              filter === tab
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
          <div className="h-36 rounded-2xl agri-skeleton-pulse" />
          <div className="h-36 rounded-2xl agri-skeleton-pulse" />
        </div>
      ) : error ? (
        <ErrorState title="Purchase Requests Unavailable" message={error} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No purchase requests in this status"
          description="Submit a purchase request from any marketplace product page to track it here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const activeStep = STEPS.indexOf(req.status);
            const isTerminated = req.status === 'Cancelled' || req.status === 'Rejected';

            return (
              <article
                key={req.id}
                className="rounded-2xl border border-[#E2DACB] bg-white p-5 sm:p-6 shadow-xs space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={req.productImage}
                      alt={req.productName}
                      className="h-16 w-16 rounded-xl object-cover shrink-0 bg-[#F2ECE0]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#526258]">{req.id}</span>
                        <StatusBadge status={req.status} />
                        <span className="text-xs text-[#526258]">
                          Updated {formatDateTimeShort(req.updatedAt)}
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-[#1B4332] mt-1">
                        <Link to={`/marketplace/${req.productId}`} className="hover:underline">
                          {req.productName}
                        </Link>
                      </h2>
                      <p className="text-xs text-[#526258]">
                        Farmer: {req.farmerName} ({req.farmLocation}) · {req.deliveryMode}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                    <div>
                      <p className="text-lg font-bold text-[#1B4332] tabular-nums">
                        {formatINR(req.totalAmount)}
                      </p>
                      <p className="text-xs text-[#526258] tabular-nums">
                        {req.quantity} {req.unit} @ {formatINR(req.unitPrice)}/{req.unit}
                      </p>
                    </div>
                    {req.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(req.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#F2C8C4] bg-[#FEF7F6] px-3 py-1.5 text-xs font-semibold text-[#991B1B]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>

                {/* Order Status Progress Stepper */}
                {!isTerminated && (
                  <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#EFE9DC]">
                    {[
                      { label: 'Requested', icon: Clock },
                      { label: 'Farmer Accepted', icon: PackageCheck },
                      { label: 'Dispatched', icon: Truck },
                      { label: 'Delivered', icon: CheckCircle2 },
                    ].map((st, idx) => {
                      const reached = activeStep >= idx;
                      return (
                        <div
                          key={st.label}
                          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                            reached
                              ? 'bg-[#D8F3DC] text-[#1B4332]'
                              : 'bg-[#FAF8F3] text-[#78877D]'
                          }`}
                        >
                          <st.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{st.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
