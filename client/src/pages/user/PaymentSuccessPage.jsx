import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Copy, Printer } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import { paymentService } from '../../services/paymentService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';

export default function PaymentSuccessPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || location.state?.payment?.razorpayOrderId || '';

  const [copied, setCopied] = useState(false);

  const hasInitialState = Boolean(location.state?.payment?.paymentStatus === 'Paid' && location.state?.membership);
  const statusQuery = useAsyncData(
    () => (orderId ? paymentService.getOrderStatus(orderId) : Promise.resolve({ data: null })),
    null,
    [orderId]
  );

  const payment = statusQuery.data?.payment || (hasInitialState ? location.state.payment : null);
  const membership = statusQuery.data?.membership || (hasInitialState ? location.state.membership : null);
  const isQueued = Boolean(
    location.state?.isQueued ||
      (membership?.startDate && new Date(membership.startDate).getTime() > Date.now() + 60000)
  );

  const copyId = async () => {
    const val = payment?.razorpayPaymentId || payment?.razorpayOrderId || '';
    if (!val) return;
    await navigator.clipboard?.writeText(val).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <MemberDashboardLayout>
      <SeoHead title="Payment Verified — Membership Active" description="Your Aura Gym payment was verified." path="/payment/success" noIndex />

      <div className="max-w-2xl mx-auto py-4 md:py-8">
        {statusQuery.loading && !hasInitialState ? (
          <Skeleton className="h-96 w-full" variant="card" />
        ) : statusQuery.error && !payment ? (
          <ErrorState
            title="Unable to Confirm Transaction"
            message={statusQuery.error}
            onRetry={statusQuery.reload}
          />
        ) : !payment || payment.paymentStatus !== 'Paid' ? (
          <ErrorState
            title="Verified Payment Record Not Found"
            message="We could not locate a settled payment for this reference. Visit Payment History to inspect your billing status."
          />
        ) : (
          <Card padding="lg" className="space-y-7 text-center relative overflow-hidden">
            <div className="flex flex-col items-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-status-success/15 border border-status-success/40 text-status-success mb-5">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <Badge variant="success" dot className="mb-3">
                Transaction Verified
              </Badge>

              <h1 className="font-display text-headline-lg text-text-primary">
                {isQueued ? 'Renewal Queued Successfully' : 'Membership Activated Successfully'}
              </h1>

              <p className="mt-2 max-w-md text-body-md text-text-secondary">
                {isQueued
                  ? 'Your new membership term is confirmed and queued to activate automatically after your current plan expires.'
                  : 'Your payment has been verified with Razorpay and your Aura Gym membership is now active.'}
              </p>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-5 text-left space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm uppercase tracking-wider text-text-muted font-bold">
                  Transaction Summary
                </span>
                {membership?.membershipId && (
                  <span className="text-caption text-accent font-semibold tabular-nums">
                    {membership.membershipId}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Membership Plan</p>
                  <p className="mt-1 font-semibold text-text-primary">
                    {membership?.planSnapshot?.name || payment.planSnapshot?.name || 'Membership Plan'}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Amount Paid</p>
                  <p className="mt-1 font-semibold text-accent tabular-nums">
                    {formatCurrencyINR(payment.amount)}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Razorpay Payment ID</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-text-primary tabular-nums truncate">
                      {payment.razorpayPaymentId || payment.razorpayOrderId}
                    </span>
                    <button
                      type="button"
                      onClick={copyId}
                      aria-label="Copy Payment ID"
                      className="text-text-secondary hover:text-accent shrink-0"
                    >
                      {copied ? <Check className="h-4 w-4 text-status-success" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Payment Method</p>
                  <p className="mt-1 font-semibold text-text-primary capitalize">
                    {payment.paymentMethod || 'Razorpay'}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Start Date (IST)</p>
                  <p className="mt-1 font-semibold text-text-primary tabular-nums">
                    {formatDateIST(membership?.startDate)}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-border-subtle p-3.5">
                  <p className="text-caption text-text-muted">Expiry Date (IST)</p>
                  <p className="mt-1 font-semibold text-text-primary tabular-nums">
                    {formatDateIST(membership?.endDate)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 print:hidden">
              <Link to="/dashboard" className="w-full sm:flex-1">
                <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View My Dashboard
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                Print Receipt
              </Button>
            </div>
          </Card>
        )}
      </div>
    </MemberDashboardLayout>
  );
}
