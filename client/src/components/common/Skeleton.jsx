import { cn } from '../../utils/cn';

export default function Skeleton({ className = '', variant = 'rect' }) {
  const variantClasses = {
    rect: 'rounded',
    card: 'rounded-lg',
    circle: 'rounded-full',
    text: 'h-4 rounded',
  };

  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-surface-elevated border border-border-divider/60',
        variantClasses[variant] || variantClasses.rect,
        className
      )}
    />
  );
}
