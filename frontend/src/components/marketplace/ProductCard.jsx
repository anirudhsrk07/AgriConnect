import { Link } from 'react-router-dom';
import { Calendar, Heart, Leaf, MapPin, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { formatDateShort, formatINR, formatNumberIN } from '../../utils/formatters';
import { StatusBadge } from '../common/StatePrimitives';

export default function ProductCard({ product, showSaveButton = true }) {
  const { savedIds, toggleSaved } = useApp();
  const isSaved = savedIds.includes(product.id);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2DACB] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B7D6C2] hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2ECE0]">
        <Link to={`/marketplace/${product.id}`} className="block h-full w-full">
          <img
            src={product.image}
            alt={`${product.name} from ${product.farmName} in ${product.district}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StatusBadge status={product.availability} />
          {product.isOrganic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B4332]/90 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
              <Leaf className="h-3 w-3 text-[#74C69D]" aria-hidden="true" />
              Natural / Organic
            </span>
          )}
        </div>

        {showSaveButton && (
          <button
            type="button"
            onClick={() => toggleSaved(product.id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className={`absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
              isSaved
                ? 'bg-[#1B4332] border-[#1B4332] text-white'
                : 'bg-white/95 border-[#E2DACB] text-[#526258] hover:text-[#1B4332]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2D6A4F]">
          <span>{product.category}</span>
          <span className="inline-flex items-center gap-1 text-[#526258]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Harvest {formatDateShort(product.harvestDate)}
          </span>
        </div>

        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#1E2923]">
          <Link
            to={`/marketplace/${product.id}`}
            className="hover:text-[#2D6A4F] transition-colors"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-[#526258]">{product.variety}</p>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#FAF8F3] px-3 py-2 border border-[#EFE9DC]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-xs">
            <p className="truncate font-semibold text-[#1E2923]">
              {product.farmerName} · {product.farmName}
            </p>
            <p className="flex items-center gap-1 truncate text-[#526258]">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {product.taluk}, {product.district} ({product.pinCode})
            </p>
          </div>
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-[#F2ECE0]">
          <div>
            <p className="text-xl font-bold text-[#1B4332] tabular-nums">
              {formatINR(product.price)}
              <span className="text-xs font-medium text-[#526258]"> / {product.unit}</span>
            </p>
            <p className="text-xs text-[#526258] tabular-nums">
              {formatNumberIN(product.availableQty)} {product.unit} left · Min {product.minOrderQty} {product.unit}
            </p>
          </div>

          <Link
            to={`/marketplace/${product.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#2D6A4F] transition-colors shrink-0"
          >
            View Lot
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
