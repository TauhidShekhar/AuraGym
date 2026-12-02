import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANT_MAP = {
  info: {
    container: 'bg-surface-elevated border-border-subtle',
    icon: 'text-text-secondary',
    Icon: Info,
  },
  success: {
    container: 'bg-status-success/10 border-status-success/35',
    icon: 'text-status-success',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-status-warning/10 border-status-warning/35',
    icon: 'text-status-warning',
    Icon: AlertTriangle,
  },
  error: {
    container: 'bg-status-error/10 border-status-error/40',
    icon: 'text-status-error',
    Icon: AlertCircle,
  },
};

export default function Alert({
  variant = 'info',
  title = '',
  message = '',
  children,
  action = null,
  onDismiss = null,
  className = '',
}) {
  const cfg = VARIANT_MAP[variant] || VARIANT_MAP.info;
  const { Icon } = cfg;

  return (
    <div
      role="alert"
      className={cn('flex items-start gap-3 rounded-lg border p-4', cfg.container, className)}
    >
      <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', cfg.icon)} />
      <div className="flex-1 min-w-0">
        {title && <h4 className="font-sans text-title-md text-text-primary">{title}</h4>}
        {message && <p className={cn('text-body-md text-text-secondary', title && 'mt-1')}>{message}</p>}
        {children}
        {action && <div className="mt-3">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close alert"
          className="rounded p-1 text-text-muted hover:bg-surface-overlay hover:text-text-primary transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
