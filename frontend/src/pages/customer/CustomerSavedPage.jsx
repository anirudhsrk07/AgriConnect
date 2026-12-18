import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { productService } from '../../services/productService';
import ProductCard from '../../components/marketplace/ProductCard';
import { EmptyState, ErrorState } from '../../components/common/StatePrimitives';

export default function CustomerSavedPage() {
  const { savedIds, dataVersion } = useApp();
  const loadKey = `${savedIds.join(',')}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, savedProducts: [], error: '' });
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    productService
      .getProducts()
      .then((all) => {
        if (active) {
          setLoadState({
            key: loadKey,
            savedProducts: (all || []).filter((p) => savedIds.includes(p.id)),
            error: '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            savedProducts: [],
            error: err.message || 'Unable to load saved products.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, savedIds]);

  const loading = loadState.key !== loadKey;
  const savedProducts = loadState.savedProducts;
  const error = loadState.error;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Saved Products
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Quickly re-order seasonal harvests from your bookmarked Karnataka farms.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl agri-skeleton-pulse" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Saved Products Unavailable" message={error} />
      ) : savedProducts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved produce lots yet"
          description="Tap the heart icon on any marketplace listing to save it here for rapid restocking."
          actionLabel="Browse Marketplace"
          onAction={() => navigate('/marketplace')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
