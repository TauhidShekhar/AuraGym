import { BarChart3 } from 'lucide-react';
import Card from '../common/Card';
import EmptyState from '../common/EmptyState';
import Skeleton from '../common/Skeleton';
import { formatCurrencyINR } from '../../utils/formatters';

export default function RevenueChart({ data = [], loading = false }) {
  const items = Array.isArray(data) ? data : [];
  const maxRevenue = Math.max(...items.map((item) => Number(item.revenue || 0)), 1);

  return (
    <Card padding="lg" hover className="flex flex-col justify-between h-full">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-label-sm uppercase tracking-widest text-accent font-bold">Financial Telemetry</span>
          <h2 className="mt-1 font-display text-headline-sm text-text-primary">Monthly Revenue</h2>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-52 w-full" variant="card" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6 text-text-muted" />}
          title="Revenue Data Unavailable"
          description="No verified Razorpay revenue transactions recorded yet."
        />
      ) : (
        <div className="overflow-x-auto pb-1">
          <div
            className="flex items-end justify-between gap-2 sm:gap-3 h-52 pt-4"
            style={{ minWidth: items.length > 5 ? `${items.length * 56}px` : undefined }}
          >
            {items.map((item) => {
              const pct = Math.max(8, Math.round((Number(item.revenue || 0) / maxRevenue) * 100));
              return (
                <div key={item.label} className="group/bar flex-1 flex flex-col items-center gap-2 h-full justify-end min-w-0">
                  <span className="text-[11px] text-text-secondary tabular-nums truncate max-w-full group-hover/bar:text-text-primary transition-colors">
                    {formatCurrencyINR(Number(item.revenue || 0))}
                  </span>
                  <div className="w-full max-w-[44px] h-full flex items-end bg-surface-secondary/80 rounded-t-md overflow-hidden border border-white/[0.04]">
                    <div
                      className="w-full bg-gradient-to-t from-accent/75 to-accent-hover rounded-t-md shadow-[0_0_16px_rgba(229,57,53,0.28)] transition-all duration-slow group-hover/bar:brightness-110"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-label-sm text-text-muted uppercase truncate max-w-full">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
