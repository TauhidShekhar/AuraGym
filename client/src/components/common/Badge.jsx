import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  neutral: 'bg-surface-elevated border-border-subtle text-text-secondary',
  accent: 'bg-accent/15 border-accent/40 text-accent-hover',
  success: 'bg-status-success/15 border-status-success/40 text-status-success',
  warning: 'bg-status-warning/15 border-status-warning/40 text-status-warning',
  error: 'bg-status-error/15 border-status-error/40 text-status-error',
  solidAccent: 'bg-accent border-accent text-white',
};

export default function Badge({
  children,
  variant = 'neutral',
  pill = true,
  dot = false,
  nowrap = true,
  className = '',
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center gap-1.5 border px-2.5 py-1 text-label-sm uppercase tracking-wider font-bold max-w-full',
        nowrap ? 'leading-none whitespace-nowrap' : 'leading-snug whitespace-normal text-center',
        pill ? 'rounded-full' : 'rounded',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />}
      {children}
    </span>
  );
}
