import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, XCircle } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { adminService } from '../../services/adminService';
import { formatDateTimeShort } from '../../utils/formatters';
import { ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

export default function AdminReportsPage() {
  const { dataVersion, refreshData, notify } = useApp();
  const [loadState, setLoadState] = useState({ key: null, reports: [], error: '' });

  useEffect(() => {
    let active = true;
    adminService
      .fetchReports()
      .then((list) => {
        if (active) setLoadState({ key: dataVersion, reports: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: dataVersion,
            reports: [],
            error: err.message || 'Unable to load governance reports.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const loading = loadState.key !== dataVersion;
  const reports = loadState.reports;
  const error = loadState.error;

  const handleStatus = async (id, status) => {
    try {
      await adminService.updateReportStatusAsync(id, status);
      refreshData();
      notify(`Report ${id} marked as ${status}.`);
    } catch (err) {
      notify(err.message || 'Unable to update report status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Reports &amp; Quality Disputes
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Investigate flagged price anomalies, listing accuracy complaints, and delivery alerts.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-32 rounded-2xl agri-skeleton-pulse" />
          <div className="h-32 rounded-2xl agri-skeleton-pulse" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to Load Reports" message={error} />
      ) : (
        <div className="space-y-4">
        {reports.map((rep) => (
          <article
            key={rep.id}
            className="rounded-2xl border border-[#E2DACB] bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#526258]">{rep.id}</span>
                  <StatusBadge status={rep.status} />
                  <span className="rounded-full bg-[#FAF8F3] border border-[#E2DACB] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                    Severity: {rep.severity}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#1B4332] mt-1">
                  {rep.type} — {rep.targetTitle}
                </h2>
                <p className="text-xs text-[#526258]">
                  Reported by {rep.reporterName} · {formatDateTimeShort(rep.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {rep.status !== 'Investigating' && rep.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(rep.id, 'Investigating')}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#1E2923]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Investigate
                  </button>
                )}
                {rep.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(rep.id, 'Resolved')}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Resolve
                  </button>
                )}
                {rep.status !== 'Dismissed' && rep.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(rep.id, 'Dismissed')}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs font-semibold text-[#4B5563]"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Dismiss
                  </button>
                )}
              </div>
            </div>

            <p className="rounded-xl bg-[#FAF8F3] px-4 py-2.5 text-sm text-[#37483D] border border-[#EFE9DC]">
              {rep.reason}
            </p>
          </article>
        ))}
        </div>
      )}
    </div>
  );
}
