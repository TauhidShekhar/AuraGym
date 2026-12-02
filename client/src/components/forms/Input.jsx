import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const Input = forwardRef(
  ({ error = false, leftIcon = null, rightElement = null, className = '', wrapperClassName = '', ...props }, ref) => {
    return (
      <div className={cn('relative flex items-center w-full', wrapperClassName)}>
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 flex items-center text-text-muted">{leftIcon}</span>
        )}
        <input
          ref={ref}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            'h-11 w-full rounded bg-canvas border px-3.5 text-body-md text-text-primary placeholder:text-text-muted transition-all duration-fast focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
            leftIcon && 'pl-10',
            rightElement && 'pr-11',
            error
              ? 'border-status-error focus:border-status-error focus:ring-2 focus:ring-status-error/20'
              : 'border-border-subtle focus:border-accent focus:ring-2 focus:ring-accent/20',
            className
          )}
          {...props}
        />
        {rightElement && <div className="absolute right-2 flex items-center">{rightElement}</div>}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
