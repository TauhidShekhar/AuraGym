import { AlertOctagon, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this data. Please try again.',
  onRetry = null,
  retryLabel = 'Try Again',
  className = '',
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-status-error/35 bg-status-error/5 px-6 py-10 text-center',
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-error/15 border border-status-error/30 text-status-error mb-4">
        <AlertOctagon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-headline-sm text-text-primary">{title}</h3>
      <p className="mt-2 max-w-md text-body-md text-text-secondary">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="secondary" size="sm" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
