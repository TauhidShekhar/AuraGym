import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZE_MAP = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
};

export default function Spinner({ size = 'md', label = 'Loading...', className = '' }) {
  return (
    <span role="status" aria-label={label} className={cn('inline-flex items-center justify-center', className)}>
      <Loader2 className={cn('animate-spin text-accent', SIZE_MAP[size] || SIZE_MAP.md)} />
      <span className="sr-only">{label}</span>
    </span>
  );
}
