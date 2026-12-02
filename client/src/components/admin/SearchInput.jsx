import { Search, X } from 'lucide-react';
import Input from '../forms/Input';
import { cn } from '../../utils/cn';

export default function SearchInput({
  value = '',
  onChange = () => {},
  placeholder = 'Search...',
  className = '',
  ...props
}) {
  return (
    <Input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      leftIcon={<Search className="h-4 w-4" />}
      wrapperClassName={cn('w-full', className)}
      rightElement={
        value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange('')}
            className="flex h-7 w-7 items-center justify-center rounded text-text-muted hover:bg-surface-elevated hover:text-text-primary transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null
      }
      {...props}
    />
  );
}
