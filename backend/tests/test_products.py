def test_public_product_listing_and_detail(app_with_role):
    public_client = app_with_role(None)
    res = public_client.get("/api/v1/products", params={"category": "Vegetables"})
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 1
    assert items[0]["name"] == "Kolar Nati Tomatoes"

    detail = public_client.get("/api/v1/products/prod-uuid-1")
    assert detail.status_code == 200
    assert detail.json()["farmerName"] == "Manjunath Reddy"


def test_farmer_product_crud_and_ownership_protection(app_with_role):
    farmer1 = app_with_role("farmer")
    farmer2 = app_with_role("farmer2")

    # Reject negative price via Pydantic validation
    bad_res = farmer1.post(
        "/api/v1/products",
        json={
            "name": "Invalid Crop",
            "category": "Vegetables",
            "district": "Kolar",
            "price": -10,
            "availableQty": 50,
        },
    )
    assert bad_res.status_code == 422

    # Valid creation by farmer 1
    create_res = farmer1.post(
        "/api/v1/products",
        json={
            "name": "Mulbagal Green Okra",
            "category": "Greens & Herbs",
            "district": "Kolar",
            "price": 44,
            "unit": "kg",
            "minOrderQty": 5,
            "availableQty": 300,
        },
    )
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]

    # Farmer 2 cannot edit or delete Farmer 1's product
    assert farmer2.patch(f"/api/v1/products/{created_id}", json={"price": 99}).status_code == 403
    assert farmer2.delete(f"/api/v1/products/{created_id}").status_code == 403

    # Farmer 1 can edit & delete own product
    upd_res = farmer1.patch(f"/api/v1/products/{created_id}", json={"price": 48})
    assert upd_res.status_code == 200
    assert upd_res.json()["price"] == 48.0

    del_res = farmer1.delete(f"/api/v1/products/{created_id}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True
