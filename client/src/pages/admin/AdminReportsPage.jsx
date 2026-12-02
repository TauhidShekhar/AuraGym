import { useState } from 'react';
import {
  Activity,
  BarChart3,
  CreditCard,
  Download,
  Layers,
  MessageSquare,
  Printer,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import Input from '../../components/forms/Input';
import FormField from '../../components/forms/FormField';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyINR } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/cloudinaryUpload';
import { cn } from '../../utils/cn';

const RANGE_OPTIONS = [
  { id: 'all', label: 'All Time' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'ytd', label: 'Year to Date' },
];

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exportingKey, setExportingKey] = useState('');

  const reportsQuery = useAsyncData(
    () =>
      adminService.getReports({
        range: startDate || endDate ? undefined : range,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    null,
    [range, startDate, endDate]
  );

  const handleExport = async (key, fn, filename) => {
    setExportingKey(key);
    try {
      const blob = await fn();
      triggerBlobDownload(blob, filename);
      showToast(`${filename} downloaded.`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'CSV export failed.', 'error');
    } finally {
      setExportingKey('');
    }
  };

  const data = reportsQuery.data || {};
  const revenueByPlan = Array.isArray(data.revenueByPlan) ? data.revenueByPlan : [];
  const membershipByStatus = Array.isArray(data.membershipByStatus) ? data.membershipByStatus : [];
  const paymentsByStatus = Array.isArray(data.paymentsByStatus) ? data.paymentsByStatus : [];
  const inquiriesByStatus = Array.isArray(data.inquiriesByStatus) ? data.inquiriesByStatus : [];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Reports & CSV Exports" description="Operational analytics and downloadable CSV reports" path="/admin/reports" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Business Intelligence"
          title="Reports & CSV Exports"
          subtitle="Filter operational metrics across revenue, plans, memberships, CRM leads, and download CSV datasets cleanly."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Reports & Exports' }]}
          actions={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print Summary
            </Button>
          }
        />

        {/* Filter Controls */}
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {RANGE_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setRange(item.id);
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-caption font-semibold transition-colors',
                    !startDate && !endDate && range === item.id
                      ? 'bg-accent text-white'
                      : 'bg-surface-secondary text-text-secondary hover:text-text-primary'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <FormField label="Custom From" id="report-from" className="w-40">
                <Input
                  id="report-from"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </FormField>
              <FormField label="Custom To" id="report-to" className="w-40">
                <Input
                  id="report-to"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </FormField>
            </div>
          </div>
        </Card>

        {/* Export Center */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 text-text-primary">
            <Download className="h-4 w-4 text-accent" />
            <h2 className="font-display text-headline-sm">1-Click CSV Export Center</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Button
              variant="secondary"
              loading={exportingKey === 'users'}
              leftIcon={<Users className="h-4 w-4" />}
              onClick={() => handleExport('users', () => adminService.exportUsersCsv(), 'aura-gym-members.csv')}
            >
              Members CSV
            </Button>
            <Button
              variant="secondary"
              loading={exportingKey === 'memberships'}
              leftIcon={<ShieldCheck className="h-4 w-4" />}
              onClick={() => handleExport('memberships', () => adminService.exportMembershipsCsv(), 'aura-gym-memberships.csv')}
            >
              Memberships CSV
            </Button>
            <Button
              variant="secondary"
              loading={exportingKey === 'payments'}
              leftIcon={<CreditCard className="h-4 w-4" />}
              onClick={() =>
                handleExport(
                  'payments',
                  () => adminService.exportPaymentsCsv({ startDate: startDate || undefined, endDate: endDate || undefined }),
                  'aura-gym-payments.csv'
                )
              }
            >
              Payments CSV
            </Button>
            <Button
              variant="secondary"
              loading={exportingKey === 'messages'}
              leftIcon={<MessageSquare className="h-4 w-4" />}
              onClick={() => handleExport('messages', () => adminService.exportMessagesCsv(), 'aura-gym-inquiries.csv')}
            >
              Inquiries CSV
            </Button>
            <Button
              variant="secondary"
              loading={exportingKey === 'audit'}
              leftIcon={<Activity className="h-4 w-4" />}
              onClick={() => handleExport('audit', () => adminService.exportAuditLogsCsv(), 'aura-gym-audit-logs.csv')}
            >
              Audit Logs CSV
            </Button>
          </div>
        </Card>

        {reportsQuery.error ? (
          <ErrorState title="Unable to Load Reports" message={reportsQuery.error} onRetry={reportsQuery.reload} />
        ) : reportsQuery.loading ? (
          <Skeleton className="h-64 w-full" variant="card" />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Paid Revenue (Filtered)"
                value={formatCurrencyINR(data.totalPaidRevenue || 0)}
                subtext={`${data.paidTransactionCount || 0} successful transactions`}
                highlight
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <StatCard
                label="Member Registrations"
                value={data.memberRegistrations ?? 0}
                subtext="New member signups in range"
                icon={<Users className="h-4 w-4" />}
              />
              <StatCard
                label="Active Trainers"
                value={`${data.trainers?.active ?? 0} / ${data.trainers?.total ?? 0}`}
                subtext="Visible on public trainers page"
                icon={<UserCheck className="h-4 w-4" />}
              />
              <StatCard
                label="Configured Plans"
                value={Array.isArray(data.plans) ? data.plans.length : 0}
                subtext="Total plans in database"
                icon={<Layers className="h-4 w-4" />}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center gap-2 text-text-primary">
                  <BarChart3 className="h-4 w-4 text-accent" />
                  <h3 className="font-display text-headline-sm">Revenue by Membership Plan</h3>
                </div>
                {revenueByPlan.length === 0 ? (
                  <p className="text-caption text-text-muted">No paid transactions in selected window.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {revenueByPlan.map((row) => (
                      <div key={row.plan} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-text-primary">{row.plan}</p>
                          <p className="text-caption text-text-muted">{row.transactions} transactions</p>
                        </div>
                        <span className="font-bold text-text-primary tabular-nums">
                          {formatCurrencyINR(row.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">Membership Lifecycle Breakdown</h3>
                {membershipByStatus.length === 0 ? (
                  <p className="text-caption text-text-muted">No memberships recorded in selected window.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {membershipByStatus.map((row) => (
                      <div key={row.status} className="py-3 flex items-center justify-between gap-3">
                        <Badge variant="neutral">{row.status}</Badge>
                        <div className="text-right">
                          <p className="font-semibold text-text-primary tabular-nums">{row.count} records</p>
                          <p className="text-caption text-text-muted tabular-nums">{formatCurrencyINR(row.amount)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">Payment Status Breakdown</h3>
                {paymentsByStatus.length === 0 ? (
                  <p className="text-caption text-text-muted">No payments in selected window.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {paymentsByStatus.map((row) => (
                      <div key={row.status} className="py-3 flex items-center justify-between gap-3">
                        <span className="font-medium text-text-primary">{row.status}</span>
                        <span className="text-text-secondary tabular-nums">
                          {row.count} ({formatCurrencyINR(row.amount)})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="space-y-4">
                <h3 className="font-display text-headline-sm text-text-primary">CRM Inquiries Breakdown</h3>
                {inquiriesByStatus.length === 0 ? (
                  <p className="text-caption text-text-muted">No form submissions in selected window.</p>
                ) : (
                  <div className="divide-y divide-border-divider">
                    {inquiriesByStatus.map((row) => (
                      <div key={row.status} className="py-3 flex items-center justify-between gap-3">
                        <Badge variant="info">{row.status}</Badge>
                        <span className="font-semibold text-text-primary tabular-nums">{row.count} submissions</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
