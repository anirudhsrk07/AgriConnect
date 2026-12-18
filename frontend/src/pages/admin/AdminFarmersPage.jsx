import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { adminService } from '../../services/adminService';
import { ErrorState, StatusBadge } from '../../components/common/StatePrimitives';

export default function AdminFarmersPage() {
  const { dataVersion, refreshData, notify } = useApp();
  const [loadState, setLoadState] = useState({ key: null, farmers: [], error: '' });

  useEffect(() => {
    let active = true;
    adminService
      .fetchFarmers()
      .then((list) => {
        if (active) setLoadState({ key: dataVersion, farmers: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: dataVersion,
            farmers: [],
            error: err.message || 'Unable to load farmer registry.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const loading = loadState.key !== dataVersion;
  const farmers = loadState.farmers;
  const error = loadState.error;

  const handleVerification = async (farmerId, nextStatus) => {
    try {
      const f = await adminService.verifyFarmer(farmerId, nextStatus);
      refreshData();
      notify(`${f.farmName} verification set to ${nextStatus}.`);
    } catch (err) {
      notify(err.message || 'Unable to update verification status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Farmer &amp; FPO Verification Management
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Verify Karnataka farm identities, FPO credentials, and PIN code accuracy before marketplace promotion.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="h-36 rounded-2xl agri-skeleton-pulse" />
          <div className="h-36 rounded-2xl agri-skeleton-pulse" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to Load Farmers" message={error} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {farmers.map((f) => (
          <article
            key={f.id}
            className="rounded-2xl border border-[#E2DACB] bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#1B4332]">{f.farmName}</h2>
                  <p className="text-xs font-medium text-[#526258]">
                    Grower: {f.name} · {f.phone}
                  </p>
                </div>
                <StatusBadge status={f.verificationStatus} />
              </div>

              <p className="flex items-center gap-1.5 text-xs text-[#2D6A4F] font-medium">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {f.village}, {f.taluk}, {f.district} ({f.pinCode}) · {f.acreage}
              </p>

              <p className="text-xs leading-relaxed text-[#37483D]">{f.bio}</p>

              <div className="flex flex-wrap gap-1.5">
                {f.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-full bg-[#FAF8F3] border border-[#E2DACB] px-2.5 py-0.5 text-[11px] font-medium text-[#526258]"
                  >
                    {cert}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE9DC] pt-3">
              <span className="text-xs text-[#526258]">
                Fulfilled: <strong>{f.fulfilledOrders}</strong> orders ({f.rating}★)
              </span>
              <div className="flex gap-2">
                {f.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => handleVerification(f.id, 'Verified')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve &amp; Verify
                  </button>
                )}
                {f.verificationStatus !== 'Suspended' && (
                  <button
                    type="button"
                    onClick={() => handleVerification(f.id, 'Suspended')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-3 py-1.5 text-xs font-semibold text-[#991B1B]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Suspend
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
