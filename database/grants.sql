-- ============================================================================
-- AgriConnect — Least-Privilege Table & Function Grants (Synced)
-- ============================================================================
-- Aligned with database/security_hardening.sql and database/grants_verified.sql
-- so executing this file cannot restore unrestricted column access to
-- farmers.phone or private GPS coordinates (latitude / longitude).
-- ============================================================================

BEGIN;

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

GRANT EXECUTE ON FUNCTION public.accept_purchase_request(uuid, text) TO authenticated;

COMMIT;
