import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function FormError({ message = '', id, className = '' }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={cn('mt-1.5 flex items-center gap-1.5 text-caption text-status-error', className)}>
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
