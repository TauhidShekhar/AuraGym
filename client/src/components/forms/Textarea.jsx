import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const Textarea = forwardRef(({ error = false, rows = 4, className = '', ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={Boolean(error) || undefined}
      className={cn(
        'w-full rounded bg-canvas border px-3.5 py-2.5 text-body-md text-text-primary placeholder:text-text-muted transition-all duration-fast focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed resize-y',
        error
          ? 'border-status-error focus:border-status-error focus:ring-2 focus:ring-status-error/20'
          : 'border-border-subtle focus:border-accent focus:ring-2 focus:ring-accent/20',
        className
      )}
      {...props}
    />
  );
});

Textarea.displayName = 'Textarea';
export default Textarea;
