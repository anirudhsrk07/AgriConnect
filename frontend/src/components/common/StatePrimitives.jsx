import { AlertCircle, Database, RefreshCw, Sprout } from 'lucide-react';
import { DATA_DISCLAIMER } from '../../data/karnatakaMockData';
import { isSupabaseConfigured } from '../../config/env';

export function DemoBanner({ compact = false, extraText }) {
  if (isSupabaseConfigured) return null;
  return (
    <div
      role="note"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8E7DC] bg-[#EDF7F0] px-4 ${
        compact ? 'py-2 text-xs' : 'py-2.5 text-sm'
      } text-[#1B4332]`}
    >
      <div className="flex items-center gap-2.5">
        <Database className="h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
        <span>
          <strong className="font-semibold">Demo Mode:</strong>{' '}
          {extraText || DATA_DISCLAIMER}
        </span>
      </div>
      <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2D6A4F] border border-[#CBE2D2]">
        FastAPI &amp; Supabase Ready
      </span>
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    'In Stock': 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    'Low Stock': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    'Pre-Harvest': 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    'Out of Stock': 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    Pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Accepted: 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    Dispatched: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    Completed: 'bg-[#1B4332] text-white border-[#143326]',
    Cancelled: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
    Rejected: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    Verified: 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    approved: 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    flagged: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    Active: 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    Suspended: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    Open: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    Investigating: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    Resolved: 'bg-[#D8F3DC] text-[#1B4332] border-[#B7E4C7]',
    Dismissed: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
  };
  const cls = styles[status] || 'bg-[#F2ECE0] text-[#1E2923] border-[#E2DACB]';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

export function EmptyState({
  icon: Icon = Sprout,
  title = 'No matching results found',
  description = 'Try clearing active filters or adjusting your search query.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7CEBD] bg-white/80 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF7F0] text-[#2D6A4F]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-[#1B4332]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#526258]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  message = 'A temporary issue interrupted loading data. Please try again.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#F2C8C4] bg-[#FEF7F6] px-6 py-10 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#991B1B]">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-[#7F1D1D]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#991B1B]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#991B1B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7F1D1D] transition-colors"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry Request
        </button>
      )}
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div>
      <p className="visually-hidden" role="status">
        Loading agricultural produce listings…
      </p>
      <div
        aria-busy="true"
        aria-hidden="true"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-2xl border border-[#E2DACB] bg-white p-4 space-y-4"
          >
            <div className="aspect-[16/10] w-full rounded-xl agri-skeleton-pulse" />
            <div className="space-y-2.5">
              <div className="h-5 w-4/5 rounded-md agri-skeleton-pulse" />
              <div className="h-4 w-2/3 rounded-md agri-skeleton-pulse" />
              <div className="flex justify-between pt-2">
                <div className="h-6 w-24 rounded-md agri-skeleton-pulse" />
                <div className="h-9 w-28 rounded-xl agri-skeleton-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div aria-busy="true" aria-hidden="true" className="space-y-3 rounded-2xl border border-[#E2DACB] bg-white p-5">
      <div className="h-8 w-full rounded-lg agri-skeleton-pulse" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-12 w-full rounded-lg agri-skeleton-pulse" />
      ))}
    </div>
  );
}
