-- ============================================================================
-- AgriConnect — Demonstration Seed Data (Karnataka Markets & Sample Prices)
--
-- IMPORTANT NOTICE:
--   All records inserted by this script are explicitly marked as
--   DEMONSTRATION DATA (is_demo_data = true). They do NOT represent live
--   government APMC feeds and are intended strictly for academic evaluation.
--
-- SECURITY:
--   - Does NOT insert fake auth.users rows or hardcoded passwords.
--   - Sample products depend on real farmer identities; see Section 3 below
--     for seeding sample products AFTER registering a real farmer via Auth.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SAMPLE KARNATAKA MARKETS (APMC / MANDI HUBS — DEMO LOCATIONS)
-- ----------------------------------------------------------------------------
INSERT INTO public.markets (
  market_name, district, taluk, pin_code, latitude, longitude, market_type, is_demo_data
)
VALUES
  ('Kolar APMC Market', 'Kolar', 'Kolar', '563101', 13.136200, 78.129100, 'APMC Yard', true),
  ('Yeshwanthpur APMC Yard', 'Bengaluru Urban', 'Bengaluru North', '560022', 13.028500, 77.540900, 'APMC Yard', true),
  ('Ballari APMC Market', 'Ballari', 'Ballari', '583101', 15.139400, 76.921400, 'APMC Yard', true),
  ('Mandya APMC Market', 'Mandya', 'Mandya', '571401', 12.521800, 76.895100, 'APMC Yard', true),
  ('Bandipalya APMC Mysuru', 'Mysuru', 'Mysuru', '570001', 12.295800, 76.639400, 'APMC Yard', true),
  ('Tiptur APMC Yard', 'Tumakuru', 'Tiptur', '572201', 13.256200, 76.477900, 'APMC Yard', true),
  ('Chamarajanagar APMC', 'Chamarajanagar', 'Chamarajanagar', '571313', 11.926100, 76.943700, 'APMC Yard', true),
  ('Madikeri Spice Yard', 'Kodagu', 'Madikeri', '571201', 12.424400, 75.738200, 'Spice Auction Yard', true),
  ('Chikkamagaluru Coffee Auction', 'Chikkamagaluru', 'Chikkamagaluru', '577101', 13.316100, 75.772000, 'Estate Auction', true),
  ('Hassan APMC Market', 'Hassan', 'Hassan', '573201', 13.003300, 76.100400, 'APMC Yard', true),
  ('Ramanagara Mango Mandi', 'Ramanagara', 'Ramanagara', '562159', 12.715000, 77.281400, 'Seasonal Mandi', true)
ON CONFLICT (market_name) DO UPDATE
SET
  district = EXCLUDED.district,
  taluk = EXCLUDED.taluk,
  pin_code = EXCLUDED.pin_code,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  market_type = EXCLUDED.market_type,
  is_demo_data = true;

-- ----------------------------------------------------------------------------
-- 2. SAMPLE MARKET PRICES (CLEARLY LABELED AS DEMONSTRATION DATA)
-- ----------------------------------------------------------------------------
WITH market_lookup AS (
  SELECT id, market_name FROM public.markets
)
INSERT INTO public.market_prices (
  market_id,
  commodity,
  variety,
  category,
  min_price,
  max_price,
  modal_price,
  unit,
  arrivals_tonnes,
  trend_pct,
  price_date,
  last_updated_label,
  source,
  is_demo_data,
  history
)
SELECT
  m.id,
  v.commodity,
  v.variety,
  v.category,
  v.min_price,
  v.max_price,
  v.modal_price,
  'Quintal',
  v.arrivals_tonnes,
  v.trend_pct,
  DATE '2026-12-18',
  v.last_updated_label,
  'Demonstration Dataset (Krishi Marata Vahini Format — Sample Only)',
  true,
  v.history::jsonb
FROM (
  VALUES
    (
      'Kolar APMC Market', 'Tomato', 'Nati / Local', 'Vegetables',
      1850.00, 2950.00, 2450.00, 412.00, 6.50, '2026-12-18 09:30 IST (Demo)',
      '[{"date":"Nov 20","min":1500,"modal":1950,"max":2400},{"date":"Nov 25","min":1650,"modal":2100,"max":2550},{"date":"Nov 30","min":1700,"modal":2200,"max":2680},{"date":"Dec 05","min":1600,"modal":2120,"max":2590},{"date":"Dec 10","min":1780,"modal":2300,"max":2780},{"date":"Dec 14","min":1820,"modal":2380,"max":2850},{"date":"Dec 18","min":1850,"modal":2450,"max":2950}]'
    ),
    (
      'Yeshwanthpur APMC Yard', 'Onion', 'Ballari Red', 'Vegetables',
      2400.00, 3800.00, 3250.00, 890.00, -2.40, '2026-12-18 10:15 IST (Demo)',
      '[{"date":"Nov 20","min":2700,"modal":3500,"max":4100},{"date":"Nov 25","min":2650,"modal":3420,"max":4050},{"date":"Nov 30","min":2600,"modal":3380,"max":3980},{"date":"Dec 05","min":2550,"modal":3340,"max":3900},{"date":"Dec 10","min":2500,"modal":3310,"max":3860},{"date":"Dec 14","min":2450,"modal":3280,"max":3820},{"date":"Dec 18","min":2400,"modal":3250,"max":3800}]'
    ),
    (
      'Ballari APMC Market', 'Onion', 'Medium Red', 'Vegetables',
      2150.00, 3500.00, 2980.00, 540.00, -1.80, '2026-12-18 09:45 IST (Demo)',
      '[{"date":"Nov 20","min":2400,"modal":3180,"max":3750},{"date":"Nov 25","min":2350,"modal":3120,"max":3690},{"date":"Nov 30","min":2300,"modal":3090,"max":3650},{"date":"Dec 05","min":2250,"modal":3040,"max":3600},{"date":"Dec 10","min":2200,"modal":3010,"max":3550},{"date":"Dec 14","min":2180,"modal":3000,"max":3520},{"date":"Dec 18","min":2150,"modal":2980,"max":3500}]'
    ),
    (
      'Mandya APMC Market', 'Ragi (Finger Millet)', 'Local / GPU-28', 'Grains & Millets',
      3450.00, 4300.00, 3920.00, 165.00, 3.10, '2026-12-18 09:00 IST (Demo)',
      '[{"date":"Nov 20","min":3250,"modal":3720,"max":4050},{"date":"Nov 25","min":3300,"modal":3760,"max":4100},{"date":"Nov 30","min":3340,"modal":3800,"max":4120},{"date":"Dec 05","min":3380,"modal":3840,"max":4180},{"date":"Dec 10","min":3400,"modal":3870,"max":4220},{"date":"Dec 14","min":3430,"modal":3900,"max":4260},{"date":"Dec 18","min":3450,"modal":3920,"max":4300}]'
    ),
    (
      'Bandipalya APMC Mysuru', 'Paddy (Sona Masoori)', 'Fine Super', 'Grains & Millets',
      2320.00, 2980.00, 2680.00, 620.00, 1.90, '2026-12-18 10:05 IST (Demo)',
      '[{"date":"Nov 20","min":2200,"modal":2540,"max":2840},{"date":"Nov 25","min":2220,"modal":2570,"max":2860},{"date":"Nov 30","min":2250,"modal":2600,"max":2890},{"date":"Dec 05","min":2280,"modal":2620,"max":2920},{"date":"Dec 10","min":2290,"modal":2650,"max":2940},{"date":"Dec 14","min":2310,"modal":2665,"max":2960},{"date":"Dec 18","min":2320,"modal":2680,"max":2980}]'
    ),
    (
      'Tiptur APMC Yard', 'Copra (Tiptur)', 'Ball Copra Grade A', 'Coconut & Oilseeds',
      11200.00, 14100.00, 13150.00, 285.00, 4.80, '2026-12-18 11:00 IST (Demo)',
      '[{"date":"Nov 20","min":10500,"modal":12200,"max":13300},{"date":"Nov 25","min":10700,"modal":12450,"max":13500},{"date":"Nov 30","min":10850,"modal":12650,"max":13650},{"date":"Dec 05","min":10950,"modal":12800,"max":13800},{"date":"Dec 10","min":11050,"modal":12940,"max":13920},{"date":"Dec 14","min":11120,"modal":13040,"max":14010},{"date":"Dec 18","min":11200,"modal":13150,"max":14100}]'
    ),
    (
      'Chamarajanagar APMC', 'Turmeric', 'Whole Finger', 'Spices & Coffee',
      12800.00, 17400.00, 15600.00, 74.00, 5.20, '2026-12-18 09:20 IST (Demo)',
      '[{"date":"Nov 20","min":12100,"modal":14400,"max":16200},{"date":"Nov 25","min":12250,"modal":14650,"max":16450},{"date":"Nov 30","min":12400,"modal":14850,"max":16700},{"date":"Dec 05","min":12500,"modal":15050,"max":16950},{"date":"Dec 10","min":12650,"modal":15280,"max":17150},{"date":"Dec 14","min":12720,"modal":15440,"max":17280},{"date":"Dec 18","min":12800,"modal":15600,"max":17400}]'
    ),
    (
      'Madikeri Spice Yard', 'Black Pepper', 'Ungarbled / Bold', 'Spices & Coffee',
      59000.00, 67500.00, 64200.00, 32.00, 2.70, '2026-12-18 10:40 IST (Demo)',
      '[{"date":"Nov 20","min":57500,"modal":61800,"max":65000},{"date":"Nov 25","min":57800,"modal":62200,"max":65500},{"date":"Nov 30","min":58100,"modal":62700,"max":66000},{"date":"Dec 05","min":58400,"modal":63100,"max":66400},{"date":"Dec 10","min":58600,"modal":63500,"max":66800},{"date":"Dec 14","min":58800,"modal":63900,"max":67200},{"date":"Dec 18","min":59000,"modal":64200,"max":67500}]'
    ),
    (
      'Chikkamagaluru Coffee Auction', 'Arabica Coffee (Parchment)', 'Plantation A', 'Spices & Coffee',
      44500.00, 52800.00, 49200.00, 48.00, 3.90, '2026-12-18 11:10 IST (Demo)',
      '[{"date":"Nov 20","min":42500,"modal":46800,"max":50200},{"date":"Nov 25","min":43000,"modal":47200,"max":50800},{"date":"Nov 30","min":43400,"modal":47700,"max":51200},{"date":"Dec 05","min":43700,"modal":48100,"max":51600},{"date":"Dec 10","min":44000,"modal":48500,"max":52000},{"date":"Dec 14","min":44250,"modal":48850,"max":52400},{"date":"Dec 18","min":44500,"modal":49200,"max":52800}]'
    ),
    (
      'Hassan APMC Market', 'Potato', 'Kufri Jyoti', 'Vegetables',
      2100.00, 3100.00, 2680.00, 310.00, -1.10, '2026-12-18 09:15 IST (Demo)',
      '[{"date":"Nov 20","min":2200,"modal":2790,"max":3250},{"date":"Nov 25","min":2180,"modal":2760,"max":3220},{"date":"Nov 30","min":2160,"modal":2740,"max":3190},{"date":"Dec 05","min":2150,"modal":2720,"max":3160},{"date":"Dec 10","min":2130,"modal":2700,"max":3140},{"date":"Dec 14","min":2110,"modal":2690,"max":3120},{"date":"Dec 18","min":2100,"modal":2680,"max":3100}]'
    ),
    (
      'Yeshwanthpur APMC Yard', 'Okra (Bhindi)', 'Green Tender', 'Greens & Herbs',
      3100.00, 4600.00, 3950.00, 95.00, 2.20, '2026-12-18 08:50 IST (Demo)',
      '[{"date":"Nov 20","min":2900,"modal":3750,"max":4300},{"date":"Nov 25","min":2950,"modal":3800,"max":4380},{"date":"Nov 30","min":3000,"modal":3840,"max":4420},{"date":"Dec 05","min":3020,"modal":3880,"max":4480},{"date":"Dec 10","min":3050,"modal":3910,"max":4520},{"date":"Dec 14","min":3080,"modal":3930,"max":4560},{"date":"Dec 18","min":3100,"modal":3950,"max":4600}]'
    ),
    (
      'Ramanagara Mango Mandi', 'Mango', 'Early Raspuri / Badami', 'Fruits',
      7800.00, 12200.00, 9800.00, 45.00, 8.40, '2026-12-18 10:30 IST (Demo)',
      '[{"date":"Nov 20","min":7000,"modal":8700,"max":10800},{"date":"Nov 25","min":7150,"modal":8900,"max":11100},{"date":"Nov 30","min":7300,"modal":9100,"max":11400},{"date":"Dec 05","min":7450,"modal":9300,"max":11650},{"date":"Dec 10","min":7600,"modal":9500,"max":11900},{"date":"Dec 14","min":7700,"modal":9650,"max":12050},{"date":"Dec 18","min":7800,"modal":9800,"max":12200}]'
    )
) AS v(
  market_name, commodity, variety, category,
  min_price, max_price, modal_price, arrivals_tonnes, trend_pct,
  last_updated_label, history
)
JOIN market_lookup m ON m.market_name = v.market_name
ON CONFLICT (market_id, commodity, variety, price_date) DO UPDATE
SET
  min_price = EXCLUDED.min_price,
  max_price = EXCLUDED.max_price,
  modal_price = EXCLUDED.modal_price,
  arrivals_tonnes = EXCLUDED.arrivals_tonnes,
  trend_pct = EXCLUDED.trend_pct,
  last_updated_label = EXCLUDED.last_updated_label,
  history = EXCLUDED.history,
  is_demo_data = true;

-- ----------------------------------------------------------------------------
-- 3. POST-REGISTRATION FARMER PRODUCT SEED PROCEDURE
-- ----------------------------------------------------------------------------
-- Because products require a valid farmer linked to a real auth.users identity,
-- do NOT insert fake auth.users rows. Instead:
--   Step A: Register a real farmer user via the app's /register?role=farmer page
--           (or Supabase Auth > Users > Invite / Add user with role='farmer').
--   Step B: Run the function below from the Supabase SQL Editor (trusted role)
--           passing that farmer's registered email address:
--
--     SELECT public.seed_demo_products_for_farmer('your-farmer@example.com');
--
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.seed_demo_products_for_farmer(p_farmer_email text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_farmer public.farmers%ROWTYPE;
  v_inserted integer := 0;
BEGIN
  -- Restrict execution to trusted SQL Editor (auth.uid() IS NULL) or verified admins
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only trusted administrators can run seed_demo_products_for_farmer.';
  END IF;

  SELECT f.* INTO v_farmer
  FROM public.farmers f
  JOIN public.profiles p ON p.id = f.user_id
  WHERE lower(p.email) = lower(trim(p_farmer_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No registered farmer found for email "%". Register the farmer via Supabase Auth first.', p_farmer_email;
  END IF;

  INSERT INTO public.products (
    farmer_id, name, variety, category, district, taluk, pin_code,
    latitude, longitude, price, unit, min_order_qty, available_qty,
    harvest_date, shelf_life, grade, is_organic, availability,
    moderation_status, image_url, apmc_crop_key, featured, description, highlights
  )
  SELECT
    v_farmer.id, s.name, s.variety, s.category,
    v_farmer.district, coalesce(v_farmer.taluk, v_farmer.district), v_farmer.pin_code,
    s.lat, s.lng, s.price, s.unit, s.min_qty, s.avail_qty,
    s.harvest_date, s.shelf_life, s.grade, s.is_organic, 'In Stock',
    'approved', s.image_url, s.apmc_key, s.featured, s.description, s.highlights
  FROM (
    VALUES
      (
        'Kolar Nati Tomatoes (Grade A)', 'Desi Nati / Arka Vikas', 'Vegetables',
        coalesce(v_farmer.latitude, 13.164200), coalesce(v_farmer.longitude, 78.394700),
        26.00, 'kg', 10, 1450, CURRENT_DATE - 1, '6-8 days at ambient shade',
        'Grade A (Uniform Firm)', false, '/images/tomatoes.jpg', 'Tomato', true,
        'Vine-ripened Nati tomatoes picked at dawn, sorted into 25 kg ventilated crates.',
        ARRAY['Picked within 24 hrs', 'Zero wax coating', 'Crate packaging ready']
      ),
      (
        'Organic Rainfed Finger Millet (Ragi)', 'GPU-28 Traditional Variety', 'Grains & Millets',
        coalesce(v_farmer.latitude, 13.256200), coalesce(v_farmer.longitude, 76.477900),
        42.00, 'kg', 10, 2600, CURRENT_DATE - 10, '9 months sealed',
        'Cleaned & Destoned', true, '/images/ragi.jpg', 'Ragi (Finger Millet)', true,
        'Nutrient-dense Karnataka rainfed GPU-28 Ragi grown without synthetic fertilizers.',
        ARRAY['100% Chemical-Free', 'Destoned & cleaned', 'High calcium traditional seed']
      ),
      (
        'Mandya Fresh Okra, Brinjal & Greens Basket', 'Daily Mixed Vegetable Crate', 'Greens & Herbs',
        coalesce(v_farmer.latitude, 13.164200), coalesce(v_farmer.longitude, 78.394700),
        44.00, 'kg', 5, 780, CURRENT_DATE, '3-4 days refrigerated',
        'Farm-Gate Daily Assortment', false, '/images/vegetables.jpg', 'Okra (Bhindi)', false,
        'Harvested before 6:30 AM: tender green okra, purple brinjal, drumsticks, and coriander.',
        ARRAY['Harvested today', 'Direct farm dispatch', 'Residue-tested water']
      )
  ) AS s(
    name, variety, category, lat, lng, price, unit, min_qty, avail_qty,
    harvest_date, shelf_life, grade, is_organic, image_url, apmc_key, featured,
    description, highlights
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.products existing
    WHERE existing.farmer_id = v_farmer.id
      AND existing.name = s.name
  );

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.seed_demo_products_for_farmer(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seed_demo_products_for_farmer(text) TO authenticated;
