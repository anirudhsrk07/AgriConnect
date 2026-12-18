export default function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  trendLabel,
  trendPositive = true,
  accent = 'green',
}) {
  const iconColors = {
    green: 'bg-[#EDF7F0] text-[#2D6A4F]',
    forest: 'bg-[#1B4332] text-[#D8F3DC]',
    amber: 'bg-[#FEF3C7] text-[#92400E]',
    blue: 'bg-[#E0F2FE] text-[#075985]',
  };

  return (
    <div className="rounded-2xl border border-[#E2DACB] bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#526258]">{label}</p>
          <p className="mt-2 text-2xl font-bold text-[#1B4332] tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconColors[accent] || iconColors.green}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {(subtext || trendLabel) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {trendLabel && (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold ${
                trendPositive
                  ? 'bg-[#D8F3DC] text-[#1B4332]'
                  : 'bg-[#FEE2E2] text-[#991B1B]'
              }`}
            >
              {trendLabel}
            </span>
          )}
          {subtext && <span className="text-[#526258]">{subtext}</span>}
        </div>
      )}
    </div>
  );
}
