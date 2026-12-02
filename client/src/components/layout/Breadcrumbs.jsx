import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function Breadcrumbs({ items = [], className = '' }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn('flex flex-wrap items-center gap-1.5 text-caption', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <Fragment key={item.label + idx}>
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-text-muted shrink-0" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="text-text-secondary hover:text-text-primary transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={cn(isLast ? 'text-text-primary font-medium' : 'text-text-muted')}>{item.label}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
