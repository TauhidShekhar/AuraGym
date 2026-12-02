import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-accent text-white hover:bg-accent-hover hover:-translate-y-px shadow-button-glow hover:shadow-crimson-glow border border-transparent focus-visible:ring-accent/50',
  secondary:
    'bg-surface-card/70 text-text-primary border border-border-subtle hover:bg-surface-elevated hover:border-text-secondary hover:-translate-y-px focus-visible:ring-white/30',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface-elevated hover:text-text-primary focus-visible:ring-white/30',
  destructive:
    'bg-surface-elevated text-status-error border border-status-error hover:bg-status-error hover:text-white focus-visible:ring-status-error/40',
};

const SIZE_CLASSES = {
  sm: 'min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-caption font-semibold',
  md: 'min-h-[44px] px-4 xs:px-5 py-2.5 text-label-md uppercase tracking-wider',
  lg: 'min-h-[48px] px-5 xs:px-7 py-3 text-label-md uppercase tracking-wider',
};

const Button = forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      type = 'button',
      loading = false,
      disabled = false,
      fullWidth = false,
      leftIcon = null,
      rightIcon = null,
      className = '',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded font-sans transition-all duration-fast active:scale-[0.98] focus:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 select-none max-w-full min-w-0 text-center',
          VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : leftIcon}
        <span>{children}</span>
        {!loading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
