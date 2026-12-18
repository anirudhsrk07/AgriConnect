import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeIndianRupee,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../data/karnatakaMockData';
import { productService } from '../services/productService';
import ProductCard from '../components/marketplace/ProductCard';
import { DemoBanner } from '../components/common/StatePrimitives';
import { useEffect } from 'react';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Farmers List Fresh Harvest Lots',
    description:
      'Verified Karnataka growers publish produce with harvest date, grade, quantity, and farm-gate pricing.',
    icon: Sprout,
  },
  {
    step: '02',
    title: 'Compare Live APMC Benchmark Rates',
    description:
      'Both farmers and buyers inspect minimum, modal, and maximum market prices across Karnataka yards.',
    icon: TrendingUp,
  },
  {
    step: '03',
    title: 'Send Direct Purchase Requests',
    description:
      'Consumers, grocers, and wholesalers request exact quantities and message farmers without broker markups.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Farm-Gate Pickup or Direct Van Dispatch',
    description:
      'Coordinate morning harvest pickup or shared FPO transport and track every order milestone.',
    icon: Truck,
  },
];

const FARMER_BENEFITS = [
  'Keep 18–28% more margin by selling directly to retail stores, apartments, and bulk buyers.',
  'Benchmark your harvest rate against daily Karnataka APMC modal prices before accepting offers.',
  'Manage available stock, harvest dates, and incoming buyer requests from one simple studio.',
  'Build verified farm credibility with location PIN discovery and buyer reviews.',
];

const BUYER_BENEFITS = [
  'Source traceably fresh produce harvested within 24–48 hours from Kolar, Mandya, Kodagu & Ballari.',
  'Discover nearby farms by village, taluk, or PIN code with transparent Haversine distance.',
  'Request retail crates or wholesale quintals directly from growers with zero hidden middleman fees.',
  'Compare farm-gate prices side-by-side with regulated APMC yard benchmarks.',
];

export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    productService.getProducts({ sortBy: 'featured' }).then((list) => {
      setFeaturedProducts(list.slice(0, 6));
    });
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate('/marketplace');
      return;
    }
    if (/^\d{6}$/.test(q)) {
      navigate(`/nearby?q=${encodeURIComponent(q)}`);
      return;
    }
    navigate(`/marketplace?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E2DACB] bg-[#143326] text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero-farm.jpg"
            alt="Karnataka paddy farmland with farmers cultivating sunlit green fields"
            fetchPriority="high"
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F291E]/95 via-[#143326]/85 to-[#143326]/65" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#52B788]/40 bg-[#1B4332]/85 px-3.5 py-1.5 text-xs font-semibold text-[#D8F3DC]">
                <MapPin className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                Karnataka Direct Farm-to-Market Network · 14+ Districts
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] leading-[1.1]">
                Direct from Karnataka Farms. Zero Middleman Markup.
              </h1>

              <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[#D7E6DC]">
                AgriConnect connects local farmers directly with households, retailers, and
                wholesalers—combining transparent APMC market rates, PIN-based farm discovery,
                and real-time harvest procurement.
              </p>

              {/* Hero Search Bar */}
              <search className="max-w-2xl">
                <form
                  onSubmit={handleHeroSearch}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl bg-white p-2 shadow-xl"
                >
                  <div className="flex flex-1 items-center gap-2.5 px-3">
                    <Search className="h-5 w-5 shrink-0 text-[#526258]" aria-hidden="true" />
                    <label htmlFor="hero-search" className="visually-hidden">
                      Search crops, districts, or 6-digit Karnataka PIN code
                    </label>
                    <input
                      id="hero-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Tomato, Ragi, Coffee, Kolar, or PIN 563101..."
                      className="w-full py-2.5 text-sm sm:text-base text-[#1E2923] placeholder:text-[#6B7A70] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors shrink-0"
                  >
                    Search Produce
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </search>

              {/* Primary CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#52B788] px-6 py-3.5 text-sm font-bold text-[#0F291E] hover:bg-[#74C69D] transition-colors shadow-sm"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Browse Marketplace
                </Link>
                <Link
                  to="/register?role=farmer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#74C69D]/60 bg-[#1B4332]/75 px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] transition-colors"
                >
                  <Sprout className="h-4 w-4 text-[#74C69D]" aria-hidden="true" />
                  Join as Farmer
                </Link>
                <Link
                  to="/market-prices"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#D8F3DC] hover:text-white underline-offset-4 hover:underline"
                >
                  View APMC Rates
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </motion.div>

            {/* Right Highlight Panel */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl border border-white/15 bg-[#FAF8F3] p-6 text-[#1E2923] shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-[#E2DACB] pb-3.5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
                      Live Snapshot · Demo Feed
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#1B4332]">
                      Today&apos;s Karnataka Farm-Gate Benchmarks
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#D8F3DC] px-2.5 py-1 text-[11px] font-bold text-[#1B4332]">
                    APMC Ref
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    { crop: 'Kolar Nati Tomato', market: 'Kolar APMC', modal: '₹24.50 / kg', farm: '₹26 / kg Direct' },
                    { crop: 'Rainfed Finger Millet (Ragi)', market: 'Mandya APMC', modal: '₹39.20 / kg', farm: '₹42 / kg Organic' },
                    { crop: 'Ballari Red Onion', market: 'Ballari APMC', modal: '₹29.80 / kg', farm: '₹34 / kg Cured' },
                    { crop: 'Chikkamagaluru Arabica', market: 'Estate Auction', modal: '₹492 / kg', farm: '₹540 / kg Roasted' },
                  ].map((item) => (
                    <div
                      key={item.crop}
                      className="flex items-center justify-between rounded-xl bg-white px-4 py-3 border border-[#E6DFD1]"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1E2923]">{item.crop}</p>
                        <p className="text-xs text-[#526258]">{item.market} Modal: {item.modal}</p>
                      </div>
                      <span className="rounded-lg bg-[#EDF7F0] px-2.5 py-1 text-xs font-bold text-[#1B4332] tabular-nums">
                        {item.farm}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-[#526258]">
                  <span>Sample benchmark figures for demonstration</span>
                  <Link
                    to="/market-prices"
                    className="font-semibold text-[#1B4332] hover:underline"
                  >
                    Full Price Board →
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        <DemoBanner />

        {/* Product Categories */}
        <section aria-labelledby="categories-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                Browse by Produce Type
              </p>
              <h2 id="categories-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
                Agricultural Categories Across Karnataka
              </h2>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:text-[#2D6A4F]"
            >
              Explore all categories
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PRODUCT_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${encodeURIComponent(cat.id)}`}
                className="group flex items-center gap-4 rounded-2xl border border-[#E2DACB] bg-white p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#2D6A4F] hover:shadow-md"
              >
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  className="h-20 w-20 shrink-0 rounded-xl object-cover bg-[#F2ECE0]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#1B4332] group-hover:text-[#2D6A4F] truncate">
                      {cat.label}
                    </h3>
                  </div>
                  <p className="text-xs font-medium text-[#2D6A4F]">{cat.kannadaName}</p>
                  <p className="mt-1 text-xs text-[#526258] line-clamp-2">{cat.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Agricultural Products */}
        <section aria-labelledby="featured-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                Verified Harvest Lots
              </p>
              <h2 id="featured-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
                Featured Farm-Direct Produce
              </h2>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE0] transition-colors"
            >
              View Full Marketplace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section
          aria-labelledby="how-it-works-heading"
          className="rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-10 shadow-xs space-y-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Transparent Supply Chain
            </p>
            <h2 id="how-it-works-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
              How AgriConnect Eliminates Middleman Friction
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#526258]">
              From field harvest to wholesale or kitchen delivery, every pricing and fulfillment step stays visible to both grower and buyer.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-2xl border border-[#EFE9DC] bg-[#FAF8F3] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B4332] text-[#D8F3DC]">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-2xl font-bold text-[#C7BFA9]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1B4332]">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526258]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits for Farmers and Customers */}
        <section aria-labelledby="benefits-heading" className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Built for Both Sides of the Harvest
            </p>
            <h2 id="benefits-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1">
              Measurable Value for Growers &amp; Direct Buyers
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Farmers Card */}
            <div className="rounded-3xl border border-[#1B4332]/20 bg-[#1B4332] p-7 sm:p-8 text-white flex flex-col">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2D6A4F] text-[#D8F3DC]">
                  <BadgeIndianRupee className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#95D5B2]">
                    For Farmers &amp; FPOs
                  </span>
                  <h3 className="font-display text-xl font-bold text-white">
                    Higher Price Realization &amp; Direct Demand
                  </h3>
                </div>
              </div>

              <ul className="mt-6 space-y-3.5 flex-1">
                {FARMER_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-[#E0EFE5]">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#74C69D] mt-0.5" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 pt-5 border-t border-white/15 flex flex-wrap gap-3">
                <Link
                  to="/register?role=farmer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D8F3DC] px-5 py-2.5 text-sm font-bold text-[#1B4332] hover:bg-white transition-colors"
                >
                  Register Your Farm
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/farmer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Explore Farmer Studio
                </Link>
              </div>
            </div>

            {/* Customers Card */}
            <div className="rounded-3xl border border-[#E2DACB] bg-white p-7 sm:p-8 text-[#1E2923] flex flex-col">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF7F0] text-[#1B4332]">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#2D6A4F]">
                    For Households, Retailers &amp; Wholesalers
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#1B4332]">
                    Fresh Traceable Produce &amp; Fair Rates
                  </h3>
                </div>
              </div>

              <ul className="mt-6 space-y-3.5 flex-1">
                {BUYER_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-[#37483D]">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 pt-5 border-t border-[#EFE9DC] flex flex-wrap gap-3">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2D6A4F] transition-colors"
                >
                  Browse Fresh Lots
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/nearby"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE0] transition-colors"
                >
                  Find Nearby Farms
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
