import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Download,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import FilterBar from '../../components/admin/FilterBar';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Checkbox from '../../components/forms/Checkbox';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST, formatDateTimeIST } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const PAGE_SIZE = 10;

export default function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeChip, setActiveChip] = useState('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const [detailId, setDetailId] = useState('');
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Manual payment modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    userId: '',
    planId: '',
    amount: '',
    paymentMethod: 'cash',
    manualReference: '',
    notes: '',
    activateMembership: true,
  });

  // Refund & sync actions inside Dossier Modal
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [mutating, setMutating] = useState(false);

  const plansQuery = useAsyncData(adminService.getPlans, []);
  const membersQuery = useAsyncData(() => adminService.getUsers({ page: 1, limit: 100 }), null);
  const plans = Array.isArray(plansQuery.data) ? plansQuery.data : [];
  const membersList = Array.isArray(membersQuery.data?.users) ? membersQuery.data.users : [];

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const effectiveStatus = statusFilter || (activeChip !== 'all' ? activeChip : '');

  const queryParams = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    status: effectiveStatus || undefined,
    method: methodFilter || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  };

  const paymentsQuery = useAsyncData(
    () => adminService.getPayments(queryParams),
    null,
    [page, debouncedSearch, effectiveStatus, methodFilter, startDate, endDate]
  );

  const paginated = Array.isArray(paymentsQuery.data?.payments)
    ? paymentsQuery.data.payments
    : Array.isArray(paymentsQuery.data)
      ? paymentsQuery.data
      : [];
  const stats = paymentsQuery.data?.stats || null;
  const totalItems = typeof paymentsQuery.data?.total === 'number' ? paymentsQuery.data.total : paginated.length;
  const totalPages = Math.max(1, paymentsQuery.data?.totalPages || Math.ceil(totalItems / PAGE_SIZE));

  const openPaymentDetail = async (paymentId) => {
    setDetailId(paymentId);
    setDetailLoading(true);
    setDetailError('');
    setDetailData(null);
    setRefundOpen(false);
    setRefundAmount('');
    setRefundReason('');
    try {
      const res = await adminService.getPaymentById(paymentId);
      setDetailData(res.data || null);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Unable to load payment details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRecordManual = async (e) => {
    e.preventDefault();
    setMutating(true);
    try {
      await adminService.recordManualPayment({
        userId: manualForm.userId,
        planId: manualForm.planId,
        amount: Number(manualForm.amount),
        paymentMethod: manualForm.paymentMethod,
        manualReference: manualForm.manualReference.trim(),
        notes: manualForm.notes.trim(),
        activateMembership: Boolean(manualForm.activateMembership),
      });
      showToast({ title: 'Manual Payment Recorded', variant: 'success' });
      setManualOpen(false);
      setManualForm({
        userId: '',
        planId: '',
        amount: '',
        paymentMethod: 'cash',
        manualReference: '',
        notes: '',
        activateMembership: true,
      });
      await paymentsQuery.reload();
    } catch (err) {
      showToast({
        title: 'Payment Record Failed',
        message: err.response?.data?.message || 'Unable to record manual payment.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleSyncRazorpay = async () => {
    if (!detailData?._id) return;
    setMutating(true);
    try {
      const res = await adminService.syncPaymentStatus(detailData._id);
      showToast({ title: 'Gateway Synced', message: res.message || 'Status refreshed.', variant: 'success' });
      await openPaymentDetail(detailData._id);
      await paymentsQuery.reload();
    } catch (err) {
      showToast({
        title: 'Gateway Sync Failed',
        message: err.response?.data?.message || 'Unable to reconcile with Razorpay.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleProcessRefund = async (e) => {
    e.preventDefault();
    if (!detailData?._id) return;
    setMutating(true);
    try {
      await adminService.refundPayment(detailData._id, {
        amount: refundAmount ? Number(refundAmount) : undefined,
        reason: refundReason.trim() || 'Admin initiated refund',
      });
      showToast({ title: 'Refund Processed', message: 'Refund logged and membership policy applied.', variant: 'success' });
      setRefundOpen(false);
      await openPaymentDetail(detailData._id);
      await paymentsQuery.reload();
    } catch (err) {
      showToast({
        title: 'Refund Failed',
        message: err.response?.data?.message || 'Unable to process refund.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleReset = () => {
    setSearch('');
    setStatusFilter('');
    setMethodFilter('');
    setStartDate('');
    setEndDate('');
    setActiveChip('all');
    setPage(1);
  };

  const handleExportCsv = async () => {
    if (totalItems === 0) {
      showToast({
        title: 'No Transactions To Export',
        message: 'No payment records match the current filters.',
        variant: 'warning',
      });
      return;
    }

    setExporting(true);
    try {
      const blob = await adminService.exportPaymentsCsv({
        search: debouncedSearch || undefined,
        status: effectiveStatus || undefined,
        method: methodFilter || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aura-gym-payments.csv';
      link.click();
      URL.revokeObjectURL(url);
      showToast({
        title: 'CSV Export Ready',
        message: 'Exported database payment records cleanly.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Export Failed',
        message: err.response?.data?.message || 'Unable to export payment CSV.',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'transaction',
      label: 'Transaction & Order ID',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-semibold text-text-primary tabular-nums break-all">
            {row.razorpayPaymentId || row._id || '—'}
          </p>
          <p className="text-caption text-text-muted tabular-nums break-all">
            Order: {row.razorpayOrderId || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'member',
      label: 'Member',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-text-primary truncate">{row.userId?.name || '—'}</p>
          <p className="text-caption text-text-muted truncate">{row.userId?.email || ''}</p>
        </div>
      ),
    },
    {
      key: 'plan',
      label: 'Plan / Package',
      render: (row) => (
        <div>
          <p className="text-text-primary">
            {row.paymentPurpose === 'pt_package'
              ? row.ptSnapshot?.packageName || row.ptPackageId?.name || 'Personal Training Package'
              : row.planSnapshot?.name || '—'}
          </p>
          {row.membershipId?.membershipId && (
            <p className="text-caption text-accent tabular-nums">{row.membershipId.membershipId}</p>
          )}
          {row.ptEnrollmentId?.enrollmentCode && (
            <p className="text-caption text-accent tabular-nums">{row.ptEnrollmentId.enrollmentCode}</p>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (row) => <span className="font-semibold tabular-nums">{formatCurrencyINR(row.amount)}</span>,
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (row) => <span className="tabular-nums">{formatDateIST(row.createdAt)}</span>,
    },
    {
      key: 'paymentStatus',
      label: 'Status',
      render: (row) => (
        <div className="space-y-1">
          <MembershipStatusBadge status={row.paymentStatus} type="payment" />
          {row.refundDetails?.refundId && (
            <p className="text-caption text-text-muted tabular-nums">
              Refund ₹{row.refundDetails.amount}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      align: 'right',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => openPaymentDetail(row._id)}
        >
          Inspect
        </Button>
      ),
    },
  ];

  const statOrDash = (val, isCurrency = false) => {
    if (!paymentsQuery.apiAvailable || typeof val !== 'number') return '—';
    return isCurrency ? formatCurrencyINR(val) : val.toLocaleString('en-IN');
  };

  return (
    <AdminDashboardLayout>
      <SeoHead title="Payments Management" description="Manage Aura Gym Razorpay transactions" path="/admin/payments" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Financial Ledger"
          title="Payments Management"
          subtitle="Track Razorpay orders, verified settlements, failed attempts, and webhook-synced refunds."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Payments' }]}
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
                onClick={() => setManualOpen(true)}
              >
                Record Manual Payment
              </Button>
            </div>
          }
        />

        {!paymentsQuery.loading && !paymentsQuery.apiAvailable && !paymentsQuery.error && (
          <Alert
            variant="info"
            title="Payment APIs Unavailable"
            message="Payment records will appear once MongoDB is connected."
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Revenue"
            value={statOrDash(stats?.totalRevenue, true)}
            subtext={paymentsQuery.apiAvailable ? 'Verified Paid INR' : 'API unavailable'}
            highlight
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <StatCard
            label="Paid Transactions"
            value={statOrDash(stats?.paidCount)}
            subtext={paymentsQuery.apiAvailable ? 'Settled orders' : 'API unavailable'}
            icon={<CreditCard className="h-4 w-4" />}
          />
          <StatCard
            label="Failed Payments"
            value={statOrDash(stats?.failedCount)}
            subtext={paymentsQuery.apiAvailable ? 'Declined / unverified' : 'API unavailable'}
          />
          <StatCard
            label="Refunded"
            value={statOrDash(stats?.refundedCount)}
            subtext={paymentsQuery.apiAvailable ? 'Full & partial refunds' : 'API unavailable'}
          />
        </div>

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by Payment ID, Order ID, or member..."
          selects={[
            {
              name: 'paymentStatus',
              label: 'Payment Status',
              value: statusFilter,
              onChange: (val) => {
                setStatusFilter(val);
                setPage(1);
              },
              placeholder: 'All Statuses',
              options: [
                { value: 'Created', label: 'Created' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Failed', label: 'Failed' },
                { value: 'Refunded', label: 'Refunded' },
                { value: 'Partially Refunded', label: 'Partially Refunded' },
              ],
            },
            {
              name: 'method',
              label: 'Method',
              value: methodFilter,
              onChange: (val) => {
                setMethodFilter(val);
                setPage(1);
              },
              placeholder: 'All Methods',
              options: [
                { value: 'upi', label: 'UPI' },
                { value: 'card', label: 'Card' },
                { value: 'netbanking', label: 'NetBanking' },
                { value: 'wallet', label: 'Wallet' },
              ],
            },
          ]}
          chips={[
            { label: 'All', value: 'all' },
            { label: 'Paid', value: 'Paid' },
            { label: 'Pending', value: 'Pending' },
            { label: 'Failed', value: 'Failed' },
            { label: 'Refunded', value: 'Refunded' },
          ]}
          activeChip={activeChip}
          onChipChange={(chip) => {
            setActiveChip(chip);
            setPage(1);
          }}
          onReset={handleReset}
        />

        {/* Date Range Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="pay-start-date" className="block text-label-sm uppercase tracking-wider text-text-muted mb-1">
              From Date
            </label>
            <Input
              id="pay-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div>
            <label htmlFor="pay-end-date" className="block text-label-sm uppercase tracking-wider text-text-muted mb-1">
              To Date
            </label>
            <Input
              id="pay-end-date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {paymentsQuery.error ? (
          <ErrorState title="Unable to Load Payments" message={paymentsQuery.error} onRetry={paymentsQuery.reload} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginated}
              keyField="_id"
              loading={paymentsQuery.loading}
              emptyTitle="No Payment Transactions Found"
              emptyDescription="No transactions match your search or filters."
              emptyActionLabel={search || statusFilter || methodFilter || startDate || endDate || activeChip !== 'all' ? 'Reset Filters' : ''}
              onEmptyAction={handleReset}
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">{row.userId?.name || 'Member'}</p>
                      <p className="text-caption text-text-muted tabular-nums break-all">
                        {row.razorpayPaymentId || row.razorpayOrderId || '—'}
                      </p>
                    </div>
                    <MembershipStatusBadge status={row.paymentStatus} type="payment" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border-divider text-caption">
                    <span className="text-text-secondary">
                      {row.planSnapshot?.name || 'Plan'} • {formatDateIST(row.createdAt)}
                    </span>
                    <span className="font-semibold text-text-primary tabular-nums">
                      {formatCurrencyINR(row.amount)}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => openPaymentDetail(row._id)}
                  >
                    Inspect Details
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

      {/* Payment Detail Modal */}
      <Modal
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId('')}
        title="Payment Transaction Dossier"
        subtitle={detailData ? `Order: ${detailData.razorpayOrderId}` : 'Loading transaction record...'}
        size="lg"
      >
        {detailLoading ? (
          <Skeleton className="h-64 w-full" variant="card" />
        ) : detailError ? (
          <ErrorState title="Could Not Load Transaction" message={detailError} />
        ) : detailData ? (
          <div className="space-y-5 text-body-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5">
                <p className="text-caption text-text-muted">Payment Status</p>
                <div className="mt-1.5">
                  <MembershipStatusBadge status={detailData.paymentStatus} type="payment" />
                </div>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5">
                <p className="text-caption text-text-muted">Amount & Method</p>
                <p className="mt-1 font-semibold text-text-primary tabular-nums">
                  {formatCurrencyINR(detailData.amount)} • <span className="capitalize">{detailData.paymentMethod || 'Razorpay'}</span>
                </p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5">
                <p className="text-caption text-text-muted">Razorpay Payment ID</p>
                <p className="mt-1 font-mono text-caption text-text-primary break-all">
                  {detailData.razorpayPaymentId || '—'}
                </p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5">
                <p className="text-caption text-text-muted">Razorpay Order ID</p>
                <p className="mt-1 font-mono text-caption text-text-primary break-all">
                  {detailData.razorpayOrderId}
                </p>
              </div>
            </div>

            {detailData.failureReason && (
              <Alert variant="error" title="Failure Reason" message={detailData.failureReason} />
            )}

            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-label-sm uppercase tracking-wider text-text-muted font-bold">Member</p>
                {detailData.userId?._id && (
                  <Link
                    to={`/admin/members/${detailData.userId._id}`}
                    className="text-caption text-accent hover:text-accent-hover"
                  >
                    View Member Profile →
                  </Link>
                )}
              </div>
              <p className="text-text-primary font-semibold">{detailData.userId?.name || '—'}</p>
              <p className="text-caption text-text-secondary">
                {detailData.userId?.email || '—'} • {detailData.userId?.phone || 'No phone'}
              </p>
            </div>

            {detailData.membershipId && (
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-label-sm uppercase tracking-wider text-text-muted font-bold">Linked Membership</p>
                  <MembershipStatusBadge status={detailData.membershipId.status} />
                </div>
                <p className="text-text-primary font-semibold tabular-nums break-words">
                  {detailData.membershipId.membershipId} — {detailData.planSnapshot?.name}
                </p>
                <p className="text-caption text-text-secondary tabular-nums">
                  {formatDateIST(detailData.membershipId.startDate)} → {formatDateIST(detailData.membershipId.endDate)}
                </p>
              </div>
            )}

            {detailData.refundDetails?.refundId && (
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-1.5">
                <p className="text-label-sm uppercase tracking-wider text-status-warning font-bold">Refund Record</p>
                <p className="text-text-primary tabular-nums break-words">
                  Refund ID: <span className="break-all">{detailData.refundDetails.refundId}</span> • Amount: {formatCurrencyINR(detailData.refundDetails.amount)}
                </p>
                <p className="text-caption text-text-secondary break-words">
                  Status: {detailData.refundDetails.status || detailData.paymentStatus}
                  {detailData.refundDetails.reason ? ` • ${detailData.refundDetails.reason}` : ''}
                </p>
              </div>
            )}

            {Array.isArray(detailData.auditLogs) && detailData.auditLogs.length > 0 && (
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-2">
                <p className="text-label-sm uppercase tracking-wider text-text-muted font-bold">Payment Audit Trail</p>
                <div className="space-y-2">
                  {detailData.auditLogs.map((log) => (
                    <div key={log._id} className="text-caption border-t border-border-divider pt-2 first:border-t-0 first:pt-0 min-w-0">
                      <p className="text-text-primary font-medium break-all">{log.action}</p>
                      <p className="text-text-muted tabular-nums break-words">
                        {formatDateTimeIST(log.createdAt)} • Source: {log.ipAddress || 'system'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin Actions: Sync Gateway, Refund, Print Receipt */}
            <div className="space-y-3 pt-3 border-t border-border-divider">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {!detailData.isManual && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={mutating}
                      leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={handleSyncRazorpay}
                    >
                      Sync with Razorpay
                    </Button>
                  )}
                  {['Paid', 'Partially Refunded'].includes(detailData.paymentStatus) && (
                    <Button
                      size="sm"
                      variant="destructive"
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={() => setRefundOpen((prev) => !prev)}
                    >
                      {refundOpen ? 'Hide Refund Form' : 'Issue Refund'}
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Printer className="h-3.5 w-3.5" />}
                  onClick={() => window.print()}
                >
                  Print Receipt
                </Button>
              </div>

              {refundOpen && (
                <form onSubmit={handleProcessRefund} className="rounded-lg border border-status-error/30 bg-status-error/5 p-4 space-y-3">
                  <p className="text-caption text-text-secondary">
                    Remaining refundable balance:{' '}
                    <strong className="text-text-primary">
                      {formatCurrencyINR(Math.max(0, Number(detailData.amount) - Number(detailData.refundDetails?.amount || 0)))}
                    </strong>
                    . Full refunds automatically cancel the linked membership per PRD policy; partial refunds keep it active.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Refund Amount (blank = full remaining)" id="rfnd-amt">
                      <Input
                        id="rfnd-amt"
                        type="number"
                        min="1"
                        placeholder={String(Math.max(0, Number(detailData.amount) - Number(detailData.refundDetails?.amount || 0)))}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                      />
                    </FormField>
                    <FormField label="Refund Reason" id="rfnd-reason" required>
                      <Input
                        id="rfnd-reason"
                        placeholder="Member cancellation / duplicate charge"
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        required
                      />
                    </FormField>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" variant="destructive" loading={mutating}>
                      Confirm & Process Refund
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Record Manual Payment Modal */}
      <Modal
        isOpen={manualOpen}
        onClose={() => !mutating && setManualOpen(false)}
        title="Record Manual / Offline Payment"
        subtitle="Logs an approved Cash, UPI, Card, or Bank Transfer transaction directly in MongoDB."
      >
        <form onSubmit={handleRecordManual} className="space-y-4">
          <FormField label="Member" id="mp-user" required>
            <Select
              id="mp-user"
              value={manualForm.userId}
              placeholder="Choose member..."
              options={membersList.map((u) => ({ value: u._id, label: `${u.name} (${u.email})` }))}
              onChange={(e) => setManualForm((p) => ({ ...p, userId: e.target.value }))}
              required
            />
          </FormField>
          <FormField label="Plan" id="mp-plan" required>
            <Select
              id="mp-plan"
              value={manualForm.planId}
              placeholder="Choose plan..."
              options={plans.map((p) => ({ value: p._id, label: `${p.name} — ${formatCurrencyINR(p.price)}` }))}
              onChange={(e) => {
                const selected = plans.find((x) => x._id === e.target.value);
                setManualForm((p) => ({
                  ...p,
                  planId: e.target.value,
                  amount: selected ? String(selected.price) : p.amount,
                }));
              }}
              required
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Amount Received (INR)" id="mp-amt" required>
              <Input
                id="mp-amt"
                type="number"
                min="1"
                value={manualForm.amount}
                onChange={(e) => setManualForm((p) => ({ ...p, amount: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Method" id="mp-method">
              <Select
                id="mp-method"
                value={manualForm.paymentMethod}
                options={[
                  { value: 'cash', label: 'Cash' },
                  { value: 'upi', label: 'UPI' },
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                  { value: 'card', label: 'POS Card' },
                  { value: 'other', label: 'Other' },
                ]}
                onChange={(e) => setManualForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Reference / Receipt Number (Optional)" id="mp-ref">
            <Input
              id="mp-ref"
              value={manualForm.manualReference}
              onChange={(e) => setManualForm((p) => ({ ...p, manualReference: e.target.value }))}
              placeholder="UPI UTR or receipt #"
            />
          </FormField>
          <FormField label="Notes (Optional)" id="mp-notes">
            <Input
              id="mp-notes"
              value={manualForm.notes}
              onChange={(e) => setManualForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </FormField>
          <Checkbox
            id="mp-activate"
            label="Immediately activate linked Membership term"
            checked={manualForm.activateMembership}
            onChange={(e) => setManualForm((p) => ({ ...p, activateMembership: e.target.checked }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={mutating}>
              Save Payment Record
            </Button>
          </div>
        </form>
      </Modal>
    </AdminDashboardLayout>
  );
}
