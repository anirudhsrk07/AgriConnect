import MessageCenter from '../../components/common/MessageCenter';

export default function CustomerMessagesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          Messages with Farmers
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Coordinate harvest readiness, packaging format, and delivery pickup schedules directly.
        </p>
      </div>
      <MessageCenter role="customer" />
    </div>
  );
}
