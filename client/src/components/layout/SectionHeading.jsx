import { cn } from '../../utils/cn';

export default function SectionHeading({
  eyebrow = '',
  title,
  subtitle = '',
  align = 'left',
  action = null,
  className = '',
}) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        isCentered ? 'items-center text-center mx-auto max-w-2xl' : 'md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className={cn(isCentered ? 'flex flex-col items-center' : 'max-w-2xl')}>
        {eyebrow && (
          <div className="mb-2.5 inline-flex items-center gap-2 text-label-sm uppercase tracking-widest text-accent font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-crimson-glow" />
            <span>{eyebrow}</span>
          </div>
        )}
        <h2 className="font-display text-headline-md md:text-headline-lg font-extrabold text-text-primary tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="mt-2.5 text-body-md md:text-body-lg text-text-secondary leading-relaxed">{subtitle}</p>}
      </div>
      {action && !isCentered && <div className="shrink-0">{action}</div>}
    </div>
  );
}
