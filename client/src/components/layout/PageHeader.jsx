import { cn } from '../../utils/cn';
import Breadcrumbs from './Breadcrumbs';

export default function PageHeader({
  eyebrow = '',
  title,
  subtitle = '',
  breadcrumbs = [],
  actions = null,
  className = '',
}) {
  return (
    <div className={cn('flex flex-col gap-4 pb-6 border-b border-border-divider', className)}>
      {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <div className="mb-1.5 inline-flex items-center gap-2 text-label-sm uppercase tracking-widest text-accent font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>{eyebrow}</span>
            </div>
          )}
          <h1 className="font-display text-headline-md md:text-headline-lg text-text-primary tracking-tight break-words">
            {title}
          </h1>
          {subtitle && <p className="mt-1.5 text-body-md text-text-secondary max-w-2xl">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
