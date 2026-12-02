import { useState } from 'react';
import { cn } from '../../utils/cn';

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

function getInitials(name = '') {
  const clean = name.replace(/\([^)]*\)/g, '').trim();
  const parts = clean.split(/\s+/).filter((p) => /^[a-zA-Z0-9]/.test(p));
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Avatar({ src, alt = '', name = '', size = 'md', ring = false, className = '' }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-full bg-surface-elevated border border-border-subtle overflow-hidden font-display font-bold text-text-primary shrink-0 select-none',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        ring && 'ring-2 ring-accent/60',
        className
      )}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name || alt)}</span>
      )}
    </div>
  );
}
