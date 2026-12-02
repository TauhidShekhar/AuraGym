import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

const Select = forwardRef(({ error = false, options = [], placeholder = '', children, className = '', ...props }, ref) => {
  return (
    <div className="relative w-full">
      <select
        ref={ref}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          'h-11 w-full appearance-none rounded bg-canvas border pl-3.5 pr-10 text-body-md text-text-primary transition-all duration-fast focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-status-error focus:border-status-error focus:ring-2 focus:ring-status-error/20'
            : 'border-border-subtle focus:border-accent focus:ring-2 focus:ring-accent/20',
          className
        )}
        {...props}
      >
        {placeholder && (
          <option value="" className="bg-surface-card text-text-muted">
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-surface-card text-text-primary">
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
