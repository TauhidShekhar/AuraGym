import { CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function PlanFeatureList({ features = [], className = '' }) {
  return (
    <ul className={cn('space-y-3', className)}>
      {features.map((item, index) => {
        const isObj = typeof item === 'object' && item !== null;
        const text = isObj ? item.label : item;
        const included = isObj ? item.included !== false : true;

        return (
          <li
            key={text + index}
            className={cn(
              'flex items-start gap-2.5 text-body-md',
              included ? 'text-text-primary' : 'text-text-muted'
            )}
          >
            {included ? (
              <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 text-text-muted shrink-0 mt-0.5" />
            )}
            <span className={!included ? 'line-through decoration-text-muted/60' : ''}>{text}</span>
          </li>
        );
      })}
    </ul>
  );
}
