# AgriConnect — Supabase Database, Storage & Security Setup Guide

This directory contains the PostgreSQL schema, Row Level Security (RLS) policies, atomic inventory RPC, Supabase Storage bucket rules, and demonstration seed data for **AgriConnect**.

> **Important:** Do not execute remote SQL against production without reviewing it first, and **never** expose your Supabase `service_role` key in `frontend/.env.local` or client-side code. Keep `VITE_USE_MOCK_DATA=true` until your Supabase project, schema, and seed data are verified.

---

## 1. Files in `database/`

| File | Purpose |
| :--- | :--- |
| `schema.sql` | 9 tables, constraints, indexes, triggers, RLS policies, and `accept_purchase_request()` atomic RPC |
| `grants.sql` | Initial table-level grant helper script |
| `grants_verified.sql` | Verified least-privilege `REVOKE`/`GRANT` script for `anon`, `authenticated`, and helper/RPC functions |
| `security_hardening.sql` | Comprehensive idempotent security hardening migration (separated anon/auth SELECTs, column PII/GPS protection, active-user & seller checks, report integrity trigger, least-privilege grants) |
| `storage.sql` | `product-images` public-read storage bucket and farmer folder-isolated upload policies |
| `seed.sql` | Karnataka demonstration `markets` & `market_prices` (`is_demo_data = true`) + post-signup product seed function |

---

## 2. Exact SQL Execution Order

1. Open your **Supabase Dashboard** → **SQL Editor**.
2. Run **`database/schema.sql`** in full first.
   - Creates `profiles`, `farmers`, `products`, `purchase_requests`, `markets`, `market_prices`, `messages`, `reports`, and `saved_products`.
   - Installs `handle_new_user()` trigger on `auth.users`, privilege-escalation guards, and `accept_purchase_request()`.
   - Enables Row Level Security on all 9 tables.
3. Run **`database/storage.sql`** second.
   - Creates/configures the `product-images` bucket (`public = true`, 5 MB limit, `image/jpeg`, `image/png`, `image/webp`) and storage RLS policies.
4. Run **`database/seed.sql`** third.
   - Inserts 11 Karnataka sample APMC/mandi `markets` and 12 clearly labeled demonstration `market_prices` records.
   - Installs `public.seed_demo_products_for_farmer(p_farmer_email)` for seeding sample products after a real farmer signs up.
5. Run **`database/security_hardening.sql`** (or `database/grants_verified.sql` on fresh hardened schemas) to separate anonymous vs. authenticated `SELECT` policies, protect `farmers.phone` & precise GPS coordinates, enforce active seller/user checks, and apply least-privilege SQL grants while keeping RLS active.

---

## 3. Authentication Configuration (Supabase Dashboard)

1. Go to **Authentication → Providers → Email**:
   - Ensure **Email** provider is enabled.
   - For rapid academic demo testing, you may optionally toggle **Confirm email** OFF so newly registered farmers/customers receive an immediate session; if left ON, the frontend detects `requiresEmailConfirmation` and prompts the user to verify their email before signing in.
2. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:5173` (or your deployed frontend URL).
   - Add `http://localhost:5173/**` under **Redirect URLs**.
3. **Self-Signup Role Safety**:
   - Clients can only register as `customer` or `farmer` via `/register`.
   - `public.handle_new_user()` automatically creates the `public.profiles` row (and a `Pending` row in `public.farmers` when `role = 'farmer'`).
   - Any attempt to pass `role = 'admin'` during client signup is automatically downgraded to `'customer'` by the trigger.

---

## 4. Storage Setup (`product-images`)

`database/storage.sql` configures:
- **Bucket ID**: `product-images` (`public = true`)
- **Validation**: Max file size **5 MB** (`5242880` bytes), MIME types `image/jpeg`, `image/png`, `image/webp`, and file extension check (`jpg`, `jpeg`, `png`, `webp`).
- **Access Rules**:
  - Public (`anon` and `authenticated`) can read product images.
  - Only active authenticated farmers (`role = 'farmer'`) can `INSERT`, `UPDATE`, or `DELETE` objects inside their own `<auth.uid()>/...` folder.

---

## 5. Frontend Environment Variable Configuration

Create `frontend/.env.local` (already ignored by Git via `.gitignore`):

```bash
cd frontend
cp .env.example .env.local
```

Populate `frontend/.env.local`:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-public-key>
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_DATA=false
```

- Keep `VITE_USE_MOCK_DATA=true` while presenting locally with the offline Karnataka sample dataset.
- Switch to `VITE_USE_MOCK_DATA=false` **only after** `schema.sql`, `storage.sql`, and `seed.sql` are applied and verified. When `VITE_USE_MOCK_DATA=false`, the frontend will not fall back to mock authentication or mock data.

---

## 6. Secure Admin Setup & Farmer Seeding

### Promoting a Trusted Admin Account
Admin accounts cannot be self-registered. After creating the user normally via Supabase Auth (or `/register`):

```sql
-- Run ONLY from trusted Supabase SQL Editor (postgres / service role)
UPDATE public.profiles
SET role = 'admin',
    buyer_segment = 'Platform Moderator',
    organization = 'AgriConnect Governance Desk'
WHERE lower(email) = lower('admin@yourdomain.com');
```

### Seeding Sample Products for a Real Registered Farmer
Because `products` enforces a foreign key to a real `farmers` → `profiles` → `auth.users` identity:
1. Register a farmer account via `/register?role=farmer` (or Supabase Auth).
2. (Optional) Verify the farmer in the Admin Console or SQL Editor:
   ```sql
   UPDATE public.farmers
   SET verified = true,
       verification_status = 'Verified'
   WHERE user_id = (
     SELECT id FROM public.profiles WHERE lower(email) = lower('farmer@yourdomain.com')
   );
   ```
3. Run the post-registration helper installed by `database/seed.sql`:
   ```sql
   SELECT public.seed_demo_products_for_farmer('farmer@yourdomain.com');
   ```

---

## 7. Verification & Testing Checklist

1. **Profile Auto-Creation**: Sign up as a new farmer and a new customer; confirm rows appear automatically in `public.profiles` and `public.farmers` (with `verification_status = 'Pending'`).
2. **Role Escalation Guard**: While signed in as a customer or farmer, attempt `supabase.from('profiles').update({ role: 'admin' }).eq('id', user.id)` — confirm PostgreSQL rejects it (`Only trusted administrators can assign or modify user roles`).
3. **Farmer Product Ownership**: Attempt to update/delete another farmer's product from a different farmer session — confirm RLS denies the operation.
4. **Atomic Acceptance & Oversell Protection**:
   - Create a purchase request as a customer for `10 kg`.
   - Call `supabase.rpc('accept_purchase_request', { p_request_id: '<uuid>' })` as the owning farmer.
   - Verify `purchase_requests.status = 'Accepted'`, `inventory_deducted = true`, and `products.available_qty` decreased by `10`.
   - Attempt to accept the same request again or accept a request exceeding `available_qty` — confirm the RPC raises an error and rolls back cleanly.
5. **Storage Folder Isolation**: Upload a crop image as a farmer via `/farmer/add-product`; verify the object key starts with `<auth.uid()>/` and rejects files > 5 MB or non-image types.
6. **Message Privacy**: Verify users can only `SELECT` messages where `sender_id = auth.uid()` or `recipient_id = auth.uid()`.
