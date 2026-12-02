import { Calendar, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
import Card from '../common/Card';
import Button from '../common/Button';
import MembershipStatusBadge from './MembershipStatusBadge';
import { Tilt3DCard } from '../motion/MotionPrimitives';

export default function MembershipSummaryCard({
  membershipId = 'MEM-2026-001',
  planName = 'Six Month Pass',
  status = 'Active',
  startDate = '—',
  endDate = '—',
  remainingDays = 0,
  totalDays = 180,
  amountPaid = 4999,
  onRenew = null,
  onViewDetails = null,
  className = '',
}) {
  const safeTotal = Math.max(1, totalDays || 1);
  const progress = Math.min(100, Math.max(0, Math.round((remainingDays / safeTotal) * 100)));
  const isActive = status === 'Active';

  return (
    <Tilt3DCard
      maxTilt={3.5}
      scale={1.008}
      glowColor={isActive ? 'rgba(229, 57, 53, 0.16)' : 'rgba(255, 255, 255, 0.06)'}
      className="rounded-xl"
    >
      <Card
        variant={isActive ? 'highlighted' : 'default'}
        className={className}
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-label-sm uppercase tracking-widest text-text-muted font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" />
              <span>
                Membership Pass • <span className="text-text-secondary tabular-nums">{membershipId}</span>
              </span>
            </div>
            <h3 className="mt-1.5 font-display text-headline-md text-text-primary">{planName}</h3>
          </div>
          <MembershipStatusBadge status={status} />
        </div>

        <div className="relative mt-5 grid grid-cols-1 xs:grid-cols-3 gap-4 pt-4 border-t border-border-divider">
          <div>
            <p className="text-label-sm uppercase tracking-wider text-text-muted">Start Date</p>
            <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
              <Calendar className="h-4 w-4 text-accent shrink-0" />
              <span>{startDate}</span>
            </p>
          </div>
          <div>
            <p className="text-label-sm uppercase tracking-wider text-text-muted">Expiry Date</p>
            <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
              <Calendar className="h-4 w-4 text-text-secondary shrink-0" />
              <span>{endDate}</span>
            </p>
          </div>
          <div>
            <p className="text-label-sm uppercase tracking-wider text-text-muted">Amount Paid</p>
            <p className="mt-1 flex items-center gap-1.5 text-body-md font-semibold text-text-primary tabular-nums">
              <CreditCard className="h-4 w-4 text-status-success shrink-0" />
              <span>₹{Number(amountPaid || 0).toLocaleString('en-IN')}</span>
            </p>
          </div>
        </div>

        <div className="relative mt-5">
          <div className="flex items-center justify-between text-caption mb-1.5">
            <span className="text-text-secondary">Remaining Validity</span>
            <span className="font-semibold text-text-primary tabular-nums">{remainingDays} days left</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-surface-elevated overflow-hidden p-0.5 border border-white/[0.04]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hover transition-all duration-slow"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {(onRenew || onViewDetails) && (
          <div className="relative mt-5 pt-4 border-t border-border-divider flex flex-wrap items-center gap-3">
            {onRenew && (
              <Button variant="primary" size="sm" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRenew}>
                Renew Membership
              </Button>
            )}
            {onViewDetails && (
              <Button variant="secondary" size="sm" onClick={onViewDetails}>
                View Details
              </Button>
            )}
          </div>
        )}
      </Card>
    </Tilt3DCard>
  );
}
