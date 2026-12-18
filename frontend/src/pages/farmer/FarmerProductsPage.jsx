import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, PlusCircle, Trash2 } from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { productService } from '../../services/productService';
import { formatDateShort, formatINR, formatNumberIN } from '../../utils/formatters';
import { EmptyState, ErrorState, StatusBadge } from '../../components/common/StatePrimitives';
import ModalDialog from '../../components/common/ModalDialog';
import FarmerProductForm from '../../components/farmer/FarmerProductForm';

export default function FarmerProductsPage() {
  const navigate = useNavigate();
  const { user, dataVersion, refreshData, notify } = useApp();
  const farmerId = isLiveMode ? user?.farmerId : user?.farmerId || 'farmer-1';

  const loadKey = `${farmerId || 'none'}:${dataVersion}`;
  const [loadState, setLoadState] = useState({ key: null, products: [], error: '' });
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);

  useEffect(() => {
    let active = true;
    if (isLiveMode && !farmerId) {
      Promise.resolve().then(() => {
        if (active) setLoadState({ key: loadKey, products: [], error: '' });
      });
      return () => {
        active = false;
      };
    }
    productService
      .getProducts({ farmerId, includeUnapproved: true })
      .then((list) => {
        if (active) setLoadState({ key: loadKey, products: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: loadKey,
            products: [],
            error: err.message || 'Unable to load your produce listings.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, farmerId]);

  const loading = loadState.key !== loadKey;
  const products = loadState.products;
  const error = loadState.error;

  const handleUpdate = async (updates) => {
    if (!editingProduct) return;
    try {
      await productService.updateProduct(editingProduct.id, updates);
      setEditingProduct(null);
      refreshData();
      notify('Produce listing updated.');
    } catch (err) {
      notify(err.message || 'Unable to update produce listing.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deletingProduct) return;
    try {
      await productService.deleteProduct(deletingProduct.id);
      setDeletingProduct(null);
      refreshData();
      notify('Produce listing deleted from inventory.', 'info');
    } catch (err) {
      notify(err.message || 'Unable to delete produce listing.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            My Produce Inventory
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Edit quantities, update farm-gate rates, or remove sold-out harvest lots.
          </p>
        </div>

        <Link
          to="/farmer/add-product"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add Product
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-72 rounded-2xl agri-skeleton-pulse" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Inventory Unavailable" message={error} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No produce listed yet"
          description="Publish your first harvest lot so nearby buyers and wholesalers can send purchase requests."
          actionLabel="Add First Product"
          onAction={() => navigate('/farmer/add-product')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {products.map((p) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E2DACB] bg-white shadow-xs"
            >
              <div className="relative aspect-[16/10] bg-[#F2ECE0]">
                <img
                  src={p.image}
                  alt={p.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <StatusBadge status={p.availability} />
                  <StatusBadge status={p.moderationStatus} />
                </div>
              </div>

              <div className="flex-1 p-5 flex flex-col space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[#2D6A4F]">{p.category}</p>
                  <h2 className="text-base font-bold text-[#1E2923] mt-0.5">{p.name}</h2>
                  <p className="text-xs text-[#526258]">
                    {p.taluk}, {p.district} ({p.pinCode}) · Harvest {formatDateShort(p.harvestDate)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAF8F3] p-3 text-xs border border-[#EFE9DC]">
                  <div>
                    <span className="text-[#526258] block">Price</span>
                    <strong className="text-sm text-[#1B4332] tabular-nums">
                      {formatINR(p.price)} / {p.unit}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#526258] block">Available Stock</span>
                    <strong className="text-sm text-[#1E2923] tabular-nums">
                      {formatNumberIN(p.availableQty)} {p.unit}
                    </strong>
                  </div>
                </div>

                <div className="mt-auto pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Lot
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingProduct(p)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-3 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Edit Produce Modal */}
      <ModalDialog
        open={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        title="Edit Produce Listing"
        subtitle={editingProduct?.name}
        maxWidthClass="max-w-2xl"
      >
        {editingProduct && (
          <FarmerProductForm
            initialData={editingProduct}
            submitLabel="Save Changes"
            onSubmit={handleUpdate}
            onCancel={() => setEditingProduct(null)}
          />
        )}
      </ModalDialog>

      {/* Delete Confirmation Native Modal */}
      <ModalDialog
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Remove Produce Listing?"
        subtitle="This removes the lot from the public marketplace."
      >
        {deletingProduct && (
          <div className="space-y-4">
            <p className="text-sm text-[#37483D]">
              Are you sure you want to delete <strong>{deletingProduct.name}</strong> ({formatNumberIN(deletingProduct.availableQty)} {deletingProduct.unit})?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setDeletingProduct(null)}
                className="rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E2923]"
              >
                Keep Listing
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-xl bg-[#991B1B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7F1D1D]"
              >
                Delete Listing
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
