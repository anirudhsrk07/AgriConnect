import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/useApp';
import { productService } from '../../services/productService';
import FarmerProductForm from '../../components/farmer/FarmerProductForm';

export default function FarmerAddProductPage() {
  const { user, refreshData, notify } = useApp();
  const navigate = useNavigate();

  const handleCreate = async (payload) => {
    await productService.createProduct({
      ...payload,
      farmerId: user?.farmerId || 'farmer-1',
    });
    refreshData();
    notify(`${payload.name} published to the AgriConnect marketplace!`);
    navigate('/farmer/products');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Add New Agricultural Product
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Publish fresh harvest quantities, farm-gate rate, harvest date, and pickup PIN code.
        </p>
      </div>

      <div className="rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-8 shadow-xs">
        <FarmerProductForm
          defaultDistrict={user?.district || 'Kolar'}
          defaultTaluk="Mulbagal"
          defaultPin={user?.pinCode || '563131'}
          onSubmit={handleCreate}
          onCancel={() => navigate('/farmer/products')}
        />
      </div>
    </div>
  );
}
