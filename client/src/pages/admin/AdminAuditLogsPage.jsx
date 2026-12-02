import { useState } from 'react';
import { Activity, Download } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FilterBar from '../../components/admin/FilterBar';
import Pagination from '../../components/admin/Pagination';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatDateTimeIST } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/cloudinaryUpload';

const TARGET_FILTERS = [
  { value: '', label: 'All Entities' },
  { value: 'MembershipPlan', label: 'Plans' },
  { value: 'User', label: 'Users' },
  { value: 'Trainer', label: 'Trainers' },
  { value: 'Gallery', label: 'Gallery' },
  { value: 'ContactMessage', label: 'Messages' },
  { value: 'WebsiteSettings', label: 'Settings' },
  { value: 'Payment', label: 'Payments' },
];

export default function AdminAuditLogsPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const logsQuery = useAsyncData(
    () =>
      adminService.getAuditLogs({
        page,
        limit: 15,
        search: search || undefined,
        targetType: targetType || undefined,
      }),
    null,
    [page, search, targetType]
  );

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportAuditLogsCsv({
        targetType: targetType || undefined,
      });
      triggerBlobDownload(blob, 'aura-gym-audit-logs.csv');
      showToast({ title: 'Audit Logs Exported', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.message || 'Unable to export logs.', variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const logs = Array.isArray(logsQuery.data?.logs) ? logsQuery.data.logs : [];
  const totalPages = logsQuery.data?.totalPages || 1;

  return (
    <AdminDashboardLayout>
      <SeoHead title="Admin Activity Logs" description="Audit trail of administrative actions" path="/admin/audit-logs" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Security & Governance"
          title="Admin Activity Logs"
          subtitle="Immutable MongoDB audit trail covering plan updates, user status changes, media edits, refunds, and settings updates."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Activity Logs' }]}
          actions={
            <Button
              variant="secondary"
              size="sm"
              loading={exporting}
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
          }
        />

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search action, target type, or ID..."
          chips={TARGET_FILTERS}
          activeChip={targetType}
          onChipChange={(val) => {
            setTargetType(val);
            setPage(1);
          }}
          onReset={
            search || targetType
              ? () => {
                  setSearch('');
                  setTargetType('');
                  setPage(1);
                }
              : null
          }
        />

        {logsQuery.error ? (
          <ErrorState title="Unable to Load Audit Logs" message={logsQuery.error} onRetry={logsQuery.reload} />
        ) : logsQuery.loading ? (
          <Skeleton className="h-80 w-full" variant="card" />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-7 w-7 text-text-muted" />}
            title="No Audit Activity Recorded"
            description="Sensitive administrative mutations and payment reconciliation events will appear here."
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-secondary text-label-sm uppercase tracking-wider text-text-muted">
                    <th className="py-3.5 px-4">Timestamp (IST)</th>
                    <th className="py-3.5 px-4">Actor</th>
                    <th className="py-3.5 px-4">Action</th>
                    <th className="py-3.5 px-4">Target</th>
                    <th className="py-3.5 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider text-body-md">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-surface-elevated/60 transition-colors">
                      <td className="py-3.5 px-4 text-caption text-text-secondary whitespace-nowrap tabular-nums">
                        {formatDateTimeIST(log.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-text-primary font-medium">{log.actorId?.name || 'System / User'}</p>
                        {log.actorId?.email && <p className="text-caption text-text-muted">{log.actorId.email}</p>}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="neutral">{log.action}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-caption text-text-secondary">
                        <span className="text-text-primary">{log.targetType}</span>
                        {log.targetId && <p className="font-mono text-text-muted truncate max-w-[180px]">{log.targetId}</p>}
                      </td>
                      <td className="py-3.5 px-4 text-caption text-text-secondary max-w-xs truncate">
                        {log.changes ? JSON.stringify(log.changes) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-border-divider">
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          </Card>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
