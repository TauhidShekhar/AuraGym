import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  ghost: 'bg-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary border border-transparent',
  surface: 'bg-surface-card text-text-secondary hover:bg-surface-elevated hover:text-text-primary border border-border-subtle',
  primary: 'bg-accent text-white hover:bg-accent-hover shadow-button-glow border border-transparent',
  danger: 'bg-surface-elevated text-status-error border border-status-error/50 hover:bg-status-error hover:text-white',
};

const SIZE_CLASSES = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-12 w-12',
};

const IconButton = forwardRef(
  ({ icon, label, variant = 'surface', size = 'md', type = 'button', className = '', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          'inline-flex items-center justify-center rounded transition-all duration-fast active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50 disabled:cursor-not-allowed shrink-0',
          VARIANT_CLASSES[variant] || VARIANT_CLASSES.surface,
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
          className
        )}
        {...props}
      >
        {icon}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
export default IconButton;
