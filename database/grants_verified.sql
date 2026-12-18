-- ============================================================================
-- AgriConnect — Verified Least-Privilege SQL Grants for Supabase
-- ============================================================================
-- Consistent with database/schema.sql and database/security_hardening.sql.
--
-- Security Model:
--   * Row Level Security (RLS) remains strictly enabled on all 9 tables.
--   * Anonymous (`anon`) receives read-only SELECT on non-PII discovery
--     columns of farmers & products (excluding phone, user_id, and exact
--     latitude/longitude), plus markets & market_prices.
--   * Authenticated (`authenticated`) likewise cannot SELECT farmers.phone or
--     exact GPS coordinates directly from tables; owners and admins read full
--     details exclusively via get_my_farmer_profile() /
--     get_authorized_farmer_details(uuid).
--   * Anonymous RLS policies call only functions explicitly granted to `anon`.
-- ============================================================================

BEGIN;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 1. Reset default / legacy broad grants across all 9 application tables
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

-- 2. Anonymous role (`anon`) — strictly public non-PII discovery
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

-- 3. Authenticated role (`authenticated`)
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

-- 4. Function execution privileges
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

-- Trigger functions are invoked internally by PostgreSQL triggers only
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
