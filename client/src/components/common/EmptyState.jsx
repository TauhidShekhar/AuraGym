import { Inbox } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';

export default function EmptyState({
  icon = <Inbox className="h-7 w-7 text-text-muted" />,
  title = 'No records found',
  description = 'There is nothing to display right now.',
  actionLabel = '',
  onAction = null,
  className = '',
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-border-subtle bg-surface-card/60 px-6 py-12 text-center',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-elevated border border-border-subtle mb-4">
        {icon}
      </div>
      <h3 className="font-display text-headline-sm text-text-primary">{title}</h3>
      <p className="mt-2 max-w-md text-body-md text-text-secondary">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
