import { cn } from '../../utils/cn';
import FormError from './FormError';

export default function FormField({
  label = '',
  htmlFor,
  required = false,
  hint = '',
  topRight = null,
  error = '',
  children,
  className = '',
}) {
  return (
    <div className={cn('w-full', className)}>
      {(label || topRight) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {label && (
            <label
              htmlFor={htmlFor}
              className="text-label-sm uppercase tracking-wider text-text-secondary font-semibold"
            >
              {label}
              {required && <span className="ml-1 text-accent">*</span>}
            </label>
          )}
          {topRight && <div className="shrink-0">{topRight}</div>}
        </div>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-caption text-text-muted">{hint}</p>}
      <FormError message={error} id={htmlFor ? `${htmlFor}-error` : undefined} />
    </div>
  );
}
