import { useEffect, useState } from 'react';
import { useApp } from '../../context/useApp';
import { orderService } from '../../services/orderService';
import { formatDateTimeShort, formatINR } from '../../utils/formatters';
import { StatusBadge } from '../../components/common/StatePrimitives';
import SortableTable from '../../components/common/SortableTable';

export default function AdminOrdersPage() {
  const { dataVersion } = useApp();
  const [statusFilter, setStatusFilter] = useState('All');
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    orderService.getPurchaseRequests({ status: statusFilter }).then(setOrders);
  }, [statusFilter, dataVersion]);

  const columns = [
    {
      key: 'id',
      label: 'Request ID',
      sortable: true,
      render: (r) => <span className="font-bold text-[#1B4332]">{r.id}</span>,
    },
    {
      key: 'productName',
      label: 'Produce Lot',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1E2923]">{r.productName}</p>
          <p className="text-xs text-[#526258]">{r.deliveryMode}</p>
        </div>
      ),
    },
    {
      key: 'buyerName',
      label: 'Buyer',
      sortable: true,
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-[#1E2923]">{r.buyerName}</p>
          <p className="text-[11px] text-[#526258]">{r.buyerSegment}</p>
        </div>
      ),
    },
    {
      key: 'farmerName',
      label: 'Farmer',
      sortable: true,
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-[#1E2923]">{r.farmerName}</p>
          <p className="text-[11px] text-[#526258]">{r.farmLocation}</p>
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Order Value',
      type: 'number',
      sortable: true,
      align: 'right',
      render: (r) => (
        <div className="text-right tabular-nums">
          <p className="font-bold text-[#1B4332]">{formatINR(r.totalAmount)}</p>
          <p className="text-[11px] text-[#526258]">
            {r.quantity} {r.unit}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'updatedAt',
      label: 'Updated',
      sortable: true,
      render: (r) => <span className="text-xs text-[#526258]">{formatDateTimeShort(r.updatedAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
            Order Monitoring
          </h1>
          <p className="mt-1 text-sm text-[#526258]">
            Track all direct buyer-to-farmer purchase requests and fulfillment health.
          </p>
        </div>

        <select
          aria-label="Filter monitored orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-medium"
        >
          <option value="All">All Order Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="Dispatched">Dispatched</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <SortableTable
        caption="Platform-wide Purchase Request Monitoring Table"
        columns={columns}
        rows={orders}
        initialSortKey="updatedAt"
        initialDirection="descending"
      />
    </div>
  );
}
