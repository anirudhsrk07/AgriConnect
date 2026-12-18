def test_purchase_request_flow_and_atomic_accept_rpc(app_with_role, fake_client, demo_store):
    customer = app_with_role("customer")
    farmer = app_with_role("farmer")

    # Below minOrderQty (10) -> rejected
    too_small = customer.post(
        "/api/v1/purchase-requests",
        json={
            "productId": "prod-uuid-1",
            "quantity": 2,
            "buyerName": "Ananya Deshpande",
            "buyerSegment": "Retailer",
            "buyerPhone": "+91 98801 55219",
            "buyerLocation": "Indiranagar, Bengaluru",
        },
    )
    assert too_small.status_code == 400

    # Farmer cannot request own product
    self_buy = farmer.post(
        "/api/v1/purchase-requests",
        json={
            "productId": "prod-uuid-1",
            "quantity": 20,
            "buyerName": "Manjunath Reddy",
            "buyerSegment": "Consumer",
            "buyerPhone": "+91 98450 23104",
            "buyerLocation": "Kolar",
        },
    )
    assert self_buy.status_code == 400

    # Valid customer purchase request
    created = customer.post(
        "/api/v1/purchase-requests",
        json={
            "productId": "prod-uuid-1",
            "quantity": 50,
            "buyerName": "Ananya Deshpande",
            "buyerSegment": "Retailer",
            "buyerPhone": "+91 98801 55219",
            "buyerLocation": "Indiranagar, Bengaluru",
        },
    )
    assert created.status_code == 201
    req_data = created.json()
    req_id = req_data["id"]
    assert req_data["status"] == "Pending"
    assert req_data["totalAmount"] == 1300.0

    # Customer cannot accept their own request
    assert customer.patch(
        f"/api/v1/purchase-requests/{req_id}",
        json={"status": "Accepted"},
    ).status_code == 403

    # Owning farmer accepts -> invokes atomic accept_purchase_request RPC & deducts stock
    accepted = farmer.patch(
        f"/api/v1/purchase-requests/{req_id}",
        json={"status": "Accepted", "statusNote": "Ready at 6 AM"},
    )
    assert accepted.status_code == 200
    assert accepted.json()["status"] == "Accepted"
    assert accepted.json()["inventoryDeducted"] is True
    assert demo_store["products"][0]["available_qty"] == 450.0
    assert any(fn == "accept_purchase_request" for fn, _ in fake_client.rpc_calls)
