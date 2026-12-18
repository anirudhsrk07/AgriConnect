import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_SQL = (ROOT / "database" / "schema.sql").read_text(encoding="utf-8")
HARDENING_SQL = (ROOT / "database" / "security_hardening.sql").read_text(encoding="utf-8")
GRANTS_SQL = (ROOT / "database" / "grants_verified.sql").read_text(encoding="utf-8")


def _strip_sql_comments(sql_text: str) -> str:
    return "\n".join(line for line in sql_text.splitlines() if not line.lstrip().startswith("--"))


def test_sql_migration_is_transactional_idempotent_and_preserves_rls():
    assert HARDENING_SQL.strip().startswith("--")
    assert "\nBEGIN;\n" in HARDENING_SQL
    assert HARDENING_SQL.strip().endswith("COMMIT;")
    clean_sql = _strip_sql_comments(HARDENING_SQL).upper()
    assert "DISABLE ROW LEVEL SECURITY" not in clean_sql
    assert "DROP TABLE" not in clean_sql
    assert "DELETE FROM" not in clean_sql
    assert "ENABLE ROW LEVEL SECURITY" in SCHEMA_SQL.upper()


def test_anon_policies_separated_and_do_not_call_revoked_functions():
    for sql_text in (HARDENING_SQL, SCHEMA_SQL):
        assert 'CREATE POLICY "farmers_select_anon"' in sql_text
        assert 'CREATE POLICY "farmers_select_authenticated"' in sql_text
        assert 'CREATE POLICY "products_select_anon"' in sql_text
        assert 'CREATE POLICY "products_select_authenticated"' in sql_text

    # Ensure anon policies do not call admin/auth functions whose EXECUTE is revoked from anon
    anon_blocks = re.findall(
        r'CREATE POLICY "(?:farmers|products)_select_anon"[\s\S]*?;',
        HARDENING_SQL,
    )
    assert len(anon_blocks) == 2
    for block in anon_blocks:
        assert "is_admin()" not in block
        assert "current_farmer_id()" not in block

    for fn in ("is_public_active_farmer(uuid)", "is_product_publicly_visible(uuid)"):
        assert f"GRANT EXECUTE ON FUNCTION public.{fn} TO anon, authenticated;" in HARDENING_SQL
        assert f"GRANT EXECUTE ON FUNCTION public.{fn} TO anon, authenticated;" in GRANTS_SQL


def test_column_grants_protect_phone_and_exact_coordinates():
    for sql_text in (HARDENING_SQL, GRANTS_SQL):
        farmer_grants = re.findall(
            r"GRANT SELECT \(([^)]+)\) ON TABLE public\.farmers TO (anon|authenticated);",
            sql_text,
        )
        assert len(farmer_grants) == 2
        for cols_raw, role in farmer_grants:
            cols = {c.strip() for c in cols_raw.split(",") if c.strip()}
            assert "phone" not in cols
            assert "latitude" not in cols
            assert "longitude" not in cols
            if role == "anon":
                assert "user_id" not in cols

        product_grants = re.findall(
            r"GRANT SELECT \(([^)]+)\) ON TABLE public\.products TO (anon|authenticated);",
            sql_text,
        )
        assert len(product_grants) == 2
        for prod_cols_raw, _role in product_grants:
            prod_cols = {c.strip() for c in prod_cols_raw.split(",") if c.strip()}
            assert "latitude" not in prod_cols
            assert "longitude" not in prod_cols


def test_all_security_definer_functions_pin_search_path():
    for name, sql_text in (("schema.sql", SCHEMA_SQL), ("security_hardening.sql", HARDENING_SQL)):
        fn_blocks = re.findall(
            r"CREATE OR REPLACE FUNCTION public\.([a-zA-Z0-9_]+)\([\s\S]*?AS \$\$",
            sql_text,
        )
        sec_definer_blocks = re.findall(
            r"CREATE OR REPLACE FUNCTION public\.([a-zA-Z0-9_]+)\([\s\S]*?SECURITY DEFINER[\s\S]*?AS \$\$",
            sql_text,
        )
        assert sec_definer_blocks, f"Expected SECURITY DEFINER functions in {name}"
        for fn_match in re.finditer(
            r"CREATE OR REPLACE FUNCTION (public\.[a-zA-Z0-9_]+\([\s\S]*?)AS \$\$",
            sql_text,
        ):
            header = fn_match.group(1)
            if "SECURITY DEFINER" in header:
                assert "SET search_path = public" in header, f"Missing search_path in {header[:80]}"
        assert len(fn_blocks) >= len(sec_definer_blocks)


def test_hardened_triggers_and_active_write_policies_present():
    assert "CREATE TRIGGER trg_farmers_protect_verification\n  BEFORE INSERT OR UPDATE ON public.farmers" in HARDENING_SQL
    assert "CREATE TRIGGER trg_reports_protect_integrity\n  BEFORE INSERT OR UPDATE ON public.reports" in HARDENING_SQL
    assert "Only administrators can update or resolve reports." in HARDENING_SQL
    assert "profiles_update_own_or_admin" in HARDENING_SQL and "public.is_active_user()" in HARDENING_SQL
    assert "saved_products_insert_own" in HARDENING_SQL
    assert "Cannot submit purchase request because the seller account is suspended or inactive." in HARDENING_SQL
    assert "Suspended or inactive seller accounts cannot accept purchase requests." in HARDENING_SQL


def test_public_endpoints_mask_farmer_phone_and_exact_coordinates(app_with_role, demo_store):
    # Give farmer exact GPS coordinates that differ slightly from Mulbagal 563131 centroid (13.1642, 78.3947)
    demo_store["farmers"][0]["latitude"] = 13.199999
    demo_store["farmers"][0]["longitude"] = 78.311111
    demo_store["products"][0]["latitude"] = 13.199999
    demo_store["products"][0]["longitude"] = 78.311111

    public_client = app_with_role(None)
    farmer_client = app_with_role("farmer")
    admin_client = app_with_role("admin")

    # Public product listing must mask farmer phone & exact GPS coordinates
    prods = public_client.get("/api/v1/products").json()
    assert prods[0]["farmer"]["phone"] == ""
    assert prods[0]["farmer"]["userId"] is None
    assert prods[0]["coordinates"] != {"lat": 13.199999, "lng": 78.311111}
    assert prods[0]["coordinates"] == {"lat": 13.1642, "lng": 78.3947}

    # Public farmers & nearby discovery must hide farmer phone & exact GPS coordinates
    farmers = public_client.get("/api/v1/farmers").json()
    assert all(f["phone"] == "" for f in farmers)
    assert farmers[1]["coordinates"] != {"lat": 13.199999, "lng": 78.311111}

    nearby = public_client.get("/api/v1/nearby", params={"query": "563101"}).json()
    assert all(f["phone"] == "" for f in nearby["farmers"])

    # Authorized owner & admin still receive full phone & exact GPS coordinates
    my_farmer = farmer_client.get("/api/v1/farmers/me").json()
    assert my_farmer["phone"] == "+91 98450 23104"
    assert my_farmer["coordinates"] == {"lat": 13.199999, "lng": 78.311111}

    admin_farmers = admin_client.get("/api/v1/admin/farmers").json()
    assert admin_farmers[0]["phone"] == "+91 98450 23104"
    assert admin_farmers[0]["coordinates"] == {"lat": 13.199999, "lng": 78.311111}


def test_suspended_farmer_hidden_from_discovery_and_blocked_from_orders(app_with_role, demo_store):
    public_client = app_with_role(None)
    customer_client = app_with_role("customer")

    demo_store["farmers"][0]["verification_status"] = "Suspended"

    # Excluded from public products, product detail, farmers, and nearby discovery
    assert len(public_client.get("/api/v1/products").json()) == 0
    assert public_client.get("/api/v1/products/prod-uuid-1").status_code == 404
    public_farmers = public_client.get("/api/v1/farmers").json()
    assert all(f["id"] != "farmer-uuid-1" for f in public_farmers)

    # Customer cannot create purchase request for suspended seller's product
    res = customer_client.post(
        "/api/v1/purchase-requests",
        json={
            "productId": "prod-uuid-1",
            "quantity": 10,
            "buyerName": "Ananya Deshpande",
            "buyerSegment": "Retailer",
            "buyerPhone": "+91 98801 55219",
            "buyerLocation": "Indiranagar, Bengaluru",
            "deliveryMode": "Direct Farm Van Delivery",
        },
    )
    assert res.status_code == 400
    assert "suspended" in res.json()["detail"].lower()


def test_unauthorized_order_transitions_and_report_update_blocked(app_with_role):
    customer = app_with_role("customer")
    farmer = app_with_role("farmer")

    created = customer.post(
        "/api/v1/purchase-requests",
        json={
            "productId": "prod-uuid-1",
            "quantity": 10,
            "buyerName": "Ananya Deshpande",
            "buyerSegment": "Retailer",
            "buyerPhone": "+91 98801 55219",
            "buyerLocation": "Indiranagar, Bengaluru",
            "deliveryMode": "Direct Farm Van Delivery",
        },
    )
    assert created.status_code == 201
    req_id = created.json()["id"]

    # Buyer cannot accept or dispatch an order
    assert customer.patch(f"/api/v1/purchase-requests/{req_id}", json={"status": "Accepted"}).status_code == 403
    assert customer.patch(f"/api/v1/purchase-requests/{req_id}", json={"status": "Dispatched"}).status_code == 403

    # Farmer cannot cancel a buyer's request
    assert farmer.patch(f"/api/v1/purchase-requests/{req_id}", json={"status": "Cancelled"}).status_code == 403

    # Non-admin cannot resolve/update reports
    assert customer.patch("/api/v1/admin/reports/rep-uuid-1", json={"status": "Resolved"}).status_code == 403
    assert farmer.patch("/api/v1/admin/reports/rep-uuid-1", json={"status": "Resolved"}).status_code == 403


def test_owner_can_retrieve_own_product_coordinates_and_grants_never_reopen_pii(app_with_role, demo_store):
    demo_store["products"][0]["latitude"] = 13.199999
    demo_store["products"][0]["longitude"] = 78.311111

    farmer_client = app_with_role("farmer")
    public_client = app_with_role(None)

    public_list = public_client.get("/api/v1/products").json()
    assert public_list[0]["coordinates"] == {"lat": 13.1642, "lng": 78.3947}

    own_list = farmer_client.get("/api/v1/products/mine")
    assert own_list.status_code == 200
    assert own_list.json()[0]["coordinates"] == {"lat": 13.199999, "lng": 78.311111}

    # Verify schema.sql, grants_verified.sql, grants.sql, and security_hardening.sql contain zero unrestricted table grants on farmers/products
    for path in (
        ROOT / "database" / "schema.sql",
        ROOT / "database" / "grants_verified.sql",
        ROOT / "database" / "grants.sql",
        ROOT / "database" / "security_hardening.sql",
    ):
        txt = _strip_sql_comments(path.read_text(encoding="utf-8"))
        assert not re.search(r"GRANT\s+SELECT\s+ON\s+(?:TABLE\s+)?public\.(?:farmers|products)\b", txt, re.IGNORECASE), path.name

    # Verify moderation recheck & admin RPC enforcement in security_hardening.sql and schema.sql
    for sql_text in (HARDENING_SQL, SCHEMA_SQL):
        assert "v_product.moderation_status <> 'approved'" in sql_text
        # Ensure NEW.status = 'Accepted' guard appears BEFORE IF NOT v_is_admin THEN
        fn_section = sql_text.split("CREATE OR REPLACE FUNCTION public.protect_purchase_request_update()")[1].split("$$;")[0]
        assert fn_section.index("NEW.status = 'Accepted'") < fn_section.index("IF NOT v_is_admin THEN")
