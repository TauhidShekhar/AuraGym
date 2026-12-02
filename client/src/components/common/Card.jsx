import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  default: 'bg-surface-card border-border-subtle',
  secondary: 'bg-surface-secondary border-border-subtle',
  elevated: 'bg-surface-elevated border-white/10 shadow-elevated',
  glass: 'card-glass-dark border-white/10 shadow-card-3d',
  highlighted: 'bg-surface-card border-accent/70 card-crimson-sheen shadow-crimson-glow',
};

export default function Card({
  children,
  variant = 'default',
  padding = 'md',
  hover = false,
  className = '',
  ...props
}) {
  const paddingMap = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={cn(
        'relative rounded-xl border transition-all duration-base',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
        paddingMap[padding] || paddingMap.md,
        hover && 'hover:bg-surface-elevated hover:border-white/20 hover:shadow-card-3d',
        className
      )}
      {...props}
    >
      {variant === 'highlighted' && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] rounded-t-xl bg-gradient-to-r from-accent/30 via-accent to-accent/30" />
      )}
      {variant !== 'highlighted' && (
        <div className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      )}
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={cn('mb-4 flex items-start justify-between gap-4', className)}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={cn('mt-5 pt-4 border-t border-border-divider', className)}>{children}</div>;
}
