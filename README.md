# AgriConnect — Local Farmer Market Information System

**AgriConnect** is a web platform designed to connect Karnataka farmers and Farmer Producer Organizations (FPOs) directly with consumers, retail grocers, and wholesalers—combining transparent Agricultural Produce Market Committee (APMC) benchmark pricing, location-aware discovery, and direct farm-to-buyer procurement.

---

## 1. Project Overview

Smallholder and regional farmers frequently rely on multi-tier mandi intermediaries, limiting price transparency and reducing net farm-gate realization, while urban buyers struggle to source freshly harvested local produce with clear origin and pricing context.

AgriConnect bridges this gap by offering:
- A **public marketplace** for browsing verified local farm harvests across Karnataka districts.
- An **APMC Market Price Board** displaying minimum, maximum, and modal prices with historical trend charts.
- **PIN-code and location-based discovery** of nearby farmers and regulated APMC markets.
- Role-specific portals for **Farmers**, **Customers**, and **Platform Administrators**.

> **Demonstration Mode Notice:** The current build runs as an interactive frontend demonstration powered by a curated Karnataka agricultural sample dataset (`frontend/src/data/karnatakaMockData.js`) with browser `localStorage` persistence. Authentication in this phase is a **non-production demonstration preview** prepared for future FastAPI and Supabase integration.

---

## 2. Problem Statement

1. **Middleman Dependency:** Fragmented farm-to-retail supply chains erode farmer margins and inflate consumer prices.
2. **Information Asymmetry:** Growers and local buyers lack accessible, consolidated visibility into daily APMC minimum, modal, and maximum price bands alongside farm-gate rates.
3. **Hyperlocal Discovery Gap:** Consumers, apartment collectives, and neighborhood retailers lack reliable tools to discover verified growers near their town or PIN code.

---

## 3. Objectives

- Enable farmers to publish harvest lots directly with variety, unit pricing, stock quantity, harvest date, and location metadata.
- Provide consumers, retailers, and wholesalers with search, filtering, direct purchase requests, and farmer messaging.
- Present transparent agricultural market price comparisons (APMC min/modal/max vs. farm-gate pricing) with interactive charts.
- Support location-based farm and market discovery via village, town, district, PIN code, or GPS coordinates.
- Deliver a clean, modular, responsive frontend architected for seamless connection to a **FastAPI** backend and **Supabase** (Auth, PostgreSQL, Storage).

---

## 4. Features

### Implemented Features (Frontend — Demonstration Mode)
- **Landing Page (`/`)**: Hero banner with crop/PIN search bar, Produce Categories, Featured Harvest Lots, How It Works workflow, Farmer & Buyer value propositions, and today's benchmark snapshot.
- **Authentication Preview (`/login`, `/register`)**: Login and registration pages with Farmer/Customer role selection, post-interaction form validation, password visibility toggle, one-click role demo switchers, and explicit non-production demo mode disclosure.
- **Customer Marketplace (`/marketplace`, `/marketplace/:id`)**: Search, category chips, Karnataka district selector, max-price slider, availability & organic filters, sorting, loading skeletons, empty/error states, APMC price comparison card, direct purchase request form, and native `<dialog>` Contact Farmer modal.
- **Farmer Dashboard (`/farmer/*`)**: Sidebar layout, KPI cards (total products, available inventory, purchase requests, sales summary), Recharts direct vs. mandi realization chart, add/edit/delete produce lots with image upload preview, purchase request acceptance/dispatch tracking, APMC price comparison, buyer messaging, and farm profile settings.
- **Customer Dashboard (`/customer/*`)**: Quick browse, saved wishlist products, purchase request tracking with 4-stage fulfillment stepper, farmer message inbox, and profile settings.
- **Market Price Dashboard (`/market-prices`)**: Clearly labeled demonstration APMC crop price table (min, modal, max, 7-day trend, source, timestamp), Quintal/kg unit toggle, crop/market filters, and Recharts historical area & comparison bar charts.
- **Nearby Farmers & Markets (`/nearby`)**: Search by Karnataka village, town, district, or 6-digit PIN code, optional browser geolocation, Haversine distance calculation, quick hub PIN chips, and a map-ready GeoJSON FeatureCollection spatial view.
- **Admin Governance Console (`/admin/*`)**: Platform analytics charts, user status management, farmer/FPO verification workflow, product listing moderation, order monitoring table, and quality/dispute report management.

### Planned Features (Backend & Database Integration)
- **FastAPI Backend (`backend/`)**: REST API endpoints for products, purchase requests, order lifecycle transitions, farmer verification, and Supabase JWT validation.
- **Supabase Database & Auth (`database/`)**: PostgreSQL tables with Row-Level Security (RLS), production Supabase Authentication, and Supabase Storage buckets for farm product photos.
- **Live APMC / Agmarknet Price Sync**: Scheduled ingestion replacing the demonstration market price dataset.
- **Interactive Map Tiles**: Mounting Leaflet or Mapbox GL layers directly onto the prepared GeoJSON spatial output in `locationService.js`.

---

## 5. Technology Stack

| Layer | Technology | Status |
| :--- | :--- | :--- |
| **UI Framework** | React 19 + Vite 8 | Implemented |
| **Language** | JavaScript (ES Modules) | Implemented |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) | Implemented |
| **Routing** | React Router DOM v7 | Implemented |
| **Icons** | Lucide React | Implemented |
| **Animations** | Framer Motion | Implemented |
| **Charts** | Recharts | Implemented |
| **HTTP Client** | Axios (`apiClient.js`) | Implemented (API-ready) |
| **Backend API** | FastAPI (Python) | Planned (`backend/`) |
| **Auth / DB / Storage** | Supabase (PostgreSQL + Storage) | Planned (`database/`, `supabaseClient.js`) |

---

## 6. System Architecture

```text
+-------------------------------------------------------------------+
|                     AgriConnect Frontend (Vite/React)             |
|  Layouts: Public | Farmer Dashboard | Customer | Admin Console    |
|  State:   AppContext (Demo Session, Wishlist, Toasts)             |
+---------------------------------+---------------------------------+
                                  |
                  Centralized Service Layer (src/services/)
       +--------------------------+--------------------------+
       |                                                     |
       v (VITE_USE_MOCK_DATA=true)                           v (Future Live Mode)
+---------------------------+                   +-------------------------------+
| Local Demonstration Store |                   | FastAPI Backend  +  Supabase  |
| - karnatakaMockData.js    |                   | - REST API (/api/v1/*)        |
| - localStorage CRUD       |                   | - Supabase Auth & Storage     |
| - Haversine & GeoJSON     |                   | - PostgreSQL + RLS            |
+---------------------------+                   +-------------------------------+
```

---

## 7. Project Structure

```text
AgriConnect/
├── .gitignore                  # Root Git ignore rules (env secrets, builds, Python, OS)
├── README.md                   # Project documentation
├── backend/                    # Reserved for future FastAPI service
│   └── README.md
├── database/                   # Reserved for future Supabase/PostgreSQL schema & migrations
│   └── README.md
└── frontend/                   # React + Vite web application
    ├── .env.example            # Placeholder environment variables template
    ├── .gitignore              # Frontend-level ignore rules
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/
    │   ├── favicon.svg
    │   └── images/             # Agricultural produce & farm photography
    └── src/
        ├── App.jsx             # Route definitions for public and role portals
        ├── index.css           # Theme tokens, Tailwind CSS, accessibility styles
        ├── main.jsx
        ├── components/         # Reusable UI, layout, marketplace & farmer components
        ├── config/env.js       # Safe environment variable wrapper
        ├── context/            # AppProvider & useApp hook
        ├── data/               # Karnataka agricultural & APMC demonstration dataset
        ├── layouts/            # Public, Farmer, Customer & Admin shells
        ├── pages/              # Landing, Auth, Marketplace, Prices, Nearby & Dashboards
        ├── services/           # Centralized Axios, Supabase adapter & domain services
        └── utils/              # INR currency & date formatters
```

---

## 8. Installation Instructions

### Prerequisites
- **Node.js** v20+ (tested on Node v25.6.1) and **npm** v10+

### Run the Frontend Locally

```bash
# 1. Clone the repository
git clone <your-github-repo-url>
cd AgriConnect

# 2. Install frontend dependencies
cd frontend
npm install

# 3. Start the Vite development server
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

---

## 9. Environment Variable Setup

Environment secrets are never committed to the repository. Placeholder templates live in `frontend/.env.example`:

```bash
cd frontend
cp .env.example .env.local
```

Available variables in `frontend/.env.example`:

| Variable | Default / Placeholder | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Base URL for the future FastAPI backend |
| `VITE_SUPABASE_URL` | *(empty)* | Future Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | *(empty)* | Future Supabase public anon key |
| `VITE_USE_MOCK_DATA` | `true` | Enables local Karnataka demonstration dataset |

---

## 10. Team Members

*Update with your academic project team details before presenting:*

| Name | Role | Focus Area |
| :--- | :--- | :--- |
| *Team Member 1* | Frontend & UI/UX | Marketplace, Dashboards & Design System |
| *Team Member 2* | Backend Architecture | FastAPI Endpoints & APMC Data Integration |
| *Team Member 3* | Database & Auth | Supabase PostgreSQL Schema, RLS & Storage |
| *Team Member 4* | Geo-Discovery & QA | PIN/Location Matching, Testing & Documentation |

---

## 11. Current Development Status

- [x] **Frontend UI & Multi-Role Portals** — Complete and build-verified (`npm run lint` & `npm run build` passing)
- [x] **Karnataka Sample Dataset & Interactive Demo Store** — Complete with reset support
- [x] **API & Supabase Client Scaffolding** — Prepared in `src/services/` and `frontend/.env.example`
- [ ] **FastAPI Backend Implementation** — Reserved in `backend/`
- [ ] **Supabase PostgreSQL Schema & Production Auth** — Reserved in `database/`
- [ ] **Live APMC / Agmarknet Feed & Map Tiles** — Planned for backend phase
