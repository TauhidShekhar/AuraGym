import { PieChart } from 'lucide-react';
import Card from '../common/Card';
import EmptyState from '../common/EmptyState';
import Skeleton from '../common/Skeleton';

const STATUS_BARS = [
  { key: 'Active', label: 'Active', color: 'bg-status-success' },
  { key: 'Pending', label: 'Pending', color: 'bg-status-warning' },
  { key: 'Expired', label: 'Expired', color: 'bg-status-error' },
  { key: 'Cancelled', label: 'Cancelled', color: 'bg-text-muted' },
];

export default function MembershipStatusChart({ counts = null, loading = false }) {
  const hasCounts =
    counts && STATUS_BARS.some((s) => typeof counts[s.key] === 'number' && counts[s.key] > 0);
  const total = hasCounts
    ? STATUS_BARS.reduce((sum, s) => sum + Number(counts[s.key] || 0), 0)
    : 0;

  return (
    <Card padding="lg" hover className="flex flex-col justify-between h-full">
      <div className="mb-5">
        <span className="text-label-sm uppercase tracking-widest text-accent font-bold">Status Breakdown</span>
        <h2 className="mt-1 font-display text-headline-sm text-text-primary">Membership Status Chart</h2>
      </div>

      {loading ? (
        <Skeleton className="h-52 w-full" variant="card" />
      ) : !hasCounts ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6 text-text-muted" />}
          title="Status Distribution Unavailable"
          description="No membership records exist in the database yet."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-secondary border border-white/[0.04]">
            {STATUS_BARS.map((bar) => {
              const count = Number(counts[bar.key] || 0);
              const pct = total > 0 ? (count / total) * 100 : 0;
              if (pct <= 0) return null;
              return (
                <div
                  key={bar.key}
                  className={`${bar.color} h-full transition-all duration-slow`}
                  style={{ width: `${pct}%` }}
                />
              );
            })}
          </div>

          {STATUS_BARS.map((bar) => {
            const count = Number(counts[bar.key] || 0);
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={bar.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-text-secondary">{bar.label}</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    {count} <span className="text-caption text-text-muted">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-surface-secondary overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-slow ${bar.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
