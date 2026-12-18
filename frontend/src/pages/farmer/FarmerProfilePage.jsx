import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { isLiveMode } from '../../config/env';
import { useApp } from '../../context/useApp';
import { KARNATAKA_DISTRICTS } from '../../data/karnatakaMockData';
import { adminService } from '../../services/adminService';
import { StatusBadge } from '../../components/common/StatePrimitives';

export default function FarmerProfilePage() {
  const { user, updateUserProfile, notify } = useApp();
  const farmerId = user?.farmerId || 'farmer-1';

  const [name, setName] = useState(user?.name || (isLiveMode ? '' : 'Manjunath Reddy'));
  const [farmName, setFarmName] = useState(
    user?.organization || (isLiveMode ? '' : 'Mulbagal SunFarms'),
  );
  const [phone, setPhone] = useState(user?.phone || (isLiveMode ? '' : '+91 98450 23104'));
  const [district, setDistrict] = useState(user?.district || 'Kolar');
  const [taluk, setTaluk] = useState(user?.taluk || (isLiveMode ? '' : 'Mulbagal'));
  const [pinCode, setPinCode] = useState(user?.pinCode || (isLiveMode ? '' : '563131'));
  const [acreage, setAcreage] = useState(isLiveMode ? '' : '14 Acres');
  const [farmingMethod, setFarmingMethod] = useState(
    isLiveMode ? '' : 'IPM & Low-Residue Drip Irrigation',
  );
  const [bio, setBio] = useState('');
  const [verifiedStatus, setVerifiedStatus] = useState(isLiveMode ? 'Pending' : 'Verified');

  useEffect(() => {
    let active = true;
    adminService
      .fetchMyFarmerProfile(farmerId)
      .then((farmer) => {
        if (!active || !farmer) return;
        setName(farmer.name || user?.name || '');
        setFarmName(farmer.farmName || user?.organization || '');
        setPhone(farmer.phone || user?.phone || '');
        setDistrict(farmer.district || user?.district || 'Kolar');
        setTaluk(farmer.taluk || user?.taluk || '');
        setPinCode(farmer.pinCode || user?.pinCode || '');
        setAcreage(farmer.acreage || '');
        setFarmingMethod(farmer.farmingMethod || '');
        setBio(farmer.bio || '');
        setVerifiedStatus(farmer.verificationStatus || 'Pending');
      })
      .catch(() => {
        // Fallback to active session profile values if farmer fetch fails
      });
    return () => {
      active = false;
    };
  }, [farmerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) {
      notify('Sign in as Farmer Demo first to persist profile edits to your active session.', 'info');
      return;
    }
    try {
      if (isLiveMode) {
        await adminService.updateMyFarmerProfile({
          name,
          farmName,
          phone,
          district,
          taluk,
          pinCode,
          acreage,
          farmingMethod,
          bio,
        });
      }
      await updateUserProfile({
        name,
        organization: farmName,
        farmName,
        phone,
        district,
        taluk,
        pinCode,
        acreage,
        farmingMethod,
        bio,
      });
    } catch (err) {
      notify(err.message || 'Failed to update farm profile.', 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            Farmer &amp; Farm Profile
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Manage how buyers see your farm details, PIN location, and cultivation practices.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#2D6A4F]" aria-hidden="true" />
          <StatusBadge status={verifiedStatus} />
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-semibold text-[#1E2923]">
              Farmer Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-farm" className="block text-sm font-semibold text-[#1E2923]">
              Farm / FPO Name
            </label>
            <input
              id="prof-farm"
              type="text"
              required
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-semibold text-[#1E2923]">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-district" className="block text-sm font-semibold text-[#1E2923]">
              District
            </label>
            <select
              id="prof-district"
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
            <label htmlFor="prof-pin" className="block text-sm font-semibold text-[#1E2923]">
              PIN Code
            </label>
            <input
              id="prof-pin"
              type="text"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-taluk" className="block text-sm font-semibold text-[#1E2923]">
              Village / Taluk
            </label>
            <input
              id="prof-taluk"
              type="text"
              value={taluk}
              onChange={(e) => setTaluk(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-acre" className="block text-sm font-semibold text-[#1E2923]">
              Cultivated Acreage
            </label>
            <input
              id="prof-acre"
              type="text"
              value={acreage}
              onChange={(e) => setAcreage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-method" className="block text-sm font-semibold text-[#1E2923]">
              Farming Practice
            </label>
            <input
              id="prof-method"
              type="text"
              value={farmingMethod}
              onChange={(e) => setFarmingMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-sm font-semibold text-[#1E2923]">
            Farm Story &amp; Quality Assurance Bio
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2D6A4F]"
          >
            Save Farm Profile
          </button>
        </div>
      </form>
    </div>
  );
}
