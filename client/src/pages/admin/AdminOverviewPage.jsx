import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  CreditCard,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import RevenueChart from '../../components/admin/RevenueChart';
import MembershipStatusChart from '../../components/admin/MembershipStatusChart';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST, formatDateTimeIST } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const TIME_RANGES = [
  { id: '30d', label: 'Last 30 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'ytd', label: 'Year to Date' },
];

export default function AdminOverviewPage() {
  const [range, setRange] = useState('30d');
  const dashboardQuery = useAsyncData(() => adminService.getDashboard({ range }), null, [range]);

  const summary = dashboardQuery.data;
  const recentMembers = Array.isArray(summary?.recentMembers) ? summary.recentMembers : [];
  const recentMemberships = Array.isArray(summary?.recentMemberships) ? summary.recentMemberships : [];
  const recentPayments = Array.isArray(summary?.recentPayments) ? summary.recentPayments : [];
  const recentActivities = Array.isArray(summary?.recentActivities) ? summary.recentActivities : [];
  const monthlyRevenue = Array.isArray(summary?.monthlyRevenue) ? summary.monthlyRevenue : [];
  const statusCounts = summary?.statusCounts || null;

  const metricValue = (val) =>
    dashboardQuery.apiAvailable && typeof val === 'number' ? val : '—';

  const revenueValue =
    dashboardQuery.apiAvailable && typeof summary?.totalRevenue === 'number'
      ? formatCurrencyINR(summary.totalRevenue)
      : '—';

  const quickLinks = [
    { label: 'Members Directory', to: '/admin/members', icon: Users },
    { label: 'Reports & Exports', to: '/admin/reports', icon: BarChart3 },
    { label: 'Payment Transactions', to: '/admin/payments', icon: CreditCard },
    { label: 'Form Inquiries (CRM)', to: '/admin/messages', icon: MessageSquare },
  ];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Admin Dashboard Overview" description="Aura Gym Admin Control Center" path="/admin" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="HQ Telemetry"
          title="Aura Gym Administration"
          subtitle="Real-time member analytics, membership lifecycle overview, and Razorpay revenue tracking."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-border-subtle bg-surface-card p-1">
                {TIME_RANGES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRange(item.id)}
                    className={cn(
                      'px-3 py-1.5 rounded text-caption font-semibold transition-colors',
                      range === item.id
                        ? 'bg-surface-elevated text-text-primary'
                        : 'text-text-secondary hover:text-text-primary'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <Link to="/admin/members">
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Members
                </Button>
              </Link>
            </div>
          }
        />

        {!dashboardQuery.loading && !dashboardQuery.apiAvailable && !dashboardQuery.error && (
          <Alert
            variant="info"
            title="Admin Analytics Unavailable"
            message="Metrics, charts, and transaction tables require an active MongoDB connection."
          />
        )}

        {dashboardQuery.error && (
          <ErrorState
            title="Unable to Load Admin Analytics"
            message={dashboardQuery.error}
            onRetry={dashboardQuery.reload}
          />
        )}

        {/* 8 KPI Cards across Platform Metrics */}
        {dashboardQuery.loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
              <Skeleton key={idx} className="h-32 w-full" variant="card" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Members"
              value={metricValue(summary?.totalMembers)}
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.totalUsers ?? summary?.totalMembers ?? 0} total platform users`
                  : 'API unavailable'
              }
              icon={<Users className="h-4 w-4" />}
            />
            <StatCard
              label="Active Memberships"
              value={metricValue(summary?.activeMemberships)}
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.pendingMemberships ?? 0} pending activation`
                  : 'API unavailable'
              }
              icon={<ShieldCheck className="h-4 w-4" />}
            />
            <StatCard
              label="Total Revenue"
              value={revenueValue}
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.successfulPayments ?? 0} paid · ${summary?.failedPayments ?? 0} failed`
                  : 'API unavailable'
              }
              highlight
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatCard
              label="Pending Payments"
              value={metricValue(summary?.pendingPayments)}
              subtext={dashboardQuery.apiAvailable ? 'Created or awaiting gateway' : 'API unavailable'}
              icon={<CreditCard className="h-4 w-4" />}
            />
            <StatCard
              label="Trainers"
              value={metricValue(summary?.totalTrainers)}
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.activeTrainers ?? 0} active on public site`
                  : 'API unavailable'
              }
              icon={<UserCheck className="h-4 w-4" />}
            />
            <StatCard
              label="Gallery Photos"
              value={metricValue(summary?.totalGallery)}
              subtext={dashboardQuery.apiAvailable ? 'Facility media library' : 'API unavailable'}
              icon={<ImageIcon className="h-4 w-4" />}
            />
            <StatCard
              label="CRM Inquiries"
              value={metricValue(summary?.totalInquiries)}
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.newInquiries ?? 0} new unread leads`
                  : 'API unavailable'
              }
              icon={<MessageSquare className="h-4 w-4" />}
            />
            <StatCard
              label="Expired / Suspended"
              value={
                dashboardQuery.apiAvailable
                  ? (summary?.expiredMemberships ?? 0) + (summary?.suspendedMemberships ?? 0)
                  : '—'
              }
              subtext={
                dashboardQuery.apiAvailable
                  ? `${summary?.expiredMemberships ?? 0} expired · ${summary?.suspendedMemberships ?? 0} suspended`
                  : 'API unavailable'
              }
              icon={<Clock className="h-4 w-4" />}
            />
          </div>
        )}

        {/* Quick Actions Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-card p-4 hover:bg-surface-elevated hover:border-accent/50 hover:-translate-y-px transition-all shadow-sm hover:shadow-card-3d"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/25 text-accent">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-body-md font-semibold text-text-primary truncate">{item.label}</span>
                </div>
                <ArrowRight className="h-4 w-4 text-text-muted shrink-0" />
              </Link>
            );
          })}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <RevenueChart
              data={monthlyRevenue}
              loading={dashboardQuery.loading}
              apiAvailable={dashboardQuery.apiAvailable}
            />
          </div>
          <div className="lg:col-span-5">
            <MembershipStatusChart
              counts={statusCounts}
              loading={dashboardQuery.loading}
              apiAvailable={dashboardQuery.apiAvailable}
            />
          </div>
        </div>

        {/* Recent Registrations & Recent Payments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-headline-sm text-text-primary">Recent Registrations</h2>
              <Link to="/admin/members" className="text-caption text-accent hover:text-accent-hover">
                View All →
              </Link>
            </div>

            {dashboardQuery.loading ? (
              <Skeleton className="h-36 w-full" variant="card" />
            ) : recentMembers.length === 0 ? (
              <EmptyState
                icon={<Users className="h-6 w-6 text-text-muted" />}
                title="No Recent Registrations"
                description="Recent member accounts will appear here once GET /api/admin/dashboard is connected."
              />
            ) : (
              <div className="divide-y divide-border-divider">
                {recentMembers.map((member) => (
                  <div key={member._id || member.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">{member.name}</p>
                      <p className="text-caption text-text-muted truncate">{member.email}</p>
                    </div>
                    <span className="text-caption text-text-secondary tabular-nums shrink-0">
                      {formatDateIST(member.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-headline-sm text-text-primary">Recent Payments</h2>
              <Link to="/admin/payments" className="text-caption text-accent hover:text-accent-hover">
                View All →
              </Link>
            </div>

            {dashboardQuery.loading ? (
              <Skeleton className="h-36 w-full" variant="card" />
            ) : recentPayments.length === 0 ? (
              <EmptyState
                icon={<CreditCard className="h-6 w-6 text-text-muted" />}
                title="No Recent Payments"
                description="Verified Razorpay transactions will appear here once Payment & Admin APIs are implemented."
              />
            ) : (
              <div className="divide-y divide-border-divider">
                {recentPayments.map((payment) => (
                  <div key={payment._id || payment.razorpayOrderId} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">
                        {payment.userId?.name || 'Member'}
                      </p>
                      <p className="text-caption text-text-muted truncate">
                        {payment.planSnapshot?.name || 'Membership'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-semibold text-text-primary tabular-nums">
                        {formatCurrencyINR(payment.amount)}
                      </span>
                      <MembershipStatusBadge status={payment.paymentStatus} type="payment" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Recent Memberships & Recent Admin Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-headline-sm text-text-primary">Recent Memberships</h2>
              <Link to="/admin/memberships" className="text-caption text-accent hover:text-accent-hover">
                View All →
              </Link>
            </div>

            {dashboardQuery.loading ? (
              <Skeleton className="h-36 w-full" variant="card" />
            ) : recentMemberships.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6 text-text-muted" />}
                title="No Recent Memberships"
                description="Issued and renewed memberships will appear here."
              />
            ) : (
              <div className="divide-y divide-border-divider">
                {recentMemberships.map((ms) => (
                  <div key={ms._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">
                        {ms.userId?.name || 'Member'}
                      </p>
                      <p className="text-caption text-text-muted truncate">
                        {ms.planSnapshot?.name || 'Plan'} · Ends {formatDateIST(ms.endDate)}
                      </p>
                    </div>
                    <MembershipStatusBadge status={ms.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-headline-sm text-text-primary">Recent Admin Activity</h2>
              <Link to="/admin/audit-logs" className="text-caption text-accent hover:text-accent-hover">
                Audit Log →
              </Link>
            </div>

            {dashboardQuery.loading ? (
              <Skeleton className="h-36 w-full" variant="card" />
            ) : recentActivities.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-6 w-6 text-text-muted" />}
                title="No Recent Activity"
                description="Administrative mutations and security logs will appear here."
              />
            ) : (
              <div className="divide-y divide-border-divider">
                {recentActivities.map((act) => (
                  <div key={act._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-caption font-semibold text-text-primary truncate">
                        {act.action}
                      </p>
                      <p className="text-caption text-text-muted truncate">
                        {act.actorId?.name || 'System'} · {act.targetType}
                      </p>
                    </div>
                    <span className="text-caption text-text-muted tabular-nums shrink-0">
                      {formatDateTimeIST(act.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminDashboardLayout>
  );
}
