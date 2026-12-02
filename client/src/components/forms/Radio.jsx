import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const Radio = forwardRef(({ id, name, value, label = '', description = '', checked, defaultChecked, onChange, className = '', ...props }, ref) => {
  return (
    <label
      htmlFor={id}
      className={cn('inline-flex items-start gap-3 cursor-pointer select-none group', className)}
    >
      <span className="relative flex h-[18px] w-[18px] shrink-0 mt-0.5">
        <input
          ref={ref}
          id={id}
          name={name}
          type="radio"
          value={value}
          checked={checked}
          defaultChecked={defaultChecked}
          onChange={onChange}
          className="peer sr-only"
          {...props}
        />
        <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] border-border-subtle bg-canvas transition-all duration-fast peer-checked:border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30 group-hover:border-text-muted" />
        <span className="pointer-events-none absolute inset-0 m-auto h-2.5 w-2.5 rounded-full bg-accent scale-0 transition-transform duration-fast peer-checked:scale-100" />
      </span>
      {(label || description) && (
        <span className="text-body-md text-text-secondary leading-snug">
          {label && <span className="text-text-primary font-medium">{label}</span>}
          {description && <span className="block text-caption text-text-muted mt-0.5">{description}</span>}
        </span>
      )}
    </label>
  );
});

Radio.displayName = 'Radio';
export default Radio;
