import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Download, FileText, Printer } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ErrorState from '../../components/common/ErrorState';
import DataTable from '../../components/admin/DataTable';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { useAuth } from '../../context/AuthContext';
import { memberService } from '../../services/memberService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';

const RECEIPT_ELIGIBLE_STATUSES = new Set(['Paid', 'Refunded', 'Partially Refunded']);

export default function PaymentHistoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const paymentsQuery = useAsyncData(memberService.getPaymentHistory, []);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const payments = Array.isArray(paymentsQuery.data) ? paymentsQuery.data : [];

  const handleDownloadReceipt = (payment) => {
    if (!payment) return;
    const lines = [
      'AURA GYM — OFFICIAL PAYMENT RECEIPT',
      '=======================================',
      `Member Name      : ${user?.name || 'Member'}`,
      `Member Email     : ${user?.email || '—'}`,
      `Plan             : ${payment.planSnapshot?.name || 'Membership Plan'}`,
      `Amount           : INR ${payment.amount}`,
      `Payment Status   : ${payment.paymentStatus}`,
      `Payment Method   : ${payment.paymentMethod || 'Razorpay'}`,
      `Razorpay Pay ID  : ${payment.razorpayPaymentId || '—'}`,
      `Razorpay Order   : ${payment.razorpayOrderId || '—'}`,
      `Payment Date IST : ${formatDateIST(payment.verifiedAt || payment.createdAt)}`,
    ];
    if (payment.membershipId?.membershipId) {
      lines.push(`Membership ID    : ${payment.membershipId.membershipId}`);
      lines.push(
        `Validity (IST)   : ${formatDateIST(payment.membershipId.startDate)} to ${formatDateIST(payment.membershipId.endDate)}`
      );
    }
    if (payment.refundDetails?.refundId) {
      lines.push(`Refund ID        : ${payment.refundDetails.refundId}`);
      lines.push(`Refund Amount    : INR ${payment.refundDetails.amount}`);
      lines.push(`Refund Status    : ${payment.refundDetails.status || payment.paymentStatus}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aura-gym-receipt-${payment.razorpayPaymentId || payment.razorpayOrderId || payment._id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'transactionId',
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
      key: 'planName',
      label: 'Plan & Method',
      render: (row) => (
        <div>
          <p className="text-text-primary">{row.planSnapshot?.name || 'Membership Plan'}</p>
          <p className="text-caption text-text-muted capitalize">
            {row.paymentMethod || 'Razorpay'}
            {row.membershipId?.membershipId ? ` • ${row.membershipId.membershipId}` : ''}
          </p>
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
      label: 'Payment Date',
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
              Refund: ₹{row.refundDetails.amount} ({row.refundDetails.refundId})
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Receipt',
      align: 'right',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<FileText className="h-3.5 w-3.5" />}
          disabled={!RECEIPT_ELIGIBLE_STATUSES.has(row.paymentStatus)}
          onClick={() => setSelectedReceipt(row)}
        >
          Receipt
        </Button>
      ),
    },
  ];

  return (
    <MemberDashboardLayout>
      <SeoHead
        title="Payment History"
        description="View your Aura Gym Razorpay transactions and payment receipts"
        path="/dashboard/payments"
        noIndex
      />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Billing & Receipts"
          title="Payment History"
          subtitle="All membership order records, payment statuses, refunds, and downloadable receipts."
          breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Payment History' }]}
        />

        {paymentsQuery.error ? (
          <ErrorState
            title="Unable to Load Payment History"
            message={paymentsQuery.error}
            onRetry={paymentsQuery.reload}
          />
        ) : (
          <DataTable
            columns={columns}
            data={payments}
            keyField="_id"
            loading={paymentsQuery.loading}
            emptyTitle="No Payment Records Found"
            emptyDescription="You have not completed any online membership payments yet."
            emptyActionLabel="Browse Membership Plans"
            onEmptyAction={() => navigate('/plans')}
            mobileCardRenderer={(row) => (
              <Card padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-text-primary">{row.planSnapshot?.name || 'Membership Plan'}</p>
                    <p className="text-caption text-text-muted tabular-nums break-all">
                      {row.razorpayPaymentId || row.razorpayOrderId || row._id || '—'}
                    </p>
                  </div>
                  <MembershipStatusBadge status={row.paymentStatus} type="payment" />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border-divider text-caption">
                  <span className="text-text-secondary tabular-nums">{formatDateIST(row.createdAt)}</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    {formatCurrencyINR(row.amount)}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                  disabled={!RECEIPT_ELIGIBLE_STATUSES.has(row.paymentStatus)}
                  onClick={() => setSelectedReceipt(row)}
                >
                  View Receipt
                </Button>
              </Card>
            )}
          />
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title="Official Payment Receipt"
        subtitle={selectedReceipt ? `Order: ${selectedReceipt.razorpayOrderId || '—'}` : ''}
        footer={
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <Button
              variant="primary"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print Receipt
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => handleDownloadReceipt(selectedReceipt)}
            >
              Download Receipt
            </Button>
            <Button variant="ghost" onClick={() => setSelectedReceipt(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedReceipt && (
          <div className="space-y-3 text-body-md">
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Member</span>
              <span className="text-text-primary font-medium">{user?.name || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Plan</span>
              <span className="text-text-primary font-semibold">{selectedReceipt.planSnapshot?.name || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Amount Paid</span>
              <span className="text-text-primary font-semibold tabular-nums">
                {formatCurrencyINR(selectedReceipt.amount)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Status</span>
              <MembershipStatusBadge status={selectedReceipt.paymentStatus} type="payment" />
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Method</span>
              <span className="text-text-primary capitalize">{selectedReceipt.paymentMethod || 'Razorpay'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Payment ID</span>
              <span className="text-text-primary tabular-nums break-all">
                {selectedReceipt.razorpayPaymentId || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Payment Date</span>
              <span className="text-text-primary tabular-nums">
                {formatDateIST(selectedReceipt.verifiedAt || selectedReceipt.createdAt)}
              </span>
            </div>
            {selectedReceipt.membershipId?.membershipId && (
              <div className="pt-2 border-t border-border-divider space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-text-muted">Membership ID</span>
                  <span className="text-accent font-semibold tabular-nums">
                    {selectedReceipt.membershipId.membershipId}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-text-muted">Validity (IST)</span>
                  <span className="text-text-primary tabular-nums">
                    {formatDateIST(selectedReceipt.membershipId.startDate)} →{' '}
                    {formatDateIST(selectedReceipt.membershipId.endDate)}
                  </span>
                </div>
              </div>
            )}
            {selectedReceipt.refundDetails?.refundId && (
              <div className="pt-2 border-t border-border-divider space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-text-muted">Refund ID</span>
                  <span className="text-text-primary tabular-nums">{selectedReceipt.refundDetails.refundId}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-text-muted">Refunded Amount</span>
                  <span className="text-status-warning font-semibold tabular-nums">
                    {formatCurrencyINR(selectedReceipt.refundDetails.amount)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </MemberDashboardLayout>
  );
}
