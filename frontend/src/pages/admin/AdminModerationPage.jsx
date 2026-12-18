import { useEffect, useState } from 'react';
import { Check, Flag, Trash2 } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { adminService } from '../../services/adminService';
import { productService } from '../../services/productService';
import { formatINR, formatNumberIN } from '../../utils/formatters';
import { ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

export default function AdminModerationPage() {
  const { dataVersion, refreshData, notify } = useApp();
  const [loadState, setLoadState] = useState({ key: null, products: [], error: '' });
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    let active = true;
    productService
      .getProducts({ includeUnapproved: true })
      .then((list) => {
        if (active) setLoadState({ key: dataVersion, products: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: dataVersion,
            products: [],
            error: err.message || 'Unable to load produce listings for moderation.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const loading = loadState.key !== dataVersion;
  const products = loadState.products;
  const error = loadState.error;

  const filtered = products.filter((p) => filter === 'All' || p.moderationStatus === filter);

  const handleModerate = async (id, status) => {
    try {
      await adminService.moderateProduct(id, status);
      refreshData();
      notify(`Listing ${id} set to ${status}.`);
    } catch (err) {
      notify(err.message || 'Unable to moderate product listing.', 'error');
    }
  };

  const handleRemove = async (id) => {
    try {
      await productService.deleteProduct(id);
      refreshData();
      notify(`Listing ${id} removed by moderation.`, 'info');
    } catch (err) {
      notify(err.message || 'Unable to remove product listing.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Product Listing Moderation
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Audit newly submitted produce lots, resolve photo mismatches, and approve verified harvests.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'All', label: 'All Listings' },
          { id: 'approved', label: 'Approved' },
          { id: 'pending', label: 'Pending Review' },
          { id: 'flagged', label: 'Flagged' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? 'bg-[#1B4332] text-white'
                : 'bg-white border border-[#E2DACB] text-[#37483D] hover:bg-[#F2ECE0]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <div className="h-28 rounded-2xl agri-skeleton-pulse" />
          <div className="h-28 rounded-2xl agri-skeleton-pulse" />
        </div>
      ) : error ? (
        <ErrorState title="Moderation Queue Unavailable" message={error} />
      ) : (
        <div className="space-y-3.5">
        {filtered.map((p) => (
          <article
            key={p.id}
            className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#E2DACB] bg-white p-4 shadow-xs"
          >
            <div className="flex items-start gap-4">
              <img
                src={p.image}
                alt={p.name}
                className="h-16 w-20 rounded-xl object-cover shrink-0 bg-[#F2ECE0]"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.moderationStatus} />
                  <span className="text-xs font-semibold text-[#2D6A4F]">{p.category}</span>
                </div>
                <h2 className="text-base font-bold text-[#1E2923] mt-1">{p.name}</h2>
                <p className="text-xs text-[#526258]">
                  {p.farmerName} ({p.farmName}) · {p.district} · {formatINR(p.price)}/{p.unit} · {formatNumberIN(p.availableQty)} {p.unit}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {p.moderationStatus !== 'approved' && (
                <button
                  type="button"
                  onClick={() => handleModerate(p.id, 'approved')}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Approve
                </button>
              )}
              {p.moderationStatus !== 'flagged' && (
                <button
                  type="button"
                  onClick={() => handleModerate(p.id, 'flagged')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-semibold text-[#92400E]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Flag
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemove(p.id)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-3 py-2 text-xs font-semibold text-[#991B1B]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </article>
        ))}
        </div>
      )}
    </div>
  );
}
