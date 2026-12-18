import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Sprout,
  Store,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { locationService } from '../services/locationService';
import { messageService } from '../services/messageService';
import { formatINR } from '../utils/formatters';
import { DemoBanner, EmptyState, ErrorState, StatusBadge } from '../components/common/StatePrimitives';
import ModalDialog from '../components/common/ModalDialog';

const QUICK_LOCATIONS = [
  { label: 'Kolar (563101)', query: '563101' },
  { label: 'Bengaluru (560022)', query: '560022' },
  { label: 'Mandya (571401)', query: '571401' },
  { label: 'Mysuru (570001)', query: '570001' },
  { label: 'Tiptur (572201)', query: '572201' },
  { label: 'Kodagu (571201)', query: '571201' },
  { label: 'Ballari (583101)', query: '583101' },
];

// Calibrated bounding box covering Karnataka state for map-ready SVG projection
const KA_BOUNDS = {
  minLat: 11.4,
  maxLat: 16.4,
  minLng: 73.9,
  maxLng: 78.7,
};

function projectToMap(coords) {
  const x = ((coords.lng - KA_BOUNDS.minLng) / (KA_BOUNDS.maxLng - KA_BOUNDS.minLng)) * 100;
  const y = 100 - ((coords.lat - KA_BOUNDS.minLat) / (KA_BOUNDS.maxLat - KA_BOUNDS.minLat)) * 100;
  return {
    x: Math.min(92, Math.max(8, x)),
    y: Math.min(92, Math.max(8, y)),
  };
}

export default function NearbyFarmersPage() {
  const [searchParams] = useSearchParams();
  const { user, dataVersion, refreshData, notify } = useApp();

  const [query, setQuery] = useState(searchParams.get('q') || '560022');
  const [gpsCoords, setGpsCoords] = useState(null);
  const [radiusKm, setRadiusKm] = useState(0); // 0 = all
  const [selectedPin, setSelectedPin] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);

  // Contact modal
  const [contactFarmer, setContactFarmer] = useState(null);
  const [msgText, setMsgText] = useState('');

  const loadKey = `${query}|${gpsCoords?.lat ?? ''},${gpsCoords?.lng ?? ''}|${radiusKm}|${dataVersion}`;
  const [loadState, setLoadState] = useState({
    key: null,
    results: {
      referenceLocation: null,
      farmers: [],
      markets: [],
      geoJson: { type: 'FeatureCollection', features: [] },
    },
    error: '',
  });

  useEffect(() => {
    let active = true;
    locationService
      .fetchNearbyFarmersAndMarkets({
        query,
        coordinates: gpsCoords,
        maxDistanceKm: radiusKm > 0 ? radiusKm : null,
      })
      .then((data) => {
        if (active) setLoadState({ key: loadKey, results: data, error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState((prev) => ({
            ...prev,
            key: loadKey,
            error: err.message || 'Unable to load nearby farmers and markets.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [loadKey, query, gpsCoords, radiusKm]);

  const loading = loadState.key !== loadKey;
  const results = loadState.results;
  const loadError = loadState.error;

  const activePin =
    selectedPin ||
    (results.farmers.length ? { kind: 'farmer', data: results.farmers[0] } : null);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setGpsCoords(null);
    setSelectedPin(null);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      notify('Browser geolocation is unavailable; enter a Karnataka PIN code instead.', 'error');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setQuery('');
        setGeoLoading(false);
        notify('Distances updated using your device coordinates.');
      },
      () => {
        setGeoLoading(false);
        notify('Location permission declined — showing PIN-based distance calculation.', 'info');
      },
      { timeout: 6000 },
    );
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!contactFarmer || !msgText.trim()) return;
    try {
      await messageService.sendMessageAsync({
        farmerId: contactFarmer.id,
        farmerName: contactFarmer.name,
        farmName: contactFarmer.farmName,
        buyerId: user?.id || 'user-customer-1',
        buyerName: user?.name || 'Ananya Deshpande',
        productName: `Direct Inquiry — ${contactFarmer.farmName}`,
        senderRole: 'customer',
        senderName: user?.name || 'Ananya Deshpande',
        text: msgText,
      });
      setMsgText('');
      setContactFarmer(null);
      refreshData();
      notify(`Message sent to ${contactFarmer.name}.`);
    } catch (err) {
      notify(err.message || 'Unable to deliver message right now.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
          Geo-Discovery &amp; Local Supply
        </p>
        <h1 className="font-display text-3xl font-bold text-[#1B4332] mt-1">
          Nearby Farmers &amp; APMC Markets
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Search by village, town, district, or 6-digit Karnataka PIN code to discover growers and nearest yards.
        </p>
      </div>

      <DemoBanner compact />

      {/* Search & Radius Bar */}
      <div className="rounded-2xl border border-[#E2DACB] bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <search className="flex-1">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#526258]" aria-hidden="true" />
                <label htmlFor="nearby-q" className="visually-hidden">
                  Search by village, town, district, or PIN code
                </label>
                <input
                  id="nearby-q"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setGpsCoords(null);
                    setQuery(e.target.value);
                  }}
                  placeholder="Enter village, town, district, or PIN (e.g., 563101, Kolar, Mandya)..."
                  className="w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                Find Nearby
              </button>
            </form>
          </search>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by maximum distance radius"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium"
            >
              <option value={0}>All Distances</option>
              <option value={75}>Within 75 km</option>
              <option value={150}>Within 150 km</option>
              <option value={250}>Within 250 km</option>
            </select>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={geoLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#1B4332] bg-[#EDF7F0] px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#D8F3DC]"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              {geoLoading ? 'Locating…' : 'Use My Location'}
            </button>
          </div>
        </div>

        {/* Quick Karnataka PIN Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-[#526258]">Quick Hub PINs:</span>
          {QUICK_LOCATIONS.map((hub) => (
            <button
              key={hub.query}
              type="button"
              onClick={() => {
                setGpsCoords(null);
                setQuery(hub.query);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                query === hub.query && !gpsCoords
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-[#FAF8F3] border border-[#E2DACB] text-[#37483D] hover:bg-[#F2ECE0]'
              }`}
            >
              {hub.label}
            </button>
          ))}
        </div>

        {results.referenceLocation && (
          <p className="text-xs font-medium text-[#2D6A4F] flex items-center gap-1.5">
            <Compass className="h-4 w-4" aria-hidden="true" />
            Measuring Haversine road-line distance from:{' '}
            <strong className="text-[#1B4332]">{results.referenceLocation.place}</strong> (
            {results.referenceLocation.lat.toFixed(3)}°N, {results.referenceLocation.lng.toFixed(3)}°E)
          </p>
        )}
      </div>

      {/* Main Split: Farmer Cards + Map-Ready Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Nearby Farmers */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#1B4332]">
            Farmers Found ({results.farmers.length})
          </h2>

          {loading ? (
            <div className="space-y-4" aria-busy="true">
              <div className="h-40 rounded-2xl agri-skeleton-pulse" />
              <div className="h-40 rounded-2xl agri-skeleton-pulse" />
            </div>
          ) : loadError ? (
            <ErrorState title="Location Discovery Unavailable" message={loadError} />
          ) : results.farmers.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No farms matched that town, PIN, or radius"
              description="Try expanding your distance radius or selecting one of the Karnataka regional PIN codes above."
              actionLabel="Show All Karnataka Farms"
              onAction={() => {
                setQuery('');
                setGpsCoords(null);
                setRadiusKm(0);
              }}
            />
          ) : (
            <div className="space-y-4">
              {results.farmers.map((f) => (
                <article
                  key={f.id}
                  className="rounded-2xl border border-[#E2DACB] bg-white p-5 shadow-xs space-y-4 hover:border-[#2D6A4F] transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-[#1B4332]">{f.farmName}</h3>
                        <StatusBadge status={f.verificationStatus} />
                        {f.distanceKm !== null && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-xs font-bold text-[#075985] tabular-nums">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            {f.distanceKm} km away
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#526258]">
                        Grower: <strong className="text-[#1E2923]">{f.name}</strong> · {f.village},{' '}
                        {f.taluk}, {f.district} ({f.pinCode}) · {f.acreage}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedPin({ kind: 'farmer', data: f })}
                        className="rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2ECE0]"
                      >
                        Pin on Map
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactFarmer(f)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Contact
                      </button>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#37483D]">{f.bio}</p>

                  {f.products.length > 0 && (
                    <div className="border-t border-[#EFE9DC] pt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#526258] mb-2">
                        Currently Available Lots
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {f.products.map((p) => (
                          <Link
                            key={p.id}
                            to={`/marketplace/${p.id}`}
                            className="inline-flex items-center gap-2 rounded-xl border border-[#E2DACB] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#1E2923] hover:border-[#2D6A4F] hover:bg-[#EDF7F0]"
                          >
                            <span>{p.name.split('(')[0].trim()}</span>
                            <span className="text-[#1B4332] font-bold tabular-nums">
                              {formatINR(p.price)}/{p.unit}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526258]">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3 text-[#2D6A4F]" aria-hidden="true" />
                      {f.phone || 'Contact via Direct Message'}
                    </span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                      {f.fulfilledOrders} direct orders fulfilled ({f.rating}★)
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right: Map-Ready Interactive Interface + Nearby APMC Markets */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <section className="rounded-3xl border border-[#E2DACB] bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#EDF7F0] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
                  Map-Ready GeoJSON Interface
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B4332] mt-1">
                  Karnataka Farm &amp; APMC Cluster Map
                </h2>
              </div>
            </div>

            {/* Interactive Calibrated Map Canvas */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#D8E7DC] bg-[#EDF7F0]">
              {/* Subtle coordinate grid */}
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full"
                role="img"
                aria-label="Interactive Karnataka farmer and APMC market locations map"
              >
                <defs>
                  <pattern id="ka-grid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
                    <path d="M 12.5 0 L 0 0 0 12.5" fill="none" stroke="#CBE2D2" strokeWidth="0.3" />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#ka-grid)" />
                {/* Stylized Karnataka outline */}
                <path
                  d="M28,10 L58,12 L68,28 L76,48 L84,68 L68,86 L46,92 L30,78 L22,55 L16,32 Z"
                  fill="#FAF8F3"
                  stroke="#95D5B2"
                  strokeWidth="0.8"
                />

                {/* Reference search point */}
                {results.referenceLocation && (() => {
                  const pt = projectToMap(results.referenceLocation);
                  return (
                    <g>
                      <circle cx={pt.x} cy={pt.y} r="7" fill="#0284C7" fillOpacity="0.14" />
                      <circle cx={pt.x} cy={pt.y} r="2.2" fill="#0284C7" stroke="#FFFFFF" strokeWidth="0.7" />
                    </g>
                  );
                })()}

                {/* APMC Markets */}
                {results.markets.map((m) => {
                  const pt = projectToMap(m.coordinates);
                  return (
                    <g
                      key={m.marketName}
                      onClick={() => setSelectedPin({ kind: 'market', data: m })}
                      className="cursor-pointer"
                    >
                      <rect
                        x={pt.x - 1.8}
                        y={pt.y - 1.8}
                        width="3.6"
                        height="3.6"
                        rx="0.8"
                        fill="#D97706"
                        stroke="#FFFFFF"
                        strokeWidth="0.6"
                      />
                    </g>
                  );
                })}

                {/* Farmer Pins */}
                {results.farmers.map((f) => {
                  const pt = projectToMap(f.coordinates);
                  const active = activePin?.data?.id === f.id;
                  return (
                    <g
                      key={f.id}
                      onClick={() => setSelectedPin({ kind: 'farmer', data: f })}
                      className="cursor-pointer"
                    >
                      {active && (
                        <circle cx={pt.x} cy={pt.y} r="5.5" fill="#1B4332" fillOpacity="0.18" />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? '3.1' : '2.4'}
                        fill="#1B4332"
                        stroke="#FFFFFF"
                        strokeWidth="0.7"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Map Legend */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/95 px-3 py-2 text-[11px] font-semibold text-[#1E2923] border border-[#E2DACB]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
                  Verified Farm
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" />
                  APMC Yard
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
                  Your Search PIN
                </span>
              </div>
            </div>

            {activePin && (
              <div className="rounded-xl bg-[#FAF8F3] p-3.5 border border-[#EFE9DC] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-[#2D6A4F]">
                    {activePin.kind === 'farmer' ? 'Selected Farm Pin' : 'Selected APMC Market'}
                  </span>
                  {activePin.data.distanceKm !== null && (
                    <span className="font-bold text-[#075985] tabular-nums">
                      {activePin.data.distanceKm} km
                    </span>
                  )}
                </div>
                <p className="font-bold text-sm text-[#1B4332]">
                  {activePin.kind === 'farmer'
                    ? activePin.data.farmName
                    : activePin.data.marketName}
                </p>
                <p className="text-[#526258]">
                  {activePin.data.district} ({activePin.data.pinCode}) · GeoJSON [
                  {activePin.data.coordinates.lng.toFixed(4)},{' '}
                  {activePin.data.coordinates.lat.toFixed(4)}]
                </p>
              </div>
            )}

            <p className="text-[11px] text-[#526258]">
              GeoJSON FeatureCollection ({results.geoJson.features.length} spatial features) ready to mount Leaflet or Mapbox GL layers when tile credentials are connected.
            </p>
          </section>

          {/* Nearby Regulated APMC Yards */}
          <section className="rounded-3xl border border-[#E2DACB] bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
                <Store className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
                Nearby APMC Markets ({results.markets.length})
              </h2>
              <Link to="/market-prices" className="text-xs font-semibold text-[#2D6A4F] hover:underline">
                View Rates →
              </Link>
            </div>

            <ul className="space-y-2.5">
              {results.markets.slice(0, 5).map((m) => (
                <li
                  key={m.marketName}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F3] px-3.5 py-2.5 border border-[#EFE9DC]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1E2923] truncate">{m.marketName}</p>
                    <p className="text-[11px] text-[#526258] truncate">
                      {m.district} ({m.pinCode}) · {m.commodities.slice(0, 2).join(', ')}
                    </p>
                  </div>
                  {m.distanceKm !== null && (
                    <span className="text-xs font-bold text-[#1B4332] tabular-nums shrink-0">
                      {m.distanceKm} km
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {/* Contact Farmer Dialog */}
      <ModalDialog
        open={Boolean(contactFarmer)}
        onClose={() => setContactFarmer(null)}
        title={contactFarmer ? `Message ${contactFarmer.name}` : 'Message Farmer'}
        subtitle={contactFarmer ? `${contactFarmer.farmName} · ${contactFarmer.district}` : ''}
      >
        {contactFarmer && (
          <form onSubmit={handleSendMessage} className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#2D6A4F] font-semibold">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              Direct inquiry goes straight to the farmer&apos;s inbox.
            </div>
            <div>
              <label htmlFor="nearby-msg" className="block text-sm font-semibold text-[#1E2923]">
                Your Message
              </label>
              <textarea
                id="nearby-msg"
                rows={4}
                required
                autoFocus
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Ask about available harvest stock, pickup hours, or bulk rates..."
                className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContactFarmer(null)}
                className="rounded-xl border border-[#D4CAB8] px-4 py-2 text-sm font-semibold text-[#526258]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1B4332] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                Send Message
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
