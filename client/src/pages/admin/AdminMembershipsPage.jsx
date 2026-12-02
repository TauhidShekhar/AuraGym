import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Download,
  Plus,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import FilterBar from '../../components/admin/FilterBar';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import Modal from '../../components/common/Modal';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/cloudinaryUpload';

const PAGE_SIZE = 10;

export default function AdminMembershipsPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  // Grant manual membership modal state
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantForm, setGrantForm] = useState({
    userId: '',
    planId: '',
    amountPaid: '',
    paymentMethod: 'cash',
    manualReference: '',
    adminNotes: '',
  });

  // Lifecycle management modal state
  const [manageTarget, setManageTarget] = useState(null);
  const [extendDays, setExtendDays] = useState('30');
  const [extendReason, setExtendReason] = useState('');
  const [changePlanId, setChangePlanId] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [mutating, setMutating] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useAsyncData(
    () =>
      adminService.getMemberships({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        plan: planFilter || undefined,
      }),
    null,
    [page, debouncedSearch, statusFilter, planFilter]
  );

  const plansQuery = useAsyncData(adminService.getPlans, []);
  const membersQuery = useAsyncData(() => adminService.getUsers({ page: 1, limit: 100 }), null);

  const plans = Array.isArray(plansQuery.data) ? plansQuery.data : [];
  const membersList = Array.isArray(membersQuery.data?.users) ? membersQuery.data.users : [];

  const paginated = Array.isArray(query.data?.memberships)
    ? query.data.memberships
    : Array.isArray(query.data)
      ? query.data
      : [];
  const totalItems = typeof query.data?.total === 'number' ? query.data.total : paginated.length;
  const totalPages = Math.max(1, query.data?.totalPages || Math.ceil(totalItems / PAGE_SIZE));

  const handleReset = () => {
    setSearch('');
    setStatusFilter('');
    setPlanFilter('');
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportMembershipsCsv({
        status: statusFilter || undefined,
        plan: planFilter || undefined,
      });
      triggerBlobDownload(blob, 'aura-gym-memberships.csv');
      showToast({ title: 'Memberships CSV Exported', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.message || 'Unable to export.', variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleGrantManual = async (e) => {
    e.preventDefault();
    setMutating(true);
    setModalError('');
    try {
      await adminService.createManualMembership({
        userId: grantForm.userId,
        planId: grantForm.planId,
        amountPaid: grantForm.amountPaid ? Number(grantForm.amountPaid) : undefined,
        paymentMethod: grantForm.paymentMethod,
        manualReference: grantForm.manualReference.trim(),
        adminNotes: grantForm.adminNotes.trim(),
      });
      showToast({ title: 'Manual Membership Granted', variant: 'success' });
      setGrantOpen(false);
      setGrantForm({
        userId: '',
        planId: '',
        amountPaid: '',
        paymentMethod: 'cash',
        manualReference: '',
        adminNotes: '',
      });
      await query.reload();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Unable to grant manual membership.');
    } finally {
      setMutating(false);
    }
  };

  const openManageModal = (row) => {
    setManageTarget(row);
    setExtendDays('30');
    setExtendReason('');
    setChangePlanId(row.planId?._id || row.planId || '');
    setActionReason('');
    setModalError('');
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    if (!manageTarget) return;
    setMutating(true);
    setModalError('');
    try {
      await adminService.extendMembership(manageTarget._id, {
        extendDays: Number(extendDays),
        reason: extendReason.trim(),
      });
      showToast({ title: 'Membership Extended', message: `Added ${extendDays} day(s).`, variant: 'success' });
      setManageTarget(null);
      await query.reload();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Unable to extend membership.');
    } finally {
      setMutating(false);
    }
  };

  const handleChangePlan = async (e) => {
    e.preventDefault();
    if (!manageTarget || !changePlanId) return;
    setMutating(true);
    setModalError('');
    try {
      await adminService.changeMembershipPlan(manageTarget._id, {
        planId: changePlanId,
        adminNotes: actionReason.trim(),
      });
      showToast({ title: 'Membership Plan Switched', variant: 'success' });
      setManageTarget(null);
      await query.reload();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Unable to change membership plan.');
    } finally {
      setMutating(false);
    }
  };

  const handleLifecycleAction = async (action) => {
    if (!manageTarget) return;
    setMutating(true);
    setModalError('');
    try {
      await adminService.updateMembershipLifecycle(manageTarget._id, action, actionReason.trim());
      showToast({ title: `Membership ${action}ed cleanly`, variant: 'success' });
      setManageTarget(null);
      await query.reload();
    } catch (err) {
      setModalError(err.response?.data?.message || `Unable to ${action} membership.`);
    } finally {
      setMutating(false);
    }
  };

  const columns = [
    {
      key: 'membershipId',
      label: 'Membership ID',
      render: (row) => <span className="font-semibold tabular-nums">{row.membershipId || '—'}</span>,
    },
    {
      key: 'member',
      label: 'Member',
      render: (row) => (
        <div>
          <p className="font-medium text-text-primary">{row.userId?.name || '—'}</p>
          <p className="text-caption text-text-muted">{row.userId?.email || ''}</p>
        </div>
      ),
    },
    {
      key: 'plan',
      label: 'Plan',
      render: (row) => <span>{row.planSnapshot?.name || '—'}</span>,
    },
    {
      key: 'dates',
      label: 'Start → Expiry',
      render: (row) => (
        <span className="tabular-nums text-caption">
          {formatDateIST(row.startDate)} → {formatDateIST(row.endDate)}
        </span>
      ),
    },
    {
      key: 'amountPaid',
      label: 'Amount',
      render: (row) => <span className="font-semibold tabular-nums">{formatCurrencyINR(row.amountPaid)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <MembershipStatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Manage',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Settings2 className="h-3.5 w-3.5" />}
          onClick={() => openManageModal(row)}
        >
          Manage
        </Button>
      ),
    },
  ];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Memberships Management" description="Manage Aura Gym memberships" path="/admin/memberships" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Lifecycle Tracking"
          title="Memberships Management"
          subtitle="Monitor, grant manually, extend durations, switch plans, suspend, resume, or cancel member subscriptions."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Memberships' }]}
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
                  setModalError('');
                  setGrantOpen(true);
                }}
              >
                Grant Membership
              </Button>
            </div>
          }
        />

        {!query.loading && !query.apiAvailable && !query.error && (
          <Alert
            variant="info"
            title="Memberships Data Unavailable"
            message="Membership lifecycle records require an active MongoDB connection."
          />
        )}

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by Membership ID, member name, or email..."
          selects={[
            {
              name: 'status',
              value: statusFilter,
              onChange: (val) => {
                setStatusFilter(val);
                setPage(1);
              },
              placeholder: 'All Statuses',
              options: [
                { value: 'Active', label: 'Active' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Suspended', label: 'Suspended' },
                { value: 'Expired', label: 'Expired' },
                { value: 'Cancelled', label: 'Cancelled' },
              ],
            },
            {
              name: 'plan',
              value: planFilter,
              onChange: (val) => {
                setPlanFilter(val);
                setPage(1);
              },
              placeholder: 'All Plans',
              options: plans.map((p) => ({ value: p.slug, label: p.name })),
            },
          ]}
          onReset={handleReset}
        />

        {query.error ? (
          <ErrorState title="Unable to Load Memberships" message={query.error} onRetry={query.reload} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginated}
              keyField="membershipId"
              loading={query.loading}
              emptyTitle="No Memberships Available"
              emptyDescription="No membership records match your filters."
              emptyActionLabel={search || statusFilter || planFilter ? 'Reset Filters' : ''}
              onEmptyAction={handleReset}
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text-primary">{row.userId?.name || 'Member'}</p>
                      <p className="text-caption text-text-muted tabular-nums">{row.membershipId}</p>
                    </div>
                    <MembershipStatusBadge status={row.status} />
                  </div>
                  <div className="flex justify-between text-caption pt-2 border-t border-border-divider">
                    <span className="text-text-secondary">{row.planSnapshot?.name || 'Plan'}</span>
                    <span className="font-semibold text-text-primary tabular-nums">
                      {formatCurrencyINR(row.amountPaid)}
                    </span>
                  </div>
                  <Button size="sm" variant="secondary" fullWidth onClick={() => openManageModal(row)}>
                    Manage Lifecycle
                  </Button>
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

      {/* Grant Manual Membership Modal */}
      <Modal
        isOpen={grantOpen}
        onClose={() => !mutating && setGrantOpen(false)}
        title="Grant Manual / Offline Membership"
        subtitle="Activates an official membership and logs an administrative payment record."
      >
        <form onSubmit={handleGrantManual} className="space-y-4">
          {modalError && <Alert variant="error" message={modalError} onDismiss={() => setModalError('')} />}
          <FormField label="Select Member" id="grant-user" required>
            <Select
              id="grant-user"
              value={grantForm.userId}
              placeholder="Choose a registered member..."
              options={membersList.map((u) => ({ value: u._id, label: `${u.name} (${u.email})` }))}
              onChange={(e) => setGrantForm((p) => ({ ...p, userId: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Select Membership Plan" id="grant-plan" required>
            <Select
              id="grant-plan"
              value={grantForm.planId}
              placeholder="Choose a plan..."
              options={plans.map((p) => ({ value: p._id, label: `${p.name} — ${formatCurrencyINR(p.price)} (${p.durationMonths} mo)` }))}
              onChange={(e) => setGrantForm((p) => ({ ...p, planId: e.target.value }))}
              required
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Payment Method" id="grant-method">
              <Select
                id="grant-method"
                value={grantForm.paymentMethod}
                options={[
                  { value: 'cash', label: 'Cash' },
                  { value: 'upi', label: 'UPI (Walk-in)' },
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                  { value: 'complimentary', label: 'Complimentary (₹0)' },
                  { value: 'other', label: 'Other' },
                ]}
                onChange={(e) => setGrantForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              />
            </FormField>
            <FormField label="Amount Paid Override (INR)" id="grant-amt">
              <Input
                id="grant-amt"
                type="number"
                min="0"
                placeholder="Defaults to plan price"
                value={grantForm.amountPaid}
                onChange={(e) => setGrantForm((p) => ({ ...p, amountPaid: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Receipt / Reference ID (Optional)" id="grant-ref">
            <Input
              id="grant-ref"
              value={grantForm.manualReference}
              onChange={(e) => setGrantForm((p) => ({ ...p, manualReference: e.target.value }))}
              placeholder="UPI ref or cash receipt #"
            />
          </FormField>
          <FormField label="Admin Notes (Optional)" id="grant-notes">
            <Input
              id="grant-notes"
              value={grantForm.adminNotes}
              onChange={(e) => setGrantForm((p) => ({ ...p, adminNotes: e.target.value }))}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setGrantOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={mutating}>
              Activate Membership
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Membership Lifecycle Modal */}
      <Modal
        isOpen={Boolean(manageTarget)}
        onClose={() => !mutating && setManageTarget(null)}
        title={`Manage ${manageTarget?.membershipId || 'Membership'}`}
        subtitle={
          manageTarget
            ? `${manageTarget.userId?.name || 'Member'} • ${manageTarget.planSnapshot?.name || ''} • Status: ${manageTarget.status}`
            : ''
        }
        size="lg"
      >
        {manageTarget && (
          <div className="space-y-5">
            {modalError && <Alert variant="error" message={modalError} onDismiss={() => setModalError('')} />}

            {/* Extend Duration */}
            <form onSubmit={handleExtend} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
              <div className="flex items-center gap-2 text-label-md text-text-primary">
                <CalendarPlus className="h-4 w-4 text-accent" />
                <span>Extend Expiry Date (Current End: {formatDateIST(manageTarget.endDate)})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <FormField label="Days to Add" id="ext-days">
                  <Input
                    id="ext-days"
                    type="number"
                    min="1"
                    max="365"
                    value={extendDays}
                    onChange={(e) => setExtendDays(e.target.value)}
                  />
                </FormField>
                <FormField label="Reason" id="ext-reason">
                  <Input
                    id="ext-reason"
                    placeholder="Freeze credit / bonus"
                    value={extendReason}
                    onChange={(e) => setExtendReason(e.target.value)}
                  />
                </FormField>
                <Button type="submit" variant="secondary" loading={mutating}>
                  Extend Term
                </Button>
              </div>
            </form>

            {/* Change Plan */}
            <form onSubmit={handleChangePlan} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
              <div className="flex items-center gap-2 text-label-md text-text-primary">
                <RefreshCw className="h-4 w-4 text-accent" />
                <span>Switch Plan Tier</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <FormField label="Target Plan" id="chg-plan">
                    <Select
                      id="chg-plan"
                      value={changePlanId}
                      options={plans.map((p) => ({ value: p._id, label: `${p.name} (${formatCurrencyINR(p.price)})` }))}
                      onChange={(e) => setChangePlanId(e.target.value)}
                    />
                  </FormField>
                </div>
                <Button type="submit" variant="secondary" loading={mutating}>
                  Apply Plan Switch
                </Button>
              </div>
            </form>

            {/* Status Transitions */}
            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
              <p className="text-label-md text-text-primary">Lifecycle Status Actions</p>
              <FormField label="Action Reason / Note" id="act-reason">
                <Input
                  id="act-reason"
                  placeholder="Optional audit note..."
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                />
              </FormField>
              <div className="flex flex-wrap gap-2 pt-1">
                {manageTarget.status === 'Active' && (
                  <Button size="sm" variant="secondary" loading={mutating} onClick={() => handleLifecycleAction('suspend')}>
                    Suspend / Pause
                  </Button>
                )}
                {manageTarget.status === 'Suspended' && (
                  <Button size="sm" variant="primary" loading={mutating} onClick={() => handleLifecycleAction('resume')}>
                    Resume Active
                  </Button>
                )}
                {manageTarget.status !== 'Expired' && (
                  <Button size="sm" variant="secondary" loading={mutating} onClick={() => handleLifecycleAction('expire')}>
                    Mark Expired
                  </Button>
                )}
                {manageTarget.status !== 'Cancelled' && (
                  <Button size="sm" variant="destructive" loading={mutating} onClick={() => handleLifecycleAction('cancel')}>
                    Cancel Membership
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AdminDashboardLayout>
  );
}
