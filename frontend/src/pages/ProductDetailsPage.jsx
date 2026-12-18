import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Heart,
  Leaf,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { productService } from '../services/productService';
import { marketPriceService } from '../services/marketPriceService';
import { orderService } from '../services/orderService';
import { messageService } from '../services/messageService';
import { formatDateShort, formatINR, formatNumberIN } from '../utils/formatters';
import { ErrorState, StatusBadge } from '../components/common/StatePrimitives';
import ModalDialog from '../components/common/ModalDialog';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, savedIds, toggleSaved, refreshData, notify } = useApp();

  const [loadState, setLoadState] = useState({
    id: null,
    product: null,
    apmcComparison: null,
    error: '',
  });

  // Purchase request form state
  const [quantity, setQuantity] = useState(1);
  const [buyerSegment, setBuyerSegment] = useState(user?.buyerSegment || 'Retailer');
  const [deliveryMode, setDeliveryMode] = useState('Direct Farm Van Delivery');
  const [notes, setNotes] = useState('');
  const [buyerName, setBuyerName] = useState(user?.name || 'Ananya Deshpande');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || '+91 98801 55219');
  const [buyerLocation, setBuyerLocation] = useState(
    user?.address || 'Indiranagar, Bengaluru (560038)',
  );
  const [requestSuccess, setRequestSuccess] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Contact Farmer modal state
  const [contactOpen, setContactOpen] = useState(false);
  const [messageText, setMessageText] = useState('');

  useEffect(() => {
    let active = true;
    productService
      .getProductById(id)
      .then(async (item) => {
        if (!active) return;
        if (!item) {
          setLoadState({
            id,
            product: null,
            apmcComparison: null,
            error: 'This harvest listing was not found or has been removed.',
          });
        } else {
          let apmcComparison = null;
          try {
            apmcComparison = await marketPriceService.fetchPriceComparison(
              item.apmcCropKey,
              item.price,
              item.unit,
            );
          } catch {
            // Benchmark is optional
          }
          if (!active) return;
          setLoadState({ id, product: item, apmcComparison, error: '' });
          setQuantity(item.minOrderQty || 1);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            id,
            product: null,
            apmcComparison: null,
            error: err.message || 'Unable to load product details.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const loading = loadState.id !== id;
  const product = loadState.product;
  const apmcComparison = loadState.apmcComparison;
  const error = loadState.error;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" aria-busy="true">
          <div className="lg:col-span-6 aspect-[4/3] rounded-3xl agri-skeleton-pulse" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-3/4 rounded-xl agri-skeleton-pulse" />
            <div className="h-6 w-1/2 rounded-xl agri-skeleton-pulse" />
            <div className="h-44 w-full rounded-2xl agri-skeleton-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState title="Product Listing Unavailable" message={error} onRetry={() => navigate('/marketplace')} />
      </div>
    );
  }

  const isSaved = savedIds.includes(product.id);

  const handlePurchaseRequest = async (e) => {
    e.preventDefault();
    if (quantity < product.minOrderQty) {
      notify(`Minimum order quantity for this lot is ${product.minOrderQty} ${product.unit}.`, 'error');
      return;
    }
    if (quantity > product.availableQty) {
      notify(`Requested quantity exceeds available stock (${product.availableQty} ${product.unit}).`, 'error');
      return;
    }

    try {
      setSubmittingRequest(true);
      const req = await orderService.createPurchaseRequest({
        productId: product.id,
        farmerId: product.farmerId,
        unit: product.unit,
        unitPrice: product.price,
        quantity,
        buyerId: user?.id || 'user-customer-1',
        buyerName,
        buyerSegment,
        buyerPhone,
        buyerLocation,
        deliveryMode,
        notes,
      });
      setRequestSuccess(req);
      refreshData();
      notify(`Purchase request ${req.id} sent to ${product.farmerName}!`);
    } catch (err) {
      notify(err.message || 'Unable to submit purchase request.', 'error');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSendContactMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    try {
      await messageService.sendMessageAsync({
        farmerId: product.farmerId,
        farmerName: product.farmerName,
        farmName: product.farmName,
        buyerId: user?.id || 'user-customer-1',
        buyerName: user?.name || buyerName,
        productId: product.id,
        productName: product.name,
        senderRole: 'customer',
        senderName: user?.name || buyerName,
        text: messageText,
      });
      setMessageText('');
      setContactOpen(false);
      refreshData();
      notify(`Direct message delivered to ${product.farmerName}.`);
    } catch (err) {
      notify(err.message || 'Unable to send message right now.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#2D6A4F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Marketplace
        </Link>

        <button
          type="button"
          onClick={() => toggleSaved(product.id)}
          aria-pressed={isSaved}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
            isSaved
              ? 'bg-[#1B4332] border-[#1B4332] text-white'
              : 'bg-white border-[#D4CAB8] text-[#1B4332] hover:bg-[#FAF8F3]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          {isSaved ? 'Saved in Wishlist' : 'Save Produce'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Image & Produce Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="overflow-hidden rounded-3xl border border-[#E2DACB] bg-white shadow-xs">
            <div className="relative aspect-[16/10] w-full bg-[#F2ECE0]">
              <img
                src={product.image}
                alt={`${product.name} — ${product.variety}`}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <StatusBadge status={product.availability} />
                {product.isOrganic && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1B4332]/90 px-3 py-1 text-xs font-semibold text-white">
                    <Leaf className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                    Natural / Organic Grown
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                  {product.category} · {product.variety}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
                  {product.name}
                </h1>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-[#37483D]">
                {product.description}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-2xl bg-[#FAF8F3] p-3.5 border border-[#EFE9DC]">
                  <p className="text-[11px] font-semibold uppercase text-[#526258]">Farm-Gate Rate</p>
                  <p className="mt-1 text-lg font-bold text-[#1B4332] tabular-nums">
                    {formatINR(product.price)}/{product.unit}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-3.5 border border-[#EFE9DC]">
                  <p className="text-[11px] font-semibold uppercase text-[#526258]">Available Stock</p>
                  <p className="mt-1 text-lg font-bold text-[#1E2923] tabular-nums">
                    {formatNumberIN(product.availableQty)} {product.unit}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-3.5 border border-[#EFE9DC]">
                  <p className="text-[11px] font-semibold uppercase text-[#526258]">Harvest Date</p>
                  <p className="mt-1 text-sm font-bold text-[#1E2923] flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                    {formatDateShort(product.harvestDate)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F3] p-3.5 border border-[#EFE9DC]">
                  <p className="text-[11px] font-semibold uppercase text-[#526258]">Grade / Shelf Life</p>
                  <p className="mt-1 text-xs font-bold text-[#1E2923]">{product.grade}</p>
                  <p className="text-[11px] text-[#526258]">{product.shelfLife}</p>
                </div>
              </div>

              {product.highlights?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {product.highlights.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF7F0] px-3 py-1 text-xs font-semibold text-[#1B4332]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* APMC Market Benchmark Comparison */}
          {apmcComparison && (
            <div className="rounded-3xl border border-[#CBE2D2] bg-[#EDF7F0] p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#1B4332]">
                    Karnataka APMC Price Transparency
                  </h2>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2D6A4F]">
                  {apmcComparison.marketName}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl bg-white p-3 border border-[#D8E7DC]">
                  <p className="text-xs text-[#526258]">APMC Min – Max</p>
                  <p className="mt-0.5 font-bold text-[#1E2923] tabular-nums">
                    ₹{apmcComparison.minPerKg} – ₹{apmcComparison.maxPerKg} / kg
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 border border-[#D8E7DC]">
                  <p className="text-xs text-[#526258]">APMC Modal Rate</p>
                  <p className="mt-0.5 font-bold text-[#1B4332] tabular-nums">
                    ₹{apmcComparison.modalPerKg} / kg (₹{formatNumberIN(apmcComparison.modalPerQuintal)}/qtl)
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 border border-[#D8E7DC]">
                  <p className="text-xs text-[#526258]">Direct Farmer vs Modal</p>
                  <p className="mt-0.5 font-bold text-[#2D6A4F] tabular-nums">
                    {apmcComparison.deltaPct > 0 ? `+${apmcComparison.deltaPct}%` : `${apmcComparison.deltaPct}%`} vs Mandi Modal
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#37483D]">
                Source: {apmcComparison.source} · Last updated {apmcComparison.lastUpdated}. Direct farm-gate pricing eliminates multi-tier broker commissions while giving buyers fresher harvest grading.
              </p>
            </div>
          )}

          {/* Grower Card */}
          <div className="rounded-3xl border border-[#E2DACB] bg-white p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1B4332] text-[#D8F3DC]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#1B4332]">
                      {product.farmerName} · {product.farmName}
                    </h2>
                    {product.farmer?.verified && <StatusBadge status="Verified" />}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#526258]">
                    <MapPin className="h-4 w-4 text-[#2D6A4F]" aria-hidden="true" />
                    {product.taluk}, {product.district} District · PIN {product.pinCode}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1B4332] bg-[#FAF8F3] px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#D8F3DC] transition-colors shrink-0"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Contact Farmer
              </button>
            </div>

            {product.farmer && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EFE9DC] text-xs text-[#526258]">
                <div>
                  <span className="font-semibold text-[#1E2923] block">Acreage &amp; Practice</span>
                  {product.farmer.acreage} · {product.farmer.farmingMethod}
                </div>
                <div>
                  <span className="font-semibold text-[#1E2923] block">Fulfilled Orders</span>
                  {product.farmer.fulfilledOrders} direct dispatches ({product.farmer.rating}★)
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                  <span className="font-semibold text-[#1E2923]">
                    {product.farmer.phone || 'Message farmer for direct contact'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Purchase Request Panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-7 shadow-xs space-y-5">
          <div className="border-b border-[#EFE9DC] pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Direct Farm Procurement
            </p>
            <h2 className="font-display text-2xl font-bold text-[#1B4332] mt-1">
              Submit Purchase Request
            </h2>
            <p className="mt-1 text-xs text-[#526258]">
              Minimum lot: {product.minOrderQty} {product.unit} · No platform commission fees.
            </p>
          </div>

          {requestSuccess ? (
            <div className="rounded-2xl border border-[#B7E4C7] bg-[#EDF7F0] p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-[#1B4332]">
                <CheckCircle2 className="h-6 w-6 text-[#2D6A4F]" aria-hidden="true" />
                <div>
                  <h3 className="font-bold text-base">Request {requestSuccess.id} Sent!</h3>
                  <p className="text-xs text-[#37483D]">
                    {product.farmerName} has received your request for {requestSuccess.quantity} {product.unit}.
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white p-3.5 text-sm space-y-1 border border-[#D8E7DC]">
                <p className="flex justify-between">
                  <span className="text-[#526258]">Total Estimated Value:</span>
                  <strong className="text-[#1B4332] tabular-nums">
                    {formatINR(requestSuccess.totalAmount)}
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-[#526258]">Status:</span>
                  <StatusBadge status={requestSuccess.status} />
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/customer/requests"
                  className="flex-1 inline-flex items-center justify-center rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
                >
                  Track in Customer Portal
                </Link>
                <button
                  type="button"
                  onClick={() => setRequestSuccess(null)}
                  className="rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B4332]"
                >
                  New Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePurchaseRequest} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="req-qty" className="block text-xs font-bold uppercase text-[#526258]">
                    Quantity ({product.unit})
                  </label>
                  <input
                    id="req-qty"
                    type="number"
                    min={product.minOrderQty}
                    max={product.availableQty}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="req-segment" className="block text-xs font-bold uppercase text-[#526258]">
                    Buyer Type
                  </label>
                  <select
                    id="req-segment"
                    value={buyerSegment}
                    onChange={(e) => setBuyerSegment(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm"
                  >
                    <option value="Consumer">Consumer / Household</option>
                    <option value="Retailer">Retail Store / Apartment</option>
                    <option value="Wholesaler">Wholesaler / Bulk</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="req-delivery" className="block text-xs font-bold uppercase text-[#526258]">
                  Fulfillment Preference
                </label>
                <select
                  id="req-delivery"
                  value={deliveryMode}
                  onChange={(e) => setDeliveryMode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2.5 text-sm"
                >
                  <option value="Direct Farm Van Delivery">Direct Farm Van Delivery</option>
                  <option value="Farm-Gate Pickup">Farm-Gate Pickup (Zero Freight)</option>
                  <option value="FPO Shared Tempo">FPO Shared Logistics Tempo</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="req-name" className="block text-xs font-bold uppercase text-[#526258]">
                    Buyer Name
                  </label>
                  <input
                    id="req-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="req-phone" className="block text-xs font-bold uppercase text-[#526258]">
                    Contact Phone
                  </label>
                  <input
                    id="req-phone"
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="req-location" className="block text-xs font-bold uppercase text-[#526258]">
                  Delivery Address / PIN
                </label>
                <input
                  id="req-location"
                  type="text"
                  required
                  value={buyerLocation}
                  onChange={(e) => setBuyerLocation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="req-notes" className="block text-xs font-bold uppercase text-[#526258]">
                  Harvest / Packing Instructions (Optional)
                </label>
                <textarea
                  id="req-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Prefer 25 kg ventilated crates, morning dispatch..."
                  className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF8F3] p-4 border border-[#E2DACB] space-y-1.5">
                <div className="flex justify-between text-xs text-[#526258]">
                  <span>Unit Price × Quantity</span>
                  <span className="tabular-nums">
                    {formatINR(product.price)} × {quantity} {product.unit}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#1B4332] pt-1 border-t border-[#E2DACB]">
                  <span>Estimated Direct Total</span>
                  <span className="tabular-nums">{formatINR(product.price * quantity)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingRequest}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#2D6A4F] transition-colors"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                {submittingRequest ? 'Sending Request…' : 'Send Purchase Request'}
              </button>
            </form>
          )}
        </aside>
      </div>

      {/* Contact Farmer Native Modal */}
      <ModalDialog
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Message ${product.farmerName}`}
        subtitle={`${product.farmName} · ${product.taluk}, ${product.district}`}
      >
        <form onSubmit={handleSendContactMessage} className="space-y-4">
          <div>
            <label htmlFor="contact-msg" className="block text-sm font-semibold text-[#1E2923]">
              Inquiry regarding {product.name}
            </label>
            <textarea
              id="contact-msg"
              rows={4}
              required
              autoFocus
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Ask about harvest moisture, bulk crate discounts, or pickup timings..."
              className="mt-2 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] p-3.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="rounded-xl border border-[#D4CAB8] px-4 py-2.5 text-sm font-semibold text-[#526258] hover:bg-[#FAF8F3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              Send Message
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
