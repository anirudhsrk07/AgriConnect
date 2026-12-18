import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { adminService } from '../../services/adminService';
import { ErrorState, StatusBadge } from '../../components/common/StatePrimitives';
import SortableTable from '../../components/common/SortableTable';

export default function AdminUsersPage() {
  const { dataVersion, refreshData, notify } = useApp();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [loadState, setLoadState] = useState({ key: null, users: [], error: '' });

  useEffect(() => {
    let active = true;
    adminService
      .fetchUsers()
      .then((list) => {
        if (active) setLoadState({ key: dataVersion, users: list || [], error: '' });
      })
      .catch((err) => {
        if (active) {
          setLoadState({
            key: dataVersion,
            users: [],
            error: err.message || 'Unable to load platform users.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const loading = loadState.key !== dataVersion;
  const allUsers = loadState.users;
  const error = loadState.error;

  const users = useMemo(() => {
    return allUsers.filter((u) => {
      const matchesRole = roleFilter === 'All' || u.role === roleFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.district.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [allUsers, query, roleFilter]);

  const handleToggle = async (user) => {
    const nextStatus = user.status === 'Active' ? 'Suspended' : 'Active';
    try {
      const updated = await adminService.updateUserStatus(user.id, nextStatus);
      refreshData();
      notify(`Account for ${updated.name} marked ${updated.status}.`, 'info');
    } catch (err) {
      notify(err.message || 'Unable to update user status.', 'error');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User & Organization',
      sortable: true,
      render: (u) => (
        <div>
          <p className="font-bold text-[#1E2923]">{u.name}</p>
          <p className="text-xs text-[#526258]">{u.organization}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (u) => (
        <span className="capitalize font-semibold text-xs text-[#2D6A4F]">
          {u.role} · {u.buyerSegment}
        </span>
      ),
    },
    {
      key: 'district',
      label: 'District & PIN',
      sortable: true,
      render: (u) => (
        <span className="text-xs text-[#526258]">
          {u.district} ({u.pinCode})
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (u) => (
        <button
          type="button"
          onClick={() => handleToggle(u)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
            u.status === 'Active'
              ? 'border-[#F2C8C4] bg-[#FEF7F6] text-[#991B1B] hover:bg-[#FEE2E2]'
              : 'border-[#B7E4C7] bg-[#EDF7F0] text-[#1B4332] hover:bg-[#D8F3DC]'
          }`}
        >
          {u.status === 'Active' ? 'Suspend' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
          User Management
        </h1>
        <p className="mt-1 text-sm text-[#526258]">
          Review buyer, farmer, and moderator accounts across Karnataka districts.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <search className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#526258]" aria-hidden="true" />
          <label htmlFor="admin-user-q" className="visually-hidden">
            Search users by name, email, or district
          </label>
          <input
            id="admin-user-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or district..."
            className="w-full rounded-xl border border-[#D4CAB8] bg-white py-2.5 pl-10 pr-4 text-sm"
          />
        </search>

        <select
          aria-label="Filter by user role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-[#D4CAB8] bg-white px-4 py-2.5 text-sm font-medium"
        >
          <option value="All">All Roles</option>
          <option value="customer">Customers</option>
          <option value="farmer">Farmers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <div className="h-56 rounded-2xl agri-skeleton-pulse" aria-busy="true" />
      ) : error ? (
        <ErrorState title="Unable to Load Users" message={error} />
      ) : (
        <SortableTable
          caption="AgriConnect Registered User Directory"
          columns={columns}
          rows={users}
          initialSortKey="name"
        />
      )}
    </div>
  );
}
