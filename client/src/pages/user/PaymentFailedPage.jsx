import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Copy, XCircle } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { paymentService } from '../../services/paymentService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR } from '../../utils/formatters';

export default function PaymentFailedPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || location.state?.orderId || '';
  const [copied, setCopied] = useState(false);

  const statusQuery = useAsyncData(
    () =>
      orderId
        ? paymentService.getOrderStatus(orderId).catch(() => ({ data: null }))
        : Promise.resolve({ data: null }),
    null,
    [orderId]
  );

  const serverPayment = statusQuery.data?.payment || null;
  const planName = serverPayment?.planSnapshot?.name || location.state?.planName || 'Membership Plan';
  const planSlug = serverPayment?.planSnapshot?.slug || location.state?.planSlug || '';
  const amount = serverPayment?.amount ?? location.state?.amount ?? null;
  const failureReason =
    serverPayment?.failureReason ||
    location.state?.reason ||
    'Authorization was declined or interrupted before verification.';

  const copyOrder = async () => {
    if (!orderId) return;
    await navigator.clipboard?.writeText(orderId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <MemberDashboardLayout>
      <SeoHead title="Payment Could Not Be Completed" description="Payment failed or cancelled." path="/payment/failed" noIndex />

      <div className="max-w-xl mx-auto py-4 md:py-8">
        <Card padding="lg" className="space-y-6 text-center">
          <div className="flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-status-error/15 border border-status-error/40 text-status-error mb-5">
              <XCircle className="h-9 w-9" />
            </div>

            <Badge variant="error" className="mb-3">
              Transaction Declined
            </Badge>

            <h1 className="font-display text-headline-lg text-text-primary">
              Payment Could Not Be Completed
            </h1>

            <p className="mt-2 max-w-md text-body-md text-text-secondary">
              Your membership was not activated. If any amount was debited, Razorpay automatically reconciles or refunds
              within 5–7 business days.
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3 text-left">
            <div className="flex items-center justify-between gap-3">
              <span className="text-label-sm uppercase text-text-muted">Attempted Plan</span>
              <span className="font-semibold text-text-primary text-right tabular-nums">
                {planName}
                {typeof amount === 'number' ? ` • ${formatCurrencyINR(amount)}` : ''}
              </span>
            </div>

            {orderId && (
              <>
                <div className="h-px bg-border-divider" />
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                  <span className="text-label-sm uppercase text-text-muted">Order Reference</span>
                  <button
                    type="button"
                    onClick={copyOrder}
                    className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-body-md text-text-primary hover:text-accent tabular-nums"
                  >
                    <span className="truncate min-w-0 max-w-[160px] xs:max-w-[200px]">{orderId}</span>
                    {copied ? <Check className="h-4 w-4 text-status-success shrink-0" /> : <Copy className="h-4 w-4 text-text-muted shrink-0" />}
                  </button>
                </div>
              </>
            )}

            <div className="h-px bg-border-divider" />
            <div className="flex items-start justify-between gap-3">
              <span className="text-label-sm uppercase text-text-muted shrink-0">Status</span>
              <span className="text-body-md text-status-error text-right">{failureReason}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Link to={planSlug ? `/checkout/${planSlug}` : '/plans'}>
              <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                Retry Payment
              </Button>
            </Link>
            <Link to="/plans">
              <Button variant="secondary" size="lg" fullWidth>
                Back to Membership Plans
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </MemberDashboardLayout>
  );
}
