import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  Clock,
  CreditCard,
  History,
  RefreshCw,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import MembershipSummaryCard from '../../components/membership/MembershipSummaryCard';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import { ScrollReveal, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { memberService } from '../../services/memberService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { calculateRemainingDays, formatCurrencyINR, formatDateIST } from '../../utils/formatters';

export default function MemberDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const membershipQuery = useAsyncData(memberService.getMyMembership, null);
  const paymentsQuery = useAsyncData(memberService.getPaymentHistory, []);

  const currentMembership = membershipQuery.data;
  const paymentList = Array.isArray(paymentsQuery.data) ? paymentsQuery.data : [];
  const latestPayment = paymentList[0] || null;

  const remainingDays =
    typeof currentMembership?.remainingDays === 'number'
      ? currentMembership.remainingDays
      : currentMembership?.endDate
        ? calculateRemainingDays(currentMembership.endDate)
        : null;

  const isLoading = membershipQuery.loading || paymentsQuery.loading;
  const loadError = membershipQuery.error || paymentsQuery.error;

  const quickActions = [
    {
      title: 'Personal Training',
      desc: 'Book sessions, view workouts, track progress & packages',
      to: '/dashboard/personal-training',
      icon: CalendarCheck,
    },
    {
      title: 'My Membership',
      desc: 'View plan status, start date, and expiry details',
      to: '/dashboard/membership',
      icon: ShieldCheck,
    },
    {
      title: 'Membership History',
      desc: 'Review past and queued membership records',
      to: '/dashboard/history',
      icon: History,
    },
    {
      title: 'Payment History',
      desc: 'Inspect transactions and payment receipts',
      to: '/dashboard/payments',
      icon: CreditCard,
    },
  ];

  return (
    <MemberDashboardLayout>
      <SeoHead title="Member Dashboard Overview" description="Aura Gym Member Portal Overview" path="/dashboard" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow={user?.isEmailVerified ? 'Verified Member Portal' : 'Member Portal'}
          title={`Welcome back, ${user?.name || 'Member'}`}
          subtitle="Track your active membership term, remaining days, recent payments, and account profile."
          actions={
            <Link to="/plans">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                {currentMembership ? 'Renew Membership' : 'Choose A Plan'}
              </Button>
            </Link>
          }
        />

        {loadError && (
          <ErrorState
            title="Unable to Load Dashboard Summary"
            message={loadError}
            onRetry={() => {
              membershipQuery.reload();
              paymentsQuery.reload();
            }}
          />
        )}

        {/* Top KPI Strip */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} className="h-32 w-full" variant="card" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Membership Status"
              value={currentMembership?.status || 'No Active Plan'}
              subtext={
                currentMembership
                  ? `ID: ${currentMembership.membershipId || '—'}`
                  : 'Select a plan to activate access'
              }
              highlight={currentMembership?.status === 'Active'}
              icon={<ShieldCheck className="h-4 w-4" />}
            />
            <StatCard
              label="Current Plan"
              value={currentMembership?.planSnapshot?.name || currentMembership?.planName || 'None'}
              subtext={
                currentMembership?.planSnapshot?.durationMonths
                  ? `${currentMembership.planSnapshot.durationMonths} calendar month(s)`
                  : 'No plan assigned yet'
              }
              icon={<Calendar className="h-4 w-4" />}
            />
            <StatCard
              label="Expiry Date"
              value={currentMembership?.endDate ? formatDateIST(currentMembership.endDate) : '—'}
              subtext={
                currentMembership?.startDate
                  ? `Started ${formatDateIST(currentMembership.startDate)}`
                  : 'Starts after verified payment'
              }
              icon={<Clock className="h-4 w-4" />}
            />
            <StatCard
              label="Remaining Days"
              value={remainingDays !== null ? `${remainingDays} Days` : '—'}
              subtext={remainingDays !== null ? 'Calculated in Asia/Kolkata' : 'Available once active'}
              icon={<RefreshCw className="h-4 w-4" />}
            />
          </div>
        )}

        {/* Main 2-Column Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Current Membership Card */}
          <div className="lg:col-span-7 space-y-4">
            {isLoading ? (
              <Skeleton className="h-64 w-full" variant="card" />
            ) : currentMembership ? (
              <MembershipSummaryCard
                membershipId={currentMembership.membershipId || '—'}
                planName={currentMembership.planSnapshot?.name || currentMembership.planName || 'Membership'}
                status={currentMembership.status}
                startDate={formatDateIST(currentMembership.startDate)}
                endDate={formatDateIST(currentMembership.endDate)}
                remainingDays={remainingDays ?? 0}
                totalDays={(currentMembership.planSnapshot?.durationMonths || 1) * 30}
                amountPaid={currentMembership.amountPaid ?? 0}
                onRenew={() => navigate('/plans')}
                onViewDetails={() => navigate('/dashboard/membership')}
              />
            ) : (
              <EmptyState
                icon={<ShieldCheck className="h-7 w-7 text-text-muted" />}
                title="No Active Membership"
                description="You do not have an active gym membership yet. Choose a Monthly, Half-Yearly, or Yearly plan to get started."
                actionLabel="Explore Membership Plans"
                onAction={() => navigate('/plans')}
              />
            )}

            {/* Quick Action Hub */}
            <Card padding="md">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-headline-sm text-text-primary">Quick Actions</h2>
                <Link
                  to="/dashboard/security"
                  className="inline-flex items-center gap-1 text-caption text-accent hover:text-accent-hover"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>Account Settings</span>
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quickActions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Tilt3DCard key={item.to} maxTilt={4} className="rounded-xl">
                      <Link
                        to={item.to}
                        className="group flex items-start gap-3 rounded-xl border border-border-divider bg-surface-secondary/75 p-3.5 hover:bg-surface-elevated hover:border-white/15 transition-colors h-full"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/25 text-accent">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-body-md font-semibold text-text-primary group-hover:text-accent transition-colors">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-caption text-text-secondary">{item.desc}</p>
                        </div>
                      </Link>
                    </Tilt3DCard>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Recent Payment Summary & Account Shortcut */}
          <ScrollReveal delay={0.08} className="lg:col-span-5 space-y-4">
            <Card hover padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-headline-sm text-text-primary">Recent Payment</h2>
                <Link
                  to="/dashboard/payments"
                  className="inline-flex items-center gap-1 text-caption text-accent hover:text-accent-hover"
                >
                  <span>View History</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {isLoading ? (
                <Skeleton className="h-32 w-full" variant="card" />
              ) : latestPayment ? (
                <div className="rounded-lg border border-border-divider bg-surface-secondary/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-headline-md text-text-primary tabular-nums">
                      {formatCurrencyINR(latestPayment.amount)}
                    </span>
                    <MembershipStatusBadge status={latestPayment.paymentStatus} type="payment" />
                  </div>
                  <p className="text-body-md text-text-secondary">
                    {latestPayment.planSnapshot?.name || 'Membership Plan'} •{' '}
                    <span className="tabular-nums">{formatDateIST(latestPayment.createdAt)}</span>
                  </p>
                  <p className="text-caption text-text-muted break-all tabular-nums">
                    Order ID: {latestPayment.razorpayOrderId || '—'}
                  </p>
                </div>
              ) : (
                <EmptyState
                  icon={<CreditCard className="h-6 w-6 text-text-muted" />}
                  title="No Payments Yet"
                  description="Your verified Razorpay payment transactions and downloadable receipts will appear here after your first purchase."
                />
              )}
            </Card>

            <Card padding="md" className="space-y-3">
              <h2 className="font-display text-headline-sm text-text-primary">Member Account</h2>
              <div className="space-y-2 text-body-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted">Name</span>
                  <span className="text-text-primary font-medium truncate">{user?.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted">Email</span>
                  <span className="text-text-primary truncate">{user?.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted">Joined</span>
                  <span className="text-text-primary tabular-nums">{formatDateIST(user?.createdAt)}</span>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-2.5">
                <Link to="/dashboard/profile" className="flex-1">
                  <Button variant="secondary" size="sm" fullWidth>
                    Edit Profile
                  </Button>
                </Link>
                <Link to="/dashboard/security" className="flex-1">
                  <Button variant="ghost" size="sm" fullWidth>
                    Settings
                  </Button>
                </Link>
              </div>
            </Card>
          </ScrollReveal>
        </div>
      </div>
    </MemberDashboardLayout>
  );
}
