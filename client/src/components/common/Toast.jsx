import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANT_CONFIG = {
  info: {
    classes: 'bg-surface-elevated border-border-subtle text-text-primary',
    iconColor: 'text-text-secondary',
    Icon: Info,
  },
  success: {
    classes: 'bg-status-success/10 border-status-success/35 text-text-primary',
    iconColor: 'text-status-success',
    Icon: CheckCircle2,
  },
  warning: {
    classes: 'bg-status-warning/10 border-status-warning/35 text-text-primary',
    iconColor: 'text-status-warning',
    Icon: AlertTriangle,
  },
  error: {
    classes: 'bg-status-error/10 border-status-error/40 text-text-primary',
    iconColor: 'text-status-error',
    Icon: AlertCircle,
  },
};

export default function Toast({ id, title, message, variant = 'info', onDismiss }) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const { Icon } = config;

  return (
    <div
      role="alert"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border p-4 shadow-elevated backdrop-blur-md transition-all duration-base',
        config.classes
      )}
    >
      <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', config.iconColor)} />
      <div className="flex-1 min-w-0">
        {title && <p className="text-label-md font-semibold text-text-primary">{title}</p>}
        {message && <p className={cn('text-body-md text-text-secondary', title && 'mt-0.5')}>{message}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={() => onDismiss(id)}
          aria-label="Dismiss notification"
          className="rounded p-1 text-text-muted hover:bg-surface-overlay hover:text-text-primary transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
