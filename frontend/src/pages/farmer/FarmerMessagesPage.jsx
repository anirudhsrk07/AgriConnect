import MessageCenter from '../../components/common/MessageCenter';

export default function FarmerMessagesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Buyer Messages &amp; Inquiries
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Respond directly to households, retailers, and wholesale buyers regarding harvest batches.
        </p>
      </div>
      <MessageCenter role="farmer" />
    </div>
  );
}
