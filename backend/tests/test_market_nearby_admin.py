def test_market_prices_and_nearby_discovery(app_with_role):
    public_client = app_with_role(None)

    mp_res = public_client.get("/api/v1/market-prices")
    assert mp_res.status_code == 200
    prices = mp_res.json()
    assert len(prices) == 1
    assert prices[0]["isDemoData"] is True
    assert "Demonstration" in prices[0]["source"]

    cmp_res = public_client.get(
        "/api/v1/market-prices/compare",
        params={"crop": "Tomato", "farmerPrice": 26, "unit": "kg"},
    )
    assert cmp_res.status_code == 200
    assert cmp_res.json()["comparison"]["modalPerKg"] == 24.5

    nearby_res = public_client.get("/api/v1/nearby", params={"query": "563101", "maxDistanceKm": 50})
    assert nearby_res.status_code == 200
    body = nearby_res.json()
    assert body["referenceLocation"]["district"] == "Kolar"
    assert len(body["farmers"]) == 1
    assert body["farmers"][0]["district"] == "Kolar"
    assert body["farmers"][0]["distanceKm"] is not None
    assert body["geoJson"]["type"] == "FeatureCollection"


def test_messages_saved_reports_and_admin_endpoints(app_with_role):
    customer = app_with_role("customer")
    admin = app_with_role("admin")

    # Saved products
    assert customer.post("/api/v1/saved-products", json={"productId": "prod-uuid-1"}).status_code == 201
    assert customer.get("/api/v1/saved-products").json() == ["prod-uuid-1"]
    assert customer.delete("/api/v1/saved-products/prod-uuid-1").status_code == 200

    # Messages
    msg_res = customer.post(
        "/api/v1/messages",
        json={"farmerId": "farmer-uuid-1", "productId": "prod-uuid-1", "text": "Fresh crates available?"},
    )
    assert msg_res.status_code == 201
    assert msg_res.json()["senderRole"] == "customer"

    # Reports
    rep_res = customer.post(
        "/api/v1/reports",
        json={
            "reportType": "Listing Check",
            "targetType": "Product",
            "targetId": "prod-uuid-1",
            "targetTitle": "Kolar Nati Tomatoes",
            "reason": "Need harvest certificate photo",
            "severity": "Low",
        },
    )
    assert rep_res.status_code == 201

    # Admin analytics & verification
    analytics = admin.get("/api/v1/admin/analytics")
    assert analytics.status_code == 200
    assert analytics.json()["summary"]["totalFarmers"] == 2

    verify = admin.patch(
        "/api/v1/admin/farmers/farmer-uuid-2/verify",
        json={"verificationStatus": "Verified"},
    )
    assert verify.status_code == 200
    assert verify.json()["verified"] is True
