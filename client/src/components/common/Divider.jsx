import { cn } from '../../utils/cn';

export default function Divider({ label = '', orientation = 'horizontal', className = '' }) {
  if (orientation === 'vertical') {
    return <div className={cn('w-px self-stretch bg-border-divider', className)} role="separator" />;
  }

  if (label) {
    return (
      <div className={cn('relative flex items-center py-2', className)} role="separator">
        <div className="flex-grow border-t border-border-divider" />
        <span className="mx-3 shrink-0 text-label-sm uppercase tracking-widest text-text-muted">{label}</span>
        <div className="flex-grow border-t border-border-divider" />
      </div>
    );
  }

  return <hr className={cn('border-0 border-t border-border-divider', className)} />;
}
