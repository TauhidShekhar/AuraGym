import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Plus, Users } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import FilterBar from '../../components/admin/FilterBar';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Checkbox from '../../components/forms/Checkbox';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatDateIST } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/cloudinaryUpload';

const PAGE_SIZE = 10;

export default function AdminMembersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [membershipStatus, setMembershipStatus] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [activeChip, setActiveChip] = useState('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    isEmailVerified: true,
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const effectiveMembership = membershipStatus || (activeChip !== 'all' ? activeChip : '');
  const isActiveParam = accountStatus === 'active' ? 'true' : accountStatus === 'inactive' ? 'false' : undefined;

  const usersQuery = useAsyncData(
    () =>
      adminService.getUsers({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
        isActive: isActiveParam,
        membershipStatus: effectiveMembership || undefined,
        sort: sortBy,
      }),
    null,
    [page, debouncedSearch, isActiveParam, effectiveMembership, sortBy]
  );

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportUsersCsv({
        search: debouncedSearch || undefined,
        isActive: isActiveParam,
      });
      triggerBlobDownload(blob, 'aura-gym-members.csv');
      showToast({ title: 'Members CSV Exported', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.message || 'Unable to export CSV.', variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleCreateMember = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await adminService.createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        password: createForm.password,
        isEmailVerified: Boolean(createForm.isEmailVerified),
      });
      showToast({ title: 'Member Created', message: `${createForm.name} registered cleanly.`, variant: 'success' });
      setAddOpen(false);
      setCreateForm({ name: '', email: '', phone: '', password: '', isEmailVerified: true });
      await usersQuery.reload();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Unable to create member account.');
    } finally {
      setCreating(false);
    }
  };

  const paginatedRows = Array.isArray(usersQuery.data?.users)
    ? usersQuery.data.users
    : Array.isArray(usersQuery.data)
      ? usersQuery.data
      : [];
  const totalItems = typeof usersQuery.data?.total === 'number' ? usersQuery.data.total : paginatedRows.length;
  const totalPages = Math.max(1, usersQuery.data?.totalPages || Math.ceil(totalItems / PAGE_SIZE));

  const handleReset = () => {
    setSearch('');
    setAccountStatus('');
    setMembershipStatus('');
    setSortBy('newest');
    setActiveChip('all');
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      label: 'Member',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={row.profileImage} name={row.name} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-text-primary truncate">{row.name}</p>
            <p className="text-caption text-text-muted truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => <span className="tabular-nums">{row.phone || '—'}</span>,
    },
    {
      key: 'createdAt',
      label: 'Registered',
      render: (row) => <span className="tabular-nums">{formatDateIST(row.createdAt)}</span>,
    },
    {
      key: 'isActive',
      label: 'Account Status',
      render: (row) => (
        <Badge variant={row.isActive !== false ? 'success' : 'error'}>
          {row.isActive !== false ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'membershipStatus',
      label: 'Membership',
      render: (row) =>
        row.membershipStatus ? (
          <MembershipStatusBadge status={row.membershipStatus} />
        ) : (
          <Badge variant="neutral">None</Badge>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Link to={`/admin/members/${row._id || row.id}`}>
          <Button variant="secondary" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
            Details
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Members Management" description="Manage Aura Gym members" path="/admin/members" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Member Directory"
          title="Members Management"
          subtitle="Search, filter, sort, create new member accounts, export CSV, and inspect full member dossiers."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members' }]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={exporting}
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleExportCsv}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  setCreateError('');
                  setAddOpen(true);
                }}
              >
                Add Member
              </Button>
            </div>
          }
        />

        {!usersQuery.loading && !usersQuery.apiAvailable && !usersQuery.error && (
          <Alert
            variant="info"
            title="Members Directory Unavailable"
            message="Member records require an active MongoDB connection."
          />
        )}

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by name, email, or phone..."
          selects={[
            {
              name: 'accountStatus',
              label: 'Account Status',
              value: accountStatus,
              onChange: (val) => {
                setAccountStatus(val);
                setPage(1);
              },
              placeholder: 'All Accounts',
              options: [
                { value: 'active', label: 'Active Accounts' },
                { value: 'inactive', label: 'Inactive Accounts' },
              ],
            },
            {
              name: 'membershipStatus',
              label: 'Membership Status',
              value: membershipStatus,
              onChange: (val) => {
                setMembershipStatus(val);
                setPage(1);
              },
              placeholder: 'All Memberships',
              options: [
                { value: 'Active', label: 'Active' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Expired', label: 'Expired' },
                { value: 'Cancelled', label: 'Cancelled' },
              ],
            },
            {
              name: 'sortBy',
              label: 'Sort By',
              value: sortBy,
              onChange: setSortBy,
              options: [
                { value: 'newest', label: 'Newest First' },
                { value: 'oldest', label: 'Oldest First' },
                { value: 'name_asc', label: 'Name (A–Z)' },
                { value: 'name_desc', label: 'Name (Z–A)' },
              ],
            },
          ]}
          chips={[
            { label: 'All Members', value: 'all' },
            { label: 'Active', value: 'Active' },
            { label: 'Pending', value: 'Pending' },
            { label: 'Expired', value: 'Expired' },
          ]}
          activeChip={activeChip}
          onChipChange={(chip) => {
            setActiveChip(chip);
            setPage(1);
          }}
          onReset={handleReset}
        />

        {usersQuery.error ? (
          <ErrorState title="Unable to Load Members" message={usersQuery.error} onRetry={usersQuery.reload} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginatedRows}
              keyField="_id"
              loading={usersQuery.loading}
              emptyTitle="No Members Found"
              emptyDescription={
                usersQuery.apiAvailable
                  ? 'No member records match the active search or filter criteria.'
                  : 'Member directory data is unavailable until Admin APIs (GET /api/admin/users) are implemented.'
              }
              emptyActionLabel={search || accountStatus || membershipStatus || activeChip !== 'all' ? 'Reset Filters' : ''}
              onEmptyAction={handleReset}
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={row.profileImage} name={row.name} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-text-primary truncate">{row.name}</p>
                        <p className="text-caption text-text-muted truncate">{row.email}</p>
                      </div>
                    </div>
                    <Badge variant={row.isActive !== false ? 'success' : 'error'}>
                      {row.isActive !== false ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-divider text-caption">
                    <span className="text-text-secondary tabular-nums">{row.phone || '—'}</span>
                    <Link to={`/admin/members/${row._id || row.id}`} className="text-accent font-semibold">
                      View Details →
                    </Link>
                  </div>
                </Card>
              )}
            />

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        isOpen={addOpen}
        onClose={() => !creating && setAddOpen(false)}
        title="Register New Member"
        subtitle="Create a member account directly from the desk without self-registration."
      >
        <form onSubmit={handleCreateMember} className="space-y-4">
          {createError && <Alert variant="error" message={createError} onDismiss={() => setCreateError('')} />}
          <FormField label="Full Name" id="new-mem-name" required>
            <Input
              id="new-mem-name"
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Email Address" id="new-mem-email" required>
            <Input
              id="new-mem-email"
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Phone Number" id="new-mem-phone" required>
            <Input
              id="new-mem-phone"
              placeholder="+91 9876543210"
              value={createForm.phone}
              onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Initial Password" id="new-mem-pass" required>
            <Input
              id="new-mem-pass"
              type="password"
              minLength={8}
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
          </FormField>
          <Checkbox
            id="new-mem-verified"
            label="Mark email as pre-verified"
            checked={createForm.isEmailVerified}
            onChange={(e) => setCreateForm((p) => ({ ...p, isEmailVerified: e.target.checked }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              Create Member
            </Button>
          </div>
        </form>
      </Modal>
    </AdminDashboardLayout>
  );
}
