-- ============================================================================
-- AgriConnect — Comprehensive Database Security Hardening Migration
-- ============================================================================
-- Purpose:
--   1. Separate anon and authenticated SELECT policies on farmers & products so
--      anon never triggers functions whose EXECUTE was revoked from anon.
--   2. Protect farmer PII (phone) & precise GPS coordinates (latitude,
--      longitude) from unauthorized SELECT via PostgreSQL column-level grants +
--      owner/admin SECURITY DEFINER RPCs.
--   3. Exclude suspended farmers & suspended farmer user accounts from public
--      farmer and product discovery.
--   4. Validate seller account/farm status during purchase request creation and
--      acceptance (`validate_purchase_request_insert` & `accept_purchase_request`).
--   5. Enforce active user/farm checks (`is_active_user()`, `is_farm_active()`)
--      on all authenticated write RLS policies.
--   6. Prevent users from manipulating report status, resolution_notes, or
--      reporter_id via `protect_report_integrity()` trigger.
--   7. Harden `protect_farmer_verification()` on BEFORE INSERT OR UPDATE,
--      `protect_product_moderation()` on INSERT/UPDATE, and
--      `protect_purchase_request_update()` commercial/party immutability.
--   8. Enforce strict REVOKE/GRANT table, column, and function permissions.
--
-- Requirements met:
--   * Transactional (BEGIN ... COMMIT) and idempotent
--   * Preserves all existing data & tables (no DROP TABLE, no DELETE)
--   * Keeps Row Level Security enabled on all 9 tables
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. SAFE PUBLIC DISCOVERY & AUTHORIZED OWNER/ADMIN HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

-- Public-safe predicate checking whether a farmer's user profile is Active.
-- Explicitly granted to anon & authenticated so public RLS policies never call
-- admin/auth-restricted helpers.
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

-- Public-safe predicate checking whether a product's seller farm & user profile
-- are both non-suspended and active.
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

-- Authorized owner-only full farmer profile (including phone & coordinates)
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

-- Authorized owner-or-admin full farmer records (including phone & coordinates)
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

-- Authorized owner-or-admin product records (preserves exact product coordinates for owner/admin)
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
      RETURN QUERY
      SELECT * FROM public.products ORDER BY created_at DESC;
    ELSE
      RETURN QUERY
      SELECT * FROM public.products WHERE id = p_product_id;
    END IF;
    RETURN;
  END IF;

  IF p_product_id IS NULL THEN
    RETURN QUERY
    SELECT *
    FROM public.products
    WHERE farmer_id = public.current_farmer_id()
    ORDER BY created_at DESC;
  ELSE
    RETURN QUERY
    SELECT *
    FROM public.products
    WHERE id = p_product_id
      AND farmer_id = public.current_farmer_id();
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. HARDENED TRIGGER FUNCTIONS & ATOMIC ORDER ACCEPTANCE RPC
-- ----------------------------------------------------------------------------

-- Protect farmer verification & performance metrics on BOTH INSERT and UPDATE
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

DROP TRIGGER IF EXISTS trg_farmers_protect_verification ON public.farmers;
CREATE TRIGGER trg_farmers_protect_verification
  BEFORE INSERT OR UPDATE ON public.farmers
  FOR EACH ROW EXECUTE FUNCTION public.protect_farmer_verification();

-- Enforce product ownership, default moderation ('approved'), and admin-only featured placement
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

-- Enforce active buyer, active/non-suspended seller, product validity, and snapshot pricing
CREATE OR REPLACE FUNCTION public.validate_purchase_request_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product public.products%ROWTYPE;
  v_seller_user_id uuid;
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
  INTO v_seller_user_id, v_seller_verification, v_seller_status, v_seller_role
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
    IF v_seller_user_id = auth.uid() THEN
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

-- Enforce purchase request immutability and authorized status transitions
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
  IF current_setting('agriconnect.bypass_request_guard', true) = 'on' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Enforce atomic inventory deduction RPC for EVERY user including administrators
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Accepted' THEN
    RAISE EXCEPTION 'Use accept_purchase_request() RPC to accept a request and deduct inventory atomically.';
  END IF;

  v_is_admin := public.is_admin();
  v_is_buyer := (auth.uid() = OLD.buyer_id AND public.is_active_user());
  v_is_farmer := (public.current_farmer_id() = OLD.farmer_id AND public.is_farm_active());

  IF NOT v_is_admin THEN
    IF NOT (v_is_buyer OR v_is_farmer) THEN
      RAISE EXCEPTION 'Active account status is required to update purchase requests.';
    END IF;

    -- Immutable commercial & identity snapshot fields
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

    -- Farmers cannot tamper with buyer contact / delivery metadata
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
        NULL;
      ELSIF v_is_farmer AND (
        (OLD.status = 'Pending' AND NEW.status = 'Rejected') OR
        (OLD.status = 'Accepted' AND NEW.status = 'Dispatched') OR
        (OLD.status = 'Dispatched' AND NEW.status = 'Completed')
      ) THEN
        NULL;
      ELSE
        RAISE EXCEPTION 'Unauthorized or invalid status transition from % to %.', OLD.status, NEW.status;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Atomic order acceptance & inventory deduction validating active seller account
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

  SELECT * INTO v_req
  FROM public.purchase_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchase request not found.';
  END IF;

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
    RAISE EXCEPTION 'Active farm account required to accept purchase requests.';
  END IF;

  IF v_req.status <> 'Pending' OR v_req.inventory_deducted THEN
    RAISE EXCEPTION 'Purchase request % is already % and cannot be accepted again.', v_req.request_code, v_req.status;
  END IF;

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

DROP TRIGGER IF EXISTS trg_reports_protect_integrity ON public.reports;
CREATE TRIGGER trg_reports_protect_integrity
  BEFORE INSERT OR UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_report_integrity();

-- ----------------------------------------------------------------------------
-- 3. SEPARATE ANON & AUTHENTICATED RLS POLICIES + ACTIVE WRITE CHECKS
-- ----------------------------------------------------------------------------

-- profiles: require active user for non-admin updates
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((auth.uid() = id AND public.is_active_user()) OR public.is_admin())
  WITH CHECK ((auth.uid() = id AND public.is_active_user()) OR public.is_admin());

-- farmers: separate anon and authenticated SELECT policies + active write checks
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

DROP POLICY IF EXISTS "farmers_update_owner_or_admin" ON public.farmers;
CREATE POLICY "farmers_update_owner_or_admin"
  ON public.farmers FOR UPDATE
  TO authenticated
  USING ((user_id = auth.uid() AND public.is_farm_active()) OR public.is_admin())
  WITH CHECK ((user_id = auth.uid() AND public.is_farm_active()) OR public.is_admin());

-- products: separate anon and authenticated SELECT policies + hide suspended farms/accounts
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

-- messages: require active user when marking messages as read
DROP POLICY IF EXISTS "messages_update_recipient_read_or_admin" ON public.messages;
CREATE POLICY "messages_update_recipient_read_or_admin"
  ON public.messages FOR UPDATE
  TO authenticated
  USING ((recipient_id = auth.uid() AND public.is_active_user()) OR public.is_admin())
  WITH CHECK ((recipient_id = auth.uid() AND public.is_active_user()) OR public.is_admin());

-- reports: require active user on submit
DROP POLICY IF EXISTS "reports_insert_authenticated_own" ON public.reports;
CREATE POLICY "reports_insert_authenticated_own"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND public.is_active_user());

-- saved_products: require active user on wishlist inserts & deletes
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

-- ----------------------------------------------------------------------------
-- 4. LEAST-PRIVILEGE SCHEMA, COLUMN & FUNCTION GRANTS
-- ----------------------------------------------------------------------------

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

-- Anonymous: read-only non-PII discovery columns only (excludes farmers.phone,
-- farmers.user_id, farmers.latitude/longitude, and products.latitude/longitude)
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

-- Authenticated: table & column grants preserving owner/admin workflows while blocking
-- unauthorized direct reads of farmers.phone & precise GPS coordinates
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

-- Function privilege separation:
-- 1) Anon-safe public visibility predicates
REVOKE ALL ON FUNCTION public.is_public_active_farmer(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_public_active_farmer(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_product_publicly_visible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_product_publicly_visible(uuid) TO anon, authenticated;

-- 2) Authenticated-only helpers & RPCs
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

-- 3) Internal trigger functions: revoke direct RPC execution from PUBLIC, anon, authenticated
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_privileged_profile_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_farmer_verification() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_product_moderation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_purchase_request_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_purchase_request_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_message_integrity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_report_integrity() FROM PUBLIC, anon, authenticated;

COMMIT;
