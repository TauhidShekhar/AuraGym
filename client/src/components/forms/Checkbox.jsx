import { forwardRef } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

const Checkbox = forwardRef(({ id, label = '', description = '', checked, defaultChecked, onChange, className = '', ...props }, ref) => {
  return (
    <label
      htmlFor={id}
      className={cn('flex w-full items-start gap-3 cursor-pointer select-none group', className)}
    >
      <span className="relative flex h-[18px] w-[18px] shrink-0 mt-0.5">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onChange}
          className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
          {...props}
        />
        <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[3px] border-[1.5px] border-border-subtle bg-canvas transition-all duration-fast peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30 group-hover:border-text-muted" />
        <Check className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
      </span>
      {(label || description) && (
        <span className="text-body-md text-text-secondary leading-snug">
          {label && <span className="text-text-primary">{label}</span>}
          {description && <span className="block text-caption text-text-muted mt-0.5">{description}</span>}
        </span>
      )}
    </label>
  );
});

Checkbox.displayName = 'Checkbox';
export default Checkbox;
