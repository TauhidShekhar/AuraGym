import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { memberService } from '../../services/memberService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { calculateRemainingDays, formatCurrencyINR, formatDateIST } from '../../utils/formatters';

export default function MyMembershipPage() {
  const navigate = useNavigate();
  const membershipQuery = useAsyncData(memberService.getMyMembership, null);
  const historyQuery = useAsyncData(memberService.getMembershipHistory, []);

  const membership = membershipQuery.data;
  const historyList = Array.isArray(historyQuery.data) ? historyQuery.data : [];
  const queuedRenewals = Array.isArray(membership?.queuedRenewals) ? membership.queuedRenewals : [];
  const remainingDays =
    typeof membership?.remainingDays === 'number'
      ? membership.remainingDays
      : membership?.endDate
        ? calculateRemainingDays(membership.endDate)
        : null;

  return (
    <MemberDashboardLayout>
      <SeoHead title="My Membership" description="View current Aura Gym membership details" path="/dashboard/membership" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Membership Details"
          title="My Membership"
          subtitle="Inspect your active plan, validity dates, payment status, and renewal policy."
          breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'My Membership' }]}
          actions={
            <Link to="/plans">
              <Button variant="primary" size="sm" leftIcon={<RefreshCw className="h-4 w-4" />}>
                {membership ? 'Renew Membership' : 'Browse Plans'}
              </Button>
            </Link>
          }
        />

        {membershipQuery.error && (
          <ErrorState
            title="Could Not Load Membership"
            message={membershipQuery.error}
            onRetry={membershipQuery.reload}
          />
        )}

        {membershipQuery.loading ? (
          <Skeleton className="h-72 w-full" variant="card" />
        ) : membershipQuery.error ? null : membership ? (
          <Card variant={membership.status === 'Active' ? 'highlighted' : 'default'} padding="lg" className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-label-sm uppercase tracking-widest text-text-muted font-bold">
                  Membership ID: <span className="text-text-primary tabular-nums">{membership.membershipId}</span>
                </p>
                <h2 className="mt-1 font-display text-headline-md text-text-primary">
                  {membership.planSnapshot?.name || 'Membership Plan'}
                </h2>
                <p className="mt-1 text-body-md text-text-secondary">
                  Duration: {membership.planSnapshot?.durationMonths || '—'} calendar month(s)
                </p>
              </div>
              <MembershipStatusBadge status={membership.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-border-divider">
              <div>
                <p className="text-label-sm uppercase tracking-wider text-text-muted">Start Date</p>
                <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
                  <Calendar className="h-4 w-4 text-accent" />
                  <span>{formatDateIST(membership.startDate)}</span>
                </p>
              </div>
              <div>
                <p className="text-label-sm uppercase tracking-wider text-text-muted">Expiry Date</p>
                <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
                  <Calendar className="h-4 w-4 text-text-secondary" />
                  <span>{formatDateIST(membership.endDate)}</span>
                </p>
              </div>
              <div>
                <p className="text-label-sm uppercase tracking-wider text-text-muted">Remaining Days</p>
                <p className="mt-1 text-body-md font-semibold text-text-primary tabular-nums">
                  {remainingDays !== null ? `${remainingDays} days` : '—'}
                </p>
              </div>
              <div>
                <p className="text-label-sm uppercase tracking-wider text-text-muted">Amount Paid</p>
                <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
                  <CreditCard className="h-4 w-4 text-status-success" />
                  <span>{formatCurrencyINR(membership.amountPaid)}</span>
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={<ShieldCheck className="h-7 w-7 text-text-muted" />}
            title="No Active Membership Found"
            description="You have not purchased a membership plan yet. Choose Monthly, Half-Yearly, or Yearly access to activate your membership."
            actionLabel="View Membership Plans"
            onAction={() => navigate('/plans')}
          />
        )}

        {/* Queued Renewals & Renewal Policy */}
        {queuedRenewals.length > 0 && (
          <Alert
            variant="success"
            title={`Queued Renewal Scheduled (${queuedRenewals.length})`}
            message={`Your upcoming ${queuedRenewals[0].planSnapshot?.name || 'membership'} (${queuedRenewals[0].membershipId}) is queued to start automatically on ${formatDateIST(queuedRenewals[0].startDate)} through ${formatDateIST(queuedRenewals[0].endDate)}.`}
          />
        )}

        <Alert
          variant="info"
          title="Aura Gym Renewal Policy"
          message="If you purchase a new plan while holding an Active membership, the new membership starts automatically after your current expiry date (Asia/Kolkata). Past membership records are always preserved."
        />

        {/* Membership History Preview */}
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-headline-sm text-text-primary">Membership History</h2>
            <Link to="/dashboard/history" className="text-caption text-accent hover:text-accent-hover">
              Open Full History →
            </Link>
          </div>

          {historyQuery.loading ? (
            <Skeleton className="h-24 w-full" variant="card" />
          ) : historyQuery.error ? (
            <ErrorState
              title="Could Not Load History"
              message={historyQuery.error}
              onRetry={historyQuery.reload}
            />
          ) : historyList.length === 0 ? (
            <p className="text-body-md text-text-secondary py-4 text-center">
              No previous membership records found yet.
            </p>
          ) : (
            <div className="divide-y divide-border-divider">
              {historyList.slice(0, 3).map((item) => (
                <div key={item.membershipId || item._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-text-primary">
                      {item.planSnapshot?.name || 'Membership Plan'}
                    </p>
                    <p className="text-caption text-text-secondary tabular-nums">
                      {formatDateIST(item.startDate)} → {formatDateIST(item.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-text-primary tabular-nums">
                      {formatCurrencyINR(item.amountPaid)}
                    </span>
                    <MembershipStatusBadge status={item.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </MemberDashboardLayout>
  );
}
