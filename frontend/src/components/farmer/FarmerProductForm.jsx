import { useState } from 'react';
import { ImagePlus, Leaf, Upload } from 'lucide-react';
import { KARNATAKA_DISTRICTS, PRODUCT_CATEGORIES } from '../../data/karnatakaMockData';
import { useApp } from '../../context/useApp';
import { supabaseAuthAdapter } from '../../services/supabaseClient';

const PRESET_IMAGES = [
  { label: 'Tomatoes', url: '/images/tomatoes.jpg' },
  { label: 'Onions', url: '/images/onions.jpg' },
  { label: 'Ragi Millet', url: '/images/ragi.jpg' },
  { label: 'Paddy / Rice', url: '/images/rice.jpg' },
  { label: 'Coffee', url: '/images/coffee.jpg' },
  { label: 'Turmeric', url: '/images/turmeric.jpg' },
  { label: 'Mangoes', url: '/images/mango.jpg' },
  { label: 'Coconuts', url: '/images/coconut.jpg' },
  { label: 'Pepper', url: '/images/pepper.jpg' },
  { label: 'Mixed Greens', url: '/images/vegetables.jpg' },
];

export default function FarmerProductForm({
  initialData = null,
  defaultDistrict = 'Kolar',
  defaultTaluk = 'Mulbagal',
  defaultPin = '563131',
  onSubmit,
  onCancel,
  submitLabel = 'Publish Produce Lot',
}) {
  const { user, notify } = useApp();
  const [name, setName] = useState(initialData?.name || '');
  const [variety, setVariety] = useState(initialData?.variety || '');
  const [category, setCategory] = useState(initialData?.category || 'Vegetables');
  const [price, setPrice] = useState(initialData?.price || '');
  const [unit, setUnit] = useState(initialData?.unit || 'kg');
  const [availableQty, setAvailableQty] = useState(initialData?.availableQty || '');
  const [minOrderQty, setMinOrderQty] = useState(initialData?.minOrderQty || 5);
  const [harvestDate, setHarvestDate] = useState(
    initialData?.harvestDate || new Date().toISOString().slice(0, 10),
  );
  const [district, setDistrict] = useState(initialData?.district || defaultDistrict);
  const [taluk, setTaluk] = useState(initialData?.taluk || defaultTaluk);
  const [pinCode, setPinCode] = useState(initialData?.pinCode || defaultPin);
  const [grade, setGrade] = useState(initialData?.grade || 'Grade A Farm Gate');
  const [isOrganic, setIsOrganic] = useState(Boolean(initialData?.isOrganic));
  const [availability, setAvailability] = useState(initialData?.availability || 'In Stock');
  const [image, setImage] = useState(initialData?.image || '/images/tomatoes.jpg');
  const [description, setDescription] = useState(initialData?.description || '');
  const [uploading, setUploading] = useState(false);

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const { url } = await supabaseAuthAdapter.uploadProductImage(file, user?.id);
      if (url) setImage(url);
    } catch (err) {
      notify(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      name,
      variety,
      category,
      price: Number(price),
      unit,
      availableQty: Number(availableQty),
      minOrderQty: Number(minOrderQty),
      harvestDate,
      district,
      taluk,
      pinCode,
      grade,
      isOrganic,
      availability,
      image,
      apmcCropKey: category === 'Vegetables' ? name.split(' ')[0] : category,
      description,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Image Upload & Preset Selector */}
      <div className="rounded-2xl border border-[#E2DACB] bg-[#FAF8F3] p-4 space-y-3">
        <span className="block text-xs font-bold uppercase tracking-wider text-[#526258]">
          Product Photo Upload (Local Preview / Supabase Storage Ready)
        </span>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-xl border border-[#D4CAB8] bg-white">
            <img src={image} alt="Produce preview" className="h-full w-full object-cover" />
          </div>

          <div className="flex-1 space-y-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#1B4332] bg-white px-4 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#EDF7F0]">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? 'Processing Image…' : 'Upload Farm Photo (JPG/PNG)'}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="sr-only"
              />
            </label>
            <p className="text-xs text-[#526258] flex items-center gap-1">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Or pick a curated Karnataka crop photo preset:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImage(preset.url)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                    image === preset.url
                      ? 'bg-[#1B4332] border-[#1B4332] text-white'
                      : 'bg-white border-[#D4CAB8] text-[#526258] hover:text-[#1B4332]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fp-name" className="block text-sm font-semibold text-[#1E2923]">
            Product Name <span className="text-[#C93B32]">*</span>
          </label>
          <input
            id="fp-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Kolar Nati Tomatoes"
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="fp-variety" className="block text-sm font-semibold text-[#1E2923]">
            Variety / Cultivar
          </label>
          <input
            id="fp-variety"
            type="text"
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            placeholder="e.g., Arka Vikas / Desi"
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="fp-cat" className="block text-sm font-semibold text-[#1E2923]">
            Category
          </label>
          <select
            id="fp-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3 py-2.5 text-sm"
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="fp-price" className="block text-sm font-semibold text-[#1E2923]">
            Price (₹) <span className="text-[#C93B32]">*</span>
          </label>
          <input
            id="fp-price"
            type="number"
            min={1}
            step="0.5"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="26"
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="fp-unit" className="block text-sm font-semibold text-[#1E2923]">
            Unit
          </label>
          <select
            id="fp-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3 py-2.5 text-sm"
          >
            <option value="kg">per kg</option>
            <option value="quintal">per quintal (100 kg)</option>
            <option value="dozen">per dozen</option>
            <option value="crate">per crate</option>
            <option value="bunch">per bunch</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="fp-qty" className="block text-sm font-semibold text-[#1E2923]">
            Available Quantity <span className="text-[#C93B32]">*</span>
          </label>
          <input
            id="fp-qty"
            type="number"
            min={0}
            required
            value={availableQty}
            onChange={(e) => setAvailableQty(e.target.value)}
            placeholder="500"
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="fp-min" className="block text-sm font-semibold text-[#1E2923]">
            Min Order Qty
          </label>
          <input
            id="fp-min"
            type="number"
            min={1}
            required
            value={minOrderQty}
            onChange={(e) => setMinOrderQty(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="fp-date" className="block text-sm font-semibold text-[#1E2923]">
            Harvest Date <span className="text-[#C93B32]">*</span>
          </label>
          <input
            id="fp-date"
            type="date"
            required
            value={harvestDate}
            onChange={(e) => setHarvestDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="fp-district" className="block text-sm font-semibold text-[#1E2923]">
            District
          </label>
          <select
            id="fp-district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3 py-2.5 text-sm"
          >
            {KARNATAKA_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="fp-taluk" className="block text-sm font-semibold text-[#1E2923]">
            Village / Taluk
          </label>
          <input
            id="fp-taluk"
            type="text"
            required
            value={taluk}
            onChange={(e) => setTaluk(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="fp-pin" className="block text-sm font-semibold text-[#1E2923]">
            PIN Code
          </label>
          <input
            id="fp-pin"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div>
          <label htmlFor="fp-grade" className="block text-sm font-semibold text-[#1E2923]">
            Grade / Packaging
          </label>
          <input
            id="fp-grade"
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="fp-avail" className="block text-sm font-semibold text-[#1E2923]">
            Availability Status
          </label>
          <select
            id="fp-avail"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3 py-2.5 text-sm"
          >
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Pre-Harvest">Pre-Harvest</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
        <div className="pt-5">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4CAB8] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={isOrganic}
              onChange={(e) => setIsOrganic(e.target.checked)}
              className="h-4 w-4 accent-[#1B4332]"
            />
            <Leaf className="h-4 w-4 text-[#2D6A4F]" aria-hidden="true" />
            Organic / Chemical-Free
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="fp-desc" className="block text-sm font-semibold text-[#1E2923]">
          Harvest Notes &amp; Quality Description
        </label>
        <textarea
          id="fp-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe harvest time, packing format (crates/sacks), moisture, or pickup slots..."
          className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-[#EFE9DC]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#526258] hover:bg-[#FAF8F3]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2D6A4F] transition-colors"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
