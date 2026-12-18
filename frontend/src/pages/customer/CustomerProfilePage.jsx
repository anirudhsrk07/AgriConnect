import { useState } from 'react';
import { useApp } from '../../context/useApp';
import { KARNATAKA_DISTRICTS } from '../../data/karnatakaMockData';

export default function CustomerProfilePage() {
  const { user, updateUserProfile, notify } = useApp();

  const [name, setName] = useState(user?.name || 'Ananya Deshpande');
  const [phone, setPhone] = useState(user?.phone || '+91 98801 55219');
  const [buyerSegment, setBuyerSegment] = useState(user?.buyerSegment || 'Retailer');
  const [organization, setOrganization] = useState(user?.organization || 'Namma Fresh Greens');
  const [district, setDistrict] = useState(user?.district || 'Bengaluru Urban');
  const [pinCode, setPinCode] = useState(user?.pinCode || '560038');
  const [address, setAddress] = useState(
    user?.address || '100 Feet Road, Indiranagar, Bengaluru - 560038',
  );

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) {
      notify('Sign in as Customer Demo first to persist profile updates.', 'info');
      return;
    }
    await updateUserProfile({
      name,
      phone,
      buyerSegment,
      organization,
      district,
      pinCode,
      address,
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Customer Profile Settings
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Keep your delivery PIN code and buyer classification up to date for faster farm matching.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cp-name" className="block text-sm font-semibold text-[#1E2923]">
              Full Name
            </label>
            <input
              id="cp-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cp-phone" className="block text-sm font-semibold text-[#1E2923]">
              Contact Phone
            </label>
            <input
              id="cp-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cp-seg" className="block text-sm font-semibold text-[#1E2923]">
              Buyer Category
            </label>
            <select
              id="cp-seg"
              value={buyerSegment}
              onChange={(e) => setBuyerSegment(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3 py-2.5 text-sm"
            >
              <option value="Consumer">Consumer / Household</option>
              <option value="Retailer">Retailer / Grocery</option>
              <option value="Wholesaler">Wholesaler / Bulk Trader</option>
            </select>
          </div>
          <div>
            <label htmlFor="cp-org" className="block text-sm font-semibold text-[#1E2923]">
              Store / Organization Name
            </label>
            <input
              id="cp-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cp-dist" className="block text-sm font-semibold text-[#1E2923]">
              District
            </label>
            <select
              id="cp-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3 py-2.5 text-sm"
            >
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-pin" className="block text-sm font-semibold text-[#1E2923]">
              PIN Code
            </label>
            <input
              id="cp-pin"
              type="text"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cp-addr" className="block text-sm font-semibold text-[#1E2923]">
            Delivery Address
          </label>
          <textarea
            id="cp-addr"
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2D6A4F]"
          >
            Save Profile Settings
          </button>
        </div>
      </form>
    </div>
  );
}
