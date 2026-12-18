import { Link } from 'react-router-dom';
import { Database, MapPin, ShieldCheck, Sprout } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#E2DACB] bg-[#143326] text-[#E6EFE9]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2D6A4F] text-[#D8F3DC]">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold">AgriConnect</span>
            </Link>
            <p className="text-sm leading-relaxed text-[#B9D1C2]">
              Local Farmer Market Information System bridging Karnataka growers directly with
              households, retailers, and wholesale buyers.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs text-[#D8F3DC] border border-[#2D6A4F]">
              <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Demo Dataset · FastAPI &amp; Supabase Ready</span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Platform
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#B9D1C2]">
              <li>
                <Link to="/marketplace" className="hover:text-white transition-colors">
                  Customer Marketplace
                </Link>
              </li>
              <li>
                <Link to="/market-prices" className="hover:text-white transition-colors">
                  APMC Market Prices
                </Link>
              </li>
              <li>
                <Link to="/nearby" className="hover:text-white transition-colors">
                  Nearby Farmers &amp; Markets
                </Link>
              </li>
              <li>
                <Link to="/register?role=farmer" className="hover:text-white transition-colors">
                  Farmer Onboarding
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Role Portals
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#B9D1C2]">
              <li>
                <Link to="/farmer" className="hover:text-white transition-colors">
                  Farmer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/customer" className="hover:text-white transition-colors">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Admin Governance Console
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Demo Role Switcher
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Karnataka Farm Hubs
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#B9D1C2]">
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                Kolar &amp; Mulbagal Vegetable Belt
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                Mandya &amp; Mysuru Cauvery Basin
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                Chikkamagaluru &amp; Kodagu Estates
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-[#74C69D]" aria-hidden="true" />
                Ballari, Tiptur &amp; Hassan APMCs
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#254E3C] pt-6 text-xs text-[#9BBAA7]">
          <p>
            AgriConnect — Local Farmer Market Information System. Academic demonstration using
            curated Karnataka sample datasets.
          </p>
          <p>Built with React, Vite, Tailwind CSS, Recharts &amp; Axios.</p>
        </div>
      </div>
    </footer>
  );
}
