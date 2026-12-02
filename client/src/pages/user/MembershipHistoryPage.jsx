import { useNavigate } from 'react-router-dom';
import { History } from 'lucide-react';
import MemberDashboardLayout from '../../layouts/MemberDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import ErrorState from '../../components/common/ErrorState';
import DataTable from '../../components/admin/DataTable';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import { memberService } from '../../services/memberService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR, formatDateIST } from '../../utils/formatters';

export default function MembershipHistoryPage() {
  const navigate = useNavigate();
  const historyQuery = useAsyncData(memberService.getMembershipHistory, []);
  const records = Array.isArray(historyQuery.data) ? historyQuery.data : [];

  const columns = [
    {
      key: 'plan',
      label: 'Plan',
      render: (row) => (
        <div>
          <p className="font-semibold text-text-primary">{row.planSnapshot?.name || 'Membership Plan'}</p>
          <p className="text-caption text-text-muted tabular-nums">{row.membershipId || '—'}</p>
        </div>
      ),
    },
    {
      key: 'duration',
      label: 'Duration',
      render: (row) => (
        <span className="tabular-nums">
          {row.planSnapshot?.durationMonths ? `${row.planSnapshot.durationMonths} Month(s)` : '—'}
        </span>
      ),
    },
    {
      key: 'startDate',
      label: 'Start Date',
      render: (row) => <span className="tabular-nums">{formatDateIST(row.startDate)}</span>,
    },
    {
      key: 'endDate',
      label: 'End Date',
      render: (row) => <span className="tabular-nums">{formatDateIST(row.endDate)}</span>,
    },
    {
      key: 'amountPaid',
      label: 'Amount Paid',
      render: (row) => <span className="font-semibold tabular-nums">{formatCurrencyINR(row.amountPaid)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <MembershipStatusBadge status={row.status} />
          {row.isQueued && <span className="text-caption text-text-muted">(Queued Renewal)</span>}
        </div>
      ),
    },
  ];

  return (
    <MemberDashboardLayout>
      <SeoHead
        title="Membership History"
        description="Archive of previous and upcoming Aura Gym memberships"
        path="/dashboard/history"
        noIndex
      />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Membership Archive"
          title="Membership History"
          subtitle="All completed, active, pending, and cancelled membership terms are preserved here."
          breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Membership History' }]}
        />

        {historyQuery.error ? (
          <ErrorState
            title="Unable to Load Membership History"
            message={historyQuery.error}
            onRetry={historyQuery.reload}
          />
        ) : (
          <DataTable
            columns={columns}
            data={records}
            keyField="membershipId"
            loading={historyQuery.loading}
            emptyTitle="No Membership History Yet"
            emptyDescription="Your previous and active membership terms will appear here once you enroll in a plan."
            emptyActionLabel="Explore Plans"
            onEmptyAction={() => navigate('/plans')}
            mobileCardRenderer={(row) => (
              <Card padding="sm" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-text-primary">{row.planSnapshot?.name || 'Membership Plan'}</p>
                    <p className="text-caption text-text-muted tabular-nums">{row.membershipId || '—'}</p>
                  </div>
                  <MembershipStatusBadge status={row.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-divider text-caption">
                  <div>
                    <span className="text-text-muted">Start:</span>{' '}
                    <span className="text-text-primary tabular-nums">{formatDateIST(row.startDate)}</span>
                  </div>
                  <div>
                    <span className="text-text-muted">End:</span>{' '}
                    <span className="text-text-primary tabular-nums">{formatDateIST(row.endDate)}</span>
                  </div>
                  <div>
                    <span className="text-text-muted">Amount:</span>{' '}
                    <span className="text-text-primary font-semibold tabular-nums">
                      {formatCurrencyINR(row.amountPaid)}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-text-secondary">
                    <History className="h-3.5 w-3.5" />
                    <span>{row.planSnapshot?.durationMonths || '—'} Mo</span>
                  </div>
                </div>
              </Card>
            )}
          />
        )}
      </div>
    </MemberDashboardLayout>
  );
}
