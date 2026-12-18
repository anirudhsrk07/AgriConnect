-- ============================================================================
-- AgriConnect — Local Farmer Market Information System
-- Complete Supabase-Compatible PostgreSQL Schema, Triggers, RLS & Atomic RPC
--
-- Execution Order:
--   1. database/schema.sql
--   2. database/storage.sql
--   3. database/seed.sql
-- ============================================================================

-- Required extension for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 User Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (length(trim(full_name)) >= 2),
  email text NOT NULL UNIQUE,
  phone text,
  role text NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'farmer', 'admin')),
  buyer_segment text NOT NULL DEFAULT 'Consumer'
    CHECK (buyer_segment IN ('Consumer', 'Retailer', 'Wholesaler', 'Producer', 'Platform Moderator')),
  organization text,
  district text,
  taluk text,
  pin_code text CHECK (pin_code IS NULL OR pin_code ~ '^[0-9]{6}$'),
  address text,
  status text NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Farmer / FPO Profiles (1:1 with farmer user profile)
CREATE TABLE IF NOT EXISTS public.farmers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_name text NOT NULL,
  farm_name text NOT NULL,
  phone text,
  village text,
  taluk text,
  district text NOT NULL,
  pin_code text NOT NULL CHECK (pin_code ~ '^[0-9]{6}$'),
  latitude numeric(9,6),
  longitude numeric(9,6),
  acreage text,
  farming_method text,
  certifications text[] NOT NULL DEFAULT '{}',
  verified boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'Pending'
    CHECK (verification_status IN ('Pending', 'Verified', 'Suspended')),
  rating numeric(3,2) NOT NULL DEFAULT 5.00 CHECK (rating >= 0 AND rating <= 5),
  fulfilled_orders integer NOT NULL DEFAULT 0 CHECK (fulfilled_orders >= 0),
  bio text,
  primary_crops text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.3 Agricultural Produce Listings
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) >= 2),
  variety text,
  category text NOT NULL,
  district text NOT NULL,
  taluk text,
  pin_code text CHECK (pin_code IS NULL OR pin_code ~ '^[0-9]{6}$'),
  latitude numeric(9,6),
  longitude numeric(9,6),
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  unit text NOT NULL DEFAULT 'kg'
    CHECK (unit IN ('kg', 'quintal', 'dozen', 'crate', 'bunch')),
  min_order_qty numeric(12,2) NOT NULL DEFAULT 1 CHECK (min_order_qty > 0),
  available_qty numeric(12,2) NOT NULL DEFAULT 0 CHECK (available_qty >= 0),
  harvest_date date NOT NULL DEFAULT CURRENT_DATE,
  shelf_life text,
  grade text,
  is_organic boolean NOT NULL DEFAULT false,
  availability text NOT NULL DEFAULT 'In Stock'
    CHECK (availability IN ('In Stock', 'Low Stock', 'Pre-Harvest', 'Out of Stock')),
  moderation_status text NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('approved', 'pending', 'flagged', 'rejected')),
  image_url text,
  apmc_crop_key text,
  featured boolean NOT NULL DEFAULT false,
  description text,
  highlights text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.4 Direct Buyer-to-Farmer Purchase Requests
CREATE TABLE IF NOT EXISTS public.purchase_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code text NOT NULL UNIQUE DEFAULT ('REQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  farmer_id uuid NOT NULL REFERENCES public.farmers(id) ON DELETE CASCADE,
  buyer_name text NOT NULL,
  buyer_segment text NOT NULL DEFAULT 'Consumer',
  buyer_phone text NOT NULL,
  buyer_location text NOT NULL,
  unit text NOT NULL,
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  quantity numeric(12,2) NOT NULL CHECK (quantity > 0),
  total_amount numeric(14,2) GENERATED ALWAYS AS (round(unit_price * quantity, 2)) STORED,
  delivery_mode text NOT NULL DEFAULT 'Direct Farm Van Delivery',
  notes text,
  status_note text,
  status text NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Dispatched', 'Completed', 'Cancelled', 'Rejected')),
  inventory_deducted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.5 Regulated APMC / Local Markets Directory
CREATE TABLE IF NOT EXISTS public.markets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_name text NOT NULL UNIQUE,
  district text NOT NULL,
  taluk text,
  pin_code text NOT NULL CHECK (pin_code ~ '^[0-9]{6}$'),
  latitude numeric(9,6) NOT NULL,
  longitude numeric(9,6) NOT NULL,
  market_type text NOT NULL DEFAULT 'APMC Yard',
  is_demo_data boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.6 Market Commodity Prices (Min / Modal / Max)
CREATE TABLE IF NOT EXISTS public.market_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES public.markets(id) ON DELETE CASCADE,
  commodity text NOT NULL,
  variety text NOT NULL DEFAULT 'Standard',
  category text NOT NULL,
  min_price numeric(12,2) NOT NULL CHECK (min_price >= 0),
  max_price numeric(12,2) NOT NULL CHECK (max_price >= min_price),
  modal_price numeric(12,2) NOT NULL CHECK (modal_price >= min_price AND modal_price <= max_price),
  unit text NOT NULL DEFAULT 'Quintal',
  arrivals_tonnes numeric(10,2) NOT NULL DEFAULT 0 CHECK (arrivals_tonnes >= 0),
  trend_pct numeric(6,2) NOT NULL DEFAULT 0,
  price_date date NOT NULL DEFAULT CURRENT_DATE,
  last_updated_label text,
  source text NOT NULL DEFAULT 'Demonstration Dataset (Not Live Government Feed)',
  is_demo_data boolean NOT NULL DEFAULT true,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (market_id, commodity, variety, price_date)
);

-- 1.7 Direct Farmer-Buyer Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id text NOT NULL,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  farmer_id uuid REFERENCES public.farmers(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('customer', 'farmer', 'admin')),
  body text NOT NULL CHECK (length(trim(body)) > 0),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (sender_id <> recipient_id)
);

-- 1.8 Moderation & Dispute Reports
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code text NOT NULL UNIQUE DEFAULT ('REP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5))),
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_name text NOT NULL,
  report_type text NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('Product', 'Order', 'Farmer', 'User')),
  target_id text NOT NULL,
  target_title text NOT NULL,
  reason text NOT NULL,
  severity text NOT NULL DEFAULT 'Medium' CHECK (severity IN ('Low', 'Medium', 'High')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Investigating', 'Resolved', 'Dismissed')),
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.9 Customer Saved / Wishlist Products
CREATE TABLE IF NOT EXISTS public.saved_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_district ON public.profiles(district);

CREATE INDEX IF NOT EXISTS idx_farmers_user_id ON public.farmers(user_id);
CREATE INDEX IF NOT EXISTS idx_farmers_district_pin ON public.farmers(district, pin_code);
CREATE INDEX IF NOT EXISTS idx_farmers_verification ON public.farmers(verification_status);

CREATE INDEX IF NOT EXISTS idx_products_farmer_id ON public.products(farmer_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_district_pin ON public.products(district, pin_code);
CREATE INDEX IF NOT EXISTS idx_products_moderation_avail ON public.products(moderation_status, availability);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_buyer_id ON public.purchase_requests(buyer_id);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_farmer_id ON public.purchase_requests(farmer_id);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_product_id ON public.purchase_requests(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_status ON public.purchase_requests(status);

CREATE INDEX IF NOT EXISTS idx_markets_district_pin ON public.markets(district, pin_code);
CREATE INDEX IF NOT EXISTS idx_market_prices_market_commodity ON public.market_prices(market_id, commodity);
CREATE INDEX IF NOT EXISTS idx_market_prices_category ON public.market_prices(category);

CREATE INDEX IF NOT EXISTS idx_messages_thread_id ON public.messages(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, recipient_id);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_saved_products_user_id ON public.saved_products(user_id);

-- ============================================================================
-- 3. SECURITY & HELPER FUNCTIONS
-- ============================================================================

-- Generic updated_at timestamp trigger function (fixed search_path for Supabase Advisor)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Check if current authenticated user has an Active profile
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'Active'
  );
$$;

-- Check if current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND status = 'Active'
  );
$$;

-- Check if current authenticated user is an active farmer
CREATE OR REPLACE FUNCTION public.is_active_farmer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'farmer'
      AND status = 'Active'
  );
$$;

-- Check if current authenticated farmer's farm record is not suspended
CREATE OR REPLACE FUNCTION public.is_farm_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.farmers f
    JOIN public.profiles p ON p.id = f.user_id
    WHERE f.user_id = auth.uid()
      AND p.role = 'farmer'
      AND p.status = 'Active'
      AND f.verification_status <> 'Suspended'
  );
$$;

-- Resolve current user's farmer record ID
CREATE OR REPLACE FUNCTION public.current_farmer_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.farmers
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

-- Public-safe predicates callable from anon SELECT policies without touching admin-only functions
CREATE OR REPLACE FUNCTION public.is_public_active_farmer(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = p_user_id
      AND p.role = 'farmer'
      AND p.status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_product_publicly_visible(p_farmer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.farmers f
    JOIN public.profiles p ON p.id = f.user_id
    WHERE f.id = p_farmer_id
      AND f.verification_status <> 'Suspended'
      AND p.role = 'farmer'
      AND p.status = 'Active'
  );
$$;

-- Owner / Admin authorized farmer detail RPCs (expose phone & precise GPS only to owner or admin)
CREATE OR REPLACE FUNCTION public.get_my_farmer_profile()
RETURNS SETOF public.farmers
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT f.*
  FROM public.farmers f
  WHERE auth.uid() IS NOT NULL
    AND f.user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_authorized_farmer_details(p_farmer_id uuid DEFAULT NULL)
RETURNS SETOF public.farmers
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF public.is_admin() THEN
    IF p_farmer_id IS NULL THEN
      RETURN QUERY
      SELECT * FROM public.farmers ORDER BY created_at DESC;
    ELSE
      RETURN QUERY
      SELECT * FROM public.farmers WHERE id = p_farmer_id;
    END IF;
    RETURN;
  END IF;

  IF p_farmer_id IS NULL THEN
    RETURN QUERY
    SELECT * FROM public.farmers WHERE user_id = auth.uid() LIMIT 1;
  ELSE
    RETURN QUERY
    SELECT * FROM public.farmers WHERE id = p_farmer_id AND user_id = auth.uid();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_authorized_product_details(p_product_id uuid DEFAULT NULL)
RETURNS SETOF public.products
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF public.is_admin() THEN
    IF p_product_id IS NULL THEN
      RETURN QUERY SELECT * FROM public.products ORDER BY created_at DESC;
    ELSE
      RETURN QUERY SELECT * FROM public.products WHERE id = p_product_id;
    END IF;
    RETURN;
  END IF;

  IF p_product_id IS NULL THEN
    RETURN QUERY
    SELECT * FROM public.products WHERE farmer_id = public.current_farmer_id() ORDER BY created_at DESC;
  ELSE
    RETURN QUERY
    SELECT * FROM public.products WHERE id = p_product_id AND farmer_id = public.current_farmer_id();
  END IF;
END;
$$;

-- Automatic profile & farmer creation after Supabase Auth registration
-- Security: Self-signup can ONLY create 'customer' or 'farmer'. Any attempt
-- to pass role='admin' in signup metadata is downgraded to 'customer'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_requested_role text;
  v_role text;
  v_full_name text;
  v_buyer_segment text;
  v_district text;
  v_taluk text;
  v_pin_code text;
  v_farm_name text;
  v_phone text;
BEGIN
  v_requested_role := lower(coalesce(NEW.raw_user_meta_data ->> 'role', 'customer'));
  IF v_requested_role = 'farmer' THEN
    v_role := 'farmer';
  ELSE
    v_role := 'customer';
  END IF;

  v_full_name := coalesce(
    nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(NEW.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(NEW.email, 'user'), '@', 1)
  );

  v_phone := nullif(trim(NEW.raw_user_meta_data ->> 'phone'), '');
  v_district := coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'district'), ''), 'Bengaluru Urban');
  v_taluk := nullif(trim(NEW.raw_user_meta_data ->> 'taluk'), '');

  v_pin_code := nullif(trim(NEW.raw_user_meta_data ->> 'pin_code'), '');
  IF v_pin_code IS NULL OR v_pin_code !~ '^[0-9]{6}$' THEN
    v_pin_code := CASE WHEN v_role = 'farmer' THEN '563131' ELSE '560001' END;
  END IF;

  v_farm_name := coalesce(
    nullif(trim(NEW.raw_user_meta_data ->> 'farm_name'), ''),
    v_full_name || ' Farm'
  );

  IF v_role = 'farmer' THEN
    v_buyer_segment := 'Producer';
  ELSE
    v_buyer_segment := coalesce(
      nullif(trim(NEW.raw_user_meta_data ->> 'buyer_segment'), ''),
      'Consumer'
    );
    IF v_buyer_segment NOT IN ('Consumer', 'Retailer', 'Wholesaler') THEN
      v_buyer_segment := 'Consumer';
    END IF;
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone,
    role,
    buyer_segment,
    organization,
    district,
    taluk,
    pin_code,
    address,
    status
  )
  VALUES (
    NEW.id,
    v_full_name,
    coalesce(NEW.email, NEW.id::text || '@users.agriconnect.local'),
    v_phone,
    v_role,
    v_buyer_segment,
    CASE WHEN v_role = 'farmer' THEN v_farm_name ELSE coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'organization'), ''), 'Direct Buyer') END,
    v_district,
    v_taluk,
    v_pin_code,
    nullif(trim(NEW.raw_user_meta_data ->> 'address'), ''),
    'Active'
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'farmer' THEN
    INSERT INTO public.farmers (
      user_id,
      owner_name,
      farm_name,
      phone,
      village,
      taluk,
      district,
      pin_code,
      acreage,
      farming_method,
      certifications,
      verified,
      verification_status,
      bio,
      primary_crops
    )
    VALUES (
      NEW.id,
      v_full_name,
      v_farm_name,
      v_phone,
      coalesce(v_taluk, v_district),
      coalesce(v_taluk, v_district),
      v_district,
      v_pin_code,
      '5 Acres',
      'Direct Farm-Gate Supply',
      ARRAY['Newly Registered (Pending Field Verification)'],
      false,
      'Pending',
      'Local Karnataka grower registered for direct buyer discovery.',
      ARRAY['Seasonal Produce']
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- Prevent non-admin users from modifying their own role, account status, or auth-linked email
CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow trusted DB/service-role migrations & SQL Editor admin grants (auth.uid() IS NULL)
  -- or active verified admin accounts.
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only trusted administrators can assign or modify user roles.';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Only administrators can change account status.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Profile email is managed by authentication settings.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Prevent farmers from self-verifying or falsifying rating/fulfilled metrics
CREATE OR REPLACE FUNCTION public.protect_farmer_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.user_id := auth.uid();
      NEW.verified := false;
      NEW.verification_status := 'Pending';
      NEW.rating := 5.00;
      NEW.fulfilled_orders := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verified IS DISTINCT FROM OLD.verified
         OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
         OR NEW.rating IS DISTINCT FROM OLD.rating
         OR NEW.fulfilled_orders IS DISTINCT FROM OLD.fulfilled_orders
         OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Verification status and performance metrics are admin-managed.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Prevent farmers from self-approving flagged/pending products
CREATE OR REPLACE FUNCTION public.protect_product_moderation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_farmer_id uuid;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      v_owner_farmer_id := public.current_farmer_id();
      IF v_owner_farmer_id IS NULL THEN
        RAISE EXCEPTION 'Active farmer profile required to publish listings.';
      END IF;
      NEW.farmer_id := v_owner_farmer_id;
      NEW.moderation_status := 'approved';
      NEW.featured := false;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.farmer_id IS DISTINCT FROM OLD.farmer_id THEN
        RAISE EXCEPTION 'Cannot reassign product ownership.';
      END IF;
      IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
        RAISE EXCEPTION 'Only administrators can change product moderation status.';
      END IF;
      IF NEW.featured IS DISTINCT FROM OLD.featured THEN
        RAISE EXCEPTION 'Only administrators can change featured placement.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Enforce server-trusted pricing, stock checks, seller status, and buyer identity on purchase request creation
CREATE OR REPLACE FUNCTION public.validate_purchase_request_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product public.products%ROWTYPE;
  v_owner_user_id uuid;
  v_seller_verification text;
  v_seller_status text;
  v_seller_role text;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active user account required to submit purchase requests.';
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = NEW.product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Requested product does not exist.';
  END IF;

  IF v_product.moderation_status <> 'approved' THEN
    RAISE EXCEPTION 'Cannot submit purchase request for an unapproved listing.';
  END IF;

  SELECT f.user_id, f.verification_status, p.status, p.role
  INTO v_owner_user_id, v_seller_verification, v_seller_status, v_seller_role
  FROM public.farmers f
  JOIN public.profiles p ON p.id = f.user_id
  WHERE f.id = v_product.farmer_id;

  IF NOT FOUND
     OR v_seller_verification = 'Suspended'
     OR v_seller_status <> 'Active'
     OR v_seller_role <> 'farmer' THEN
    RAISE EXCEPTION 'Cannot submit purchase request because the seller account is suspended or inactive.';
  END IF;

  IF auth.uid() IS NOT NULL THEN
    IF v_owner_user_id = auth.uid() THEN
      RAISE EXCEPTION 'Farmers cannot submit purchase requests for their own products.';
    END IF;
    NEW.buyer_id := auth.uid();
  END IF;

  IF NEW.quantity < v_product.min_order_qty THEN
    RAISE EXCEPTION 'Quantity (%) is below minimum order quantity (%).', NEW.quantity, v_product.min_order_qty;
  END IF;

  IF NEW.quantity > v_product.available_qty THEN
    RAISE EXCEPTION 'Requested quantity (%) exceeds available inventory (%).', NEW.quantity, v_product.available_qty;
  END IF;

  -- Bind immutable snapshot values from the authoritative product row
  NEW.farmer_id := v_product.farmer_id;
  NEW.unit := v_product.unit;
  NEW.unit_price := v_product.price;
  NEW.status := 'Pending';
  NEW.inventory_deducted := false;
  NEW.status_note := NULL;

  RETURN NEW;
END;
$$;

-- Enforce valid purchase_requests state transitions and prevent inventory bypass
CREATE OR REPLACE FUNCTION public.protect_purchase_request_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_buyer boolean;
  v_is_farmer boolean;
  v_is_admin boolean;
BEGIN
  -- Allow atomic RPC (accept_purchase_request) or postgres superuser/service role
  IF current_setting('agriconnect.bypass_request_guard', true) = 'on' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Enforce atomic inventory deduction RPC for all callers including admins
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Accepted' THEN
    RAISE EXCEPTION 'Use accept_purchase_request() RPC to accept a request and reserve inventory atomically.';
  END IF;

  v_is_admin := public.is_admin();
  v_is_buyer := (auth.uid() = OLD.buyer_id AND public.is_active_user());
  v_is_farmer := (public.current_farmer_id() = OLD.farmer_id AND public.is_farm_active());

  IF NOT v_is_admin THEN
    IF NOT (v_is_buyer OR v_is_farmer) THEN
      RAISE EXCEPTION 'Active account status is required to update purchase requests.';
    END IF;
    -- Immutable commercial & identity fields
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.request_code IS DISTINCT FROM OLD.request_code
       OR NEW.product_id IS DISTINCT FROM OLD.product_id
       OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
       OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
       OR NEW.unit IS DISTINCT FROM OLD.unit
       OR NEW.unit_price IS DISTINCT FROM OLD.unit_price
       OR NEW.quantity IS DISTINCT FROM OLD.quantity
       OR NEW.inventory_deducted IS DISTINCT FROM OLD.inventory_deducted
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Order pricing, quantity, and party fields cannot be altered after submission.';
    END IF;

    IF NOT v_is_buyer AND (
       NEW.buyer_name IS DISTINCT FROM OLD.buyer_name
       OR NEW.buyer_segment IS DISTINCT FROM OLD.buyer_segment
       OR NEW.buyer_phone IS DISTINCT FROM OLD.buyer_phone
       OR NEW.buyer_location IS DISTINCT FROM OLD.buyer_location
       OR NEW.delivery_mode IS DISTINCT FROM OLD.delivery_mode
       OR NEW.notes IS DISTINCT FROM OLD.notes
    ) THEN
      RAISE EXCEPTION 'Sellers cannot alter buyer contact or delivery request details.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF v_is_buyer AND OLD.status = 'Pending' AND NEW.status = 'Cancelled' THEN
        NULL; -- Buyer allowed to cancel pending request
      ELSIF v_is_farmer AND (
        (OLD.status = 'Pending' AND NEW.status = 'Rejected') OR
        (OLD.status = 'Accepted' AND NEW.status = 'Dispatched') OR
        (OLD.status = 'Dispatched' AND NEW.status = 'Completed')
      ) THEN
        NULL; -- Farmer allowed valid fulfillment transitions
      ELSE
        RAISE EXCEPTION 'Unauthorized or invalid status transition from % to %.', OLD.status, NEW.status;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Protect message content and enforce verified sender_role on direct messages
CREATE OR REPLACE FUNCTION public.protect_message_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actual_role text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      SELECT role INTO v_actual_role
      FROM public.profiles
      WHERE id = auth.uid() AND status = 'Active';

      IF v_actual_role IS NULL THEN
        RAISE EXCEPTION 'Active user profile required to send messages.';
      END IF;

      NEW.sender_id := auth.uid();
      NEW.sender_role := v_actual_role;
      NEW.is_read := false;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      IF NEW.thread_id IS DISTINCT FROM OLD.thread_id
         OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
         OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
         OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
         OR NEW.product_id IS DISTINCT FROM OLD.product_id
         OR NEW.sender_role IS DISTINCT FROM OLD.sender_role
         OR NEW.body IS DISTINCT FROM OLD.body
         OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Message content and sender metadata are immutable; only read status can be updated.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

-- Prevent non-admin users from manipulating report status, resolution_notes, or reporter_id
CREATE OR REPLACE FUNCTION public.protect_report_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      IF NOT public.is_active_user() THEN
        RAISE EXCEPTION 'Active user account required to submit reports.';
      END IF;
      NEW.reporter_id := auth.uid();
      NEW.status := 'Open';
      NEW.resolution_notes := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      RAISE EXCEPTION 'Only administrators can update or resolve reports.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 4. ATOMIC ACCEPTANCE + INVENTORY DEDUCTION RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.accept_purchase_request(
  p_request_id uuid,
  p_status_note text DEFAULT NULL
)
RETURNS public.purchase_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.purchase_requests%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_farmer_user_id uuid;
  v_farmer_verification text;
  v_farmer_profile_status text;
  v_farmer_role text;
  v_new_qty numeric(12,2);
  v_new_availability text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept purchase requests.';
  END IF;

  -- Lock the purchase request row first
  SELECT * INTO v_req
  FROM public.purchase_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchase request not found.';
  END IF;

  -- Verify caller owns the target farmer profile or is an active admin, and seller account is active
  SELECT f.user_id, f.verification_status, p.status, p.role
  INTO v_farmer_user_id, v_farmer_verification, v_farmer_profile_status, v_farmer_role
  FROM public.farmers f
  JOIN public.profiles p ON p.id = f.user_id
  WHERE f.id = v_req.farmer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated farmer account no longer exists.';
  END IF;

  IF v_farmer_user_id IS DISTINCT FROM auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized to accept purchase requests for this farm.';
  END IF;

  IF v_farmer_verification = 'Suspended'
     OR v_farmer_profile_status <> 'Active'
     OR v_farmer_role <> 'farmer' THEN
    RAISE EXCEPTION 'Suspended or inactive seller accounts cannot accept purchase requests.';
  END IF;

  IF NOT public.is_farm_active() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Suspended farm or user accounts cannot accept purchase requests.';
  END IF;

  IF v_req.status <> 'Pending' OR v_req.inventory_deducted THEN
    RAISE EXCEPTION 'Purchase request % is already % and cannot be accepted again.', v_req.request_code, v_req.status;
  END IF;

  -- Lock the product row to prevent concurrent overselling
  SELECT * INTO v_product
  FROM public.products
  WHERE id = v_req.product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated product no longer exists.';
  END IF;

  IF v_product.moderation_status <> 'approved' THEN
    RAISE EXCEPTION 'Cannot accept purchase request because product moderation status is %.', v_product.moderation_status;
  END IF;

  IF v_product.available_qty < v_req.quantity THEN
    RAISE EXCEPTION 'Insufficient inventory: requested %, available %.', v_req.quantity, v_product.available_qty;
  END IF;

  v_new_qty := v_product.available_qty - v_req.quantity;
  IF v_new_qty = 0 THEN
    v_new_availability := 'Out of Stock';
  ELSIF v_new_qty < 100 AND v_product.availability = 'In Stock' THEN
    v_new_availability := 'Low Stock';
  ELSE
    v_new_availability := v_product.availability;
  END IF;

  UPDATE public.products
  SET available_qty = v_new_qty,
      availability = v_new_availability,
      updated_at = now()
  WHERE id = v_product.id;

  PERFORM set_config('agriconnect.bypass_request_guard', 'on', true);

  UPDATE public.purchase_requests
  SET status = 'Accepted',
      inventory_deducted = true,
      status_note = coalesce(p_status_note, status_note),
      updated_at = now()
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  PERFORM set_config('agriconnect.bypass_request_guard', 'off', true);

  RETURN v_req;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_purchase_request(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_purchase_request(uuid, text) TO authenticated;

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_protect_role ON public.profiles;
CREATE TRIGGER trg_profiles_protect_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_privileged_profile_mutation();

DROP TRIGGER IF EXISTS trg_farmers_updated_at ON public.farmers;
CREATE TRIGGER trg_farmers_updated_at
  BEFORE UPDATE ON public.farmers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_farmers_protect_verification ON public.farmers;
CREATE TRIGGER trg_farmers_protect_verification
  BEFORE INSERT OR UPDATE ON public.farmers
  FOR EACH ROW EXECUTE FUNCTION public.protect_farmer_verification();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_protect_moderation ON public.products;
CREATE TRIGGER trg_products_protect_moderation
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.protect_product_moderation();

DROP TRIGGER IF EXISTS trg_purchase_requests_updated_at ON public.purchase_requests;
CREATE TRIGGER trg_purchase_requests_updated_at
  BEFORE UPDATE ON public.purchase_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_purchase_requests_validate_insert ON public.purchase_requests;
CREATE TRIGGER trg_purchase_requests_validate_insert
  BEFORE INSERT ON public.purchase_requests
  FOR EACH ROW EXECUTE FUNCTION public.validate_purchase_request_insert();

DROP TRIGGER IF EXISTS trg_purchase_requests_protect_update ON public.purchase_requests;
CREATE TRIGGER trg_purchase_requests_protect_update
  BEFORE UPDATE ON public.purchase_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_purchase_request_update();

DROP TRIGGER IF EXISTS trg_markets_updated_at ON public.markets;
CREATE TRIGGER trg_markets_updated_at
  BEFORE UPDATE ON public.markets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_market_prices_updated_at ON public.market_prices;
CREATE TRIGGER trg_market_prices_updated_at
  BEFORE UPDATE ON public.market_prices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_messages_protect_integrity ON public.messages;
CREATE TRIGGER trg_messages_protect_integrity
  BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.protect_message_integrity();

DROP TRIGGER IF EXISTS trg_reports_protect_integrity ON public.reports;
CREATE TRIGGER trg_reports_protect_integrity
  BEFORE INSERT OR UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_report_integrity();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_products ENABLE ROW LEVEL SECURITY;

-- --- profiles ---
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((auth.uid() = id AND public.is_active_user()) OR public.is_admin())
  WITH CHECK ((auth.uid() = id AND public.is_active_user()) OR public.is_admin());

-- --- farmers (separated anon and authenticated policies; hides suspended profiles & farms) ---
DROP POLICY IF EXISTS "farmers_select_public_or_owner_or_admin" ON public.farmers;
DROP POLICY IF EXISTS "farmers_select_anon" ON public.farmers;
DROP POLICY IF EXISTS "farmers_select_authenticated" ON public.farmers;

CREATE POLICY "farmers_select_anon"
  ON public.farmers FOR SELECT
  TO anon
  USING (
    verification_status <> 'Suspended'
    AND public.is_public_active_farmer(user_id)
  );

CREATE POLICY "farmers_select_authenticated"
  ON public.farmers FOR SELECT
  TO authenticated
  USING (
    (verification_status <> 'Suspended' AND public.is_public_active_farmer(user_id))
    OR user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "farmers_insert_owner_or_admin" ON public.farmers;
CREATE POLICY "farmers_insert_owner_or_admin"
  ON public.farmers FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id = auth.uid() AND public.is_active_farmer())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "farmers_update_owner_or_admin" ON public.farmers;
CREATE POLICY "farmers_update_owner_or_admin"
  ON public.farmers FOR UPDATE
  TO authenticated
  USING ((user_id = auth.uid() AND public.is_farm_active()) OR public.is_admin())
  WITH CHECK ((user_id = auth.uid() AND public.is_farm_active()) OR public.is_admin());

DROP POLICY IF EXISTS "farmers_delete_admin_only" ON public.farmers;
CREATE POLICY "farmers_delete_admin_only"
  ON public.farmers FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- --- products (separated anon and authenticated policies; hides products of suspended farms/accounts) ---
DROP POLICY IF EXISTS "products_select_published_or_owner_or_admin" ON public.products;
DROP POLICY IF EXISTS "products_select_anon" ON public.products;
DROP POLICY IF EXISTS "products_select_authenticated" ON public.products;

CREATE POLICY "products_select_anon"
  ON public.products FOR SELECT
  TO anon
  USING (
    moderation_status = 'approved'
    AND public.is_product_publicly_visible(farmer_id)
  );

CREATE POLICY "products_select_authenticated"
  ON public.products FOR SELECT
  TO authenticated
  USING (
    (moderation_status = 'approved' AND public.is_product_publicly_visible(farmer_id))
    OR farmer_id = public.current_farmer_id()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_insert_farmer_owner_or_admin" ON public.products;
CREATE POLICY "products_insert_farmer_owner_or_admin"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (
    (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_update_farmer_owner_or_admin" ON public.products;
CREATE POLICY "products_update_farmer_owner_or_admin"
  ON public.products FOR UPDATE
  TO authenticated
  USING (
    (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  )
  WITH CHECK (
    (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_delete_farmer_owner_or_admin" ON public.products;
CREATE POLICY "products_delete_farmer_owner_or_admin"
  ON public.products FOR DELETE
  TO authenticated
  USING (
    (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  );

-- --- purchase_requests ---
DROP POLICY IF EXISTS "purchase_requests_select_parties_or_admin" ON public.purchase_requests;
CREATE POLICY "purchase_requests_select_parties_or_admin"
  ON public.purchase_requests FOR SELECT
  TO authenticated
  USING (
    buyer_id = auth.uid()
    OR farmer_id = public.current_farmer_id()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "purchase_requests_insert_customer_own" ON public.purchase_requests;
CREATE POLICY "purchase_requests_insert_customer_own"
  ON public.purchase_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    buyer_id = auth.uid()
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "purchase_requests_update_parties_or_admin" ON public.purchase_requests;
CREATE POLICY "purchase_requests_update_parties_or_admin"
  ON public.purchase_requests FOR UPDATE
  TO authenticated
  USING (
    (buyer_id = auth.uid() AND public.is_active_user())
    OR (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  )
  WITH CHECK (
    (buyer_id = auth.uid() AND public.is_active_user())
    OR (farmer_id = public.current_farmer_id() AND public.is_farm_active())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "purchase_requests_delete_admin_only" ON public.purchase_requests;
CREATE POLICY "purchase_requests_delete_admin_only"
  ON public.purchase_requests FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- --- markets & market_prices ---
DROP POLICY IF EXISTS "markets_select_public" ON public.markets;
CREATE POLICY "markets_select_public"
  ON public.markets FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "markets_write_admin_only" ON public.markets;
CREATE POLICY "markets_write_admin_only"
  ON public.markets FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "market_prices_select_public" ON public.market_prices;
CREATE POLICY "market_prices_select_public"
  ON public.market_prices FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "market_prices_write_admin_only" ON public.market_prices;
CREATE POLICY "market_prices_write_admin_only"
  ON public.market_prices FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- messages ---
DROP POLICY IF EXISTS "messages_select_participants_or_admin" ON public.messages;
CREATE POLICY "messages_select_participants_or_admin"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid()
    OR recipient_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "messages_insert_sender_only" ON public.messages;
CREATE POLICY "messages_insert_sender_only"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND sender_id <> recipient_id
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "messages_update_recipient_read_or_admin" ON public.messages;
CREATE POLICY "messages_update_recipient_read_or_admin"
  ON public.messages FOR UPDATE
  TO authenticated
  USING ((recipient_id = auth.uid() AND public.is_active_user()) OR public.is_admin())
  WITH CHECK ((recipient_id = auth.uid() AND public.is_active_user()) OR public.is_admin());

-- --- reports ---
DROP POLICY IF EXISTS "reports_select_reporter_or_admin" ON public.reports;
CREATE POLICY "reports_select_reporter_or_admin"
  ON public.reports FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reports_insert_authenticated_own" ON public.reports;
CREATE POLICY "reports_insert_authenticated_own"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
CREATE POLICY "reports_update_admin_only"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reports_delete_admin_only" ON public.reports;
CREATE POLICY "reports_delete_admin_only"
  ON public.reports FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- --- saved_products ---
DROP POLICY IF EXISTS "saved_products_select_own" ON public.saved_products;
CREATE POLICY "saved_products_select_own"
  ON public.saved_products FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "saved_products_insert_own" ON public.saved_products;
CREATE POLICY "saved_products_insert_own"
  ON public.saved_products FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "saved_products_delete_own" ON public.saved_products;
CREATE POLICY "saved_products_delete_own"
  ON public.saved_products FOR DELETE
  TO authenticated
  USING ((user_id = auth.uid() AND public.is_active_user()) OR public.is_admin());

-- ============================================================================
-- 8. LEAST-PRIVILEGE ROLE & FUNCTION PRIVILEGES (RLS remains enforced)
-- ============================================================================

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE
  public.profiles,
  public.farmers,
  public.products,
  public.purchase_requests,
  public.markets,
  public.market_prices,
  public.messages,
  public.reports,
  public.saved_products
FROM PUBLIC, anon, authenticated;

GRANT SELECT (
  id, owner_name, farm_name, village, taluk, district, pin_code,
  acreage, farming_method, certifications, verified, verification_status,
  rating, fulfilled_orders, bio, primary_crops, created_at, updated_at
) ON TABLE public.farmers TO anon;

GRANT SELECT (
  id, farmer_id, name, variety, category, district, taluk, pin_code,
  price, unit, min_order_qty, available_qty, harvest_date, shelf_life,
  grade, is_organic, availability, moderation_status, image_url,
  apmc_crop_key, featured, description, highlights, created_at, updated_at
) ON TABLE public.products TO anon;

GRANT SELECT ON TABLE public.markets, public.market_prices TO anon;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

GRANT SELECT (
  id, user_id, owner_name, farm_name, village, taluk, district, pin_code,
  acreage, farming_method, certifications, verified, verification_status,
  rating, fulfilled_orders, bio, primary_crops, created_at, updated_at
) ON TABLE public.farmers TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.farmers TO authenticated;

GRANT SELECT (
  id, farmer_id, name, variety, category, district, taluk, pin_code,
  price, unit, min_order_qty, available_qty, harvest_date, shelf_life,
  grade, is_organic, availability, moderation_status, image_url,
  apmc_crop_key, featured, description, highlights, created_at, updated_at
) ON TABLE public.products TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.purchase_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.markets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.market_prices TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.reports TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_products TO authenticated;

REVOKE ALL ON FUNCTION public.is_public_active_farmer(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_public_active_farmer(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_product_publicly_visible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_product_publicly_visible(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active_farmer() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_farm_active() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_farmer_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.accept_purchase_request(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_farmer_profile() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_authorized_farmer_details(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_authorized_product_details(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.is_active_user(),
  public.is_admin(),
  public.is_active_farmer(),
  public.is_farm_active(),
  public.current_farmer_id(),
  public.accept_purchase_request(uuid, text),
  public.get_my_farmer_profile(),
  public.get_authorized_farmer_details(uuid),
  public.get_authorized_product_details(uuid)
TO authenticated;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_privileged_profile_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_farmer_verification() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_product_moderation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_purchase_request_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_purchase_request_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_message_integrity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_report_integrity() FROM PUBLIC, anon, authenticated;
