/**
 * Explicit data-mapping helpers between Supabase PostgreSQL snake_case rows
 * and the existing AgriConnect React frontend camelCase contracts.
 */

export function mapProfileRowToUser(profile, farmer = null) {
  if (!profile) return null;
  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    phone: profile.phone || '',
    role: profile.role,
    farmerId: farmer?.id || undefined,
    buyerSegment: profile.buyer_segment || 'Consumer',
    organization: profile.organization || farmer?.farm_name || '',
    district: profile.district || farmer?.district || '',
    taluk: profile.taluk || farmer?.taluk || '',
    pinCode: profile.pin_code || farmer?.pin_code || '',
    address: profile.address || '',
    status: profile.status || 'Active',
    joinedAt: profile.created_at ? String(profile.created_at).slice(0, 10) : '',
  };
}

export function mapFarmerRow(row, products = []) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.owner_name,
    farmName: row.farm_name,
    phone: row.phone || '',
    village: row.village || row.taluk || '',
    taluk: row.taluk || '',
    district: row.district,
    pinCode: row.pin_code,
    coordinates:
      row.latitude !== null && row.longitude !== null
        ? { lat: Number(row.latitude), lng: Number(row.longitude) }
        : { lat: 12.9716, lng: 77.5946 },
    acreage: row.acreage || '',
    farmingMethod: row.farming_method || '',
    certifications: Array.isArray(row.certifications) ? row.certifications : [],
    verified: Boolean(row.verified),
    verificationStatus: row.verification_status || 'Pending',
    rating: Number(row.rating ?? 5.0),
    fulfilledOrders: Number(row.fulfilled_orders ?? 0),
    joinedAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
    bio: row.bio || '',
    primaryCrops: Array.isArray(row.primary_crops) ? row.primary_crops : [],
    products,
  };
}

export function mapProductRow(row) {
  if (!row) return null;
  const farmer = row.farmers || row.farmer || null;
  return {
    id: row.id,
    name: row.name,
    variety: row.variety || '',
    category: row.category,
    farmerId: row.farmer_id,
    farmerName: farmer?.owner_name || row.farmer_name || 'Karnataka Farmer',
    farmName: farmer?.farm_name || row.farm_name || 'Local Farm',
    district: row.district,
    taluk: row.taluk || '',
    pinCode: row.pin_code || farmer?.pin_code || '',
    coordinates:
      row.latitude !== null && row.longitude !== null
        ? { lat: Number(row.latitude), lng: Number(row.longitude) }
        : farmer?.latitude !== null && farmer?.longitude !== null
        ? { lat: Number(farmer.latitude), lng: Number(farmer.longitude) }
        : { lat: 12.9716, lng: 77.5946 },
    price: Number(row.price),
    unit: row.unit,
    minOrderQty: Number(row.min_order_qty ?? 1),
    availableQty: Number(row.available_qty ?? 0),
    harvestDate: row.harvest_date,
    shelfLife: row.shelf_life || '',
    grade: row.grade || '',
    isOrganic: Boolean(row.is_organic),
    availability: row.availability,
    moderationStatus: row.moderation_status,
    image: row.image_url || '/images/vegetables.jpg',
    apmcCropKey: row.apmc_crop_key || row.category,
    featured: Boolean(row.featured),
    description: row.description || '',
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    farmer: farmer ? mapFarmerRow(farmer) : null,
  };
}

export function mapProductPayloadToDb(payload) {
  const qty = Number(payload.availableQty);
  return {
    farmer_id: payload.farmerId,
    name: payload.name?.trim(),
    variety: payload.variety?.trim() || null,
    category: payload.category,
    district: payload.district,
    taluk: payload.taluk?.trim() || null,
    pin_code: payload.pinCode?.trim() || null,
    price: Number(payload.price),
    unit: payload.unit || 'kg',
    min_order_qty: Number(payload.minOrderQty) || 1,
    available_qty: Number.isNaN(qty) ? 0 : qty,
    harvest_date: payload.harvestDate || new Date().toISOString().slice(0, 10),
    shelf_life: payload.shelfLife || null,
    grade: payload.grade || null,
    is_organic: Boolean(payload.isOrganic),
    availability:
      payload.availability || (qty === 0 ? 'Out of Stock' : qty < 100 ? 'Low Stock' : 'In Stock'),
    image_url: payload.image || '/images/vegetables.jpg',
    apmc_crop_key: payload.apmcCropKey || payload.category,
    description: payload.description?.trim() || null,
  };
}

export function mapPurchaseRequestRow(row) {
  if (!row) return null;
  const product = row.products || null;
  const farmer = row.farmers || null;
  return {
    id: row.id,
    requestCode: row.request_code,
    productId: row.product_id,
    productName: product?.name || row.product_name || 'Produce Lot',
    productImage: product?.image_url || '/images/vegetables.jpg',
    unit: row.unit,
    unitPrice: Number(row.unit_price),
    quantity: Number(row.quantity),
    totalAmount: Number(row.total_amount ?? Number(row.unit_price) * Number(row.quantity)),
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerSegment: row.buyer_segment,
    buyerPhone: row.buyer_phone,
    buyerLocation: row.buyer_location,
    farmerId: row.farmer_id,
    farmerName: farmer?.owner_name || 'Farmer',
    farmLocation: farmer ? `${farmer.taluk || farmer.village || ''}, ${farmer.district}` : '',
    deliveryMode: row.delivery_mode,
    notes: row.notes || '',
    statusNote: row.status_note || '',
    status: row.status,
    inventoryDeducted: Boolean(row.inventory_deducted),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMarketPriceRow(row) {
  if (!row) return null;
  const market = row.markets || {};
  return {
    id: row.id,
    marketId: row.market_id,
    commodity: row.commodity,
    variety: row.variety || 'Standard',
    category: row.category,
    marketName: market.market_name || 'Karnataka APMC',
    district: market.district || '',
    pinCode: market.pin_code || '',
    coordinates:
      market.latitude !== undefined && market.longitude !== undefined
        ? { lat: Number(market.latitude), lng: Number(market.longitude) }
        : { lat: 12.9716, lng: 77.5946 },
    minPrice: Number(row.min_price),
    maxPrice: Number(row.max_price),
    modalPrice: Number(row.modal_price),
    unit: row.unit || 'Quintal',
    arrivalsTonnes: Number(row.arrivals_tonnes ?? 0),
    trendPct: Number(row.trend_pct ?? 0),
    lastUpdated: row.last_updated_label || String(row.updated_at || '').slice(0, 16),
    source: row.source,
    isDemoData: Boolean(row.is_demo_data),
    history: Array.isArray(row.history) ? row.history : [],
  };
}
