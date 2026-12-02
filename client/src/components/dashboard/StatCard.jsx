import { createElement, isValidElement } from 'react';
import Card from '../common/Card';
import { AnimatedCounter } from '../motion/MotionPrimitives';
import { cn } from '../../utils/cn';

const TREND_COLORS = {
  positive: 'text-status-success',
  negative: 'text-status-error',
  warning: 'text-status-warning',
  neutral: 'text-text-secondary',
};

export default function StatCard({
  label,
  value,
  subtext = '',
  trend = '',
  trendType = 'neutral',
  icon = null,
  highlight = false,
  animate = true,
  className = '',
}) {
  const isPureNumber = animate && typeof value === 'number' && Number.isFinite(value);

  return (
    <Card
      variant={highlight ? 'highlighted' : 'default'}
      padding="md"
      hover
      className={cn('min-w-0 group', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-label-sm uppercase tracking-wider text-text-secondary font-bold truncate">
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
              highlight
                ? 'bg-accent/15 border-accent/35 text-accent'
                : 'bg-surface-elevated border-border-divider text-text-secondary group-hover:border-white/15 group-hover:text-text-primary'
            )}
          >
            {isValidElement(icon)
              ? icon
              : typeof icon === 'function' || (icon && typeof icon === 'object')
                ? createElement(icon, { className: 'h-4 w-4' })
                : icon}
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-2xl sm:text-3xl xl:text-[1.6rem] 2xl:text-3xl leading-tight font-extrabold text-text-primary tabular-nums tracking-tight break-words">
        {isPureNumber ? <AnimatedCounter value={value} /> : value}
      </p>

      {(trend || subtext) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption">
          {trend && (
            <span className={cn('font-semibold tabular-nums', TREND_COLORS[trendType] || TREND_COLORS.neutral)}>
              {trend}
            </span>
          )}
          {subtext && <span className="text-text-muted">{subtext}</span>}
        </div>
      )}
    </Card>
  );
}
