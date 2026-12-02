import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function Accordion({ items = [], allowMultiple = false, className = '' }) {
  const [openIndexes, setOpenIndexes] = useState([0]);

  const toggleItem = (index) => {
    setOpenIndexes((prev) => {
      const isOpen = prev.includes(index);
      if (allowMultiple) {
        return isOpen ? prev.filter((i) => i !== index) : [...prev, index];
      }
      return isOpen ? [] : [index];
    });
  };

  return (
    <div className={cn('space-y-3', className)}>
      {items.map((item, idx) => {
        const isOpen = openIndexes.includes(idx);
        return (
          <div
            key={item.id || idx}
            className={cn(
              'rounded-xl border transition-all duration-base overflow-hidden',
              isOpen
                ? 'bg-surface-elevated border-accent/45 shadow-card-3d'
                : 'bg-surface-card border-border-subtle hover:border-white/15'
            )}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleItem(idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-title-md text-text-primary hover:bg-surface-elevated/60 transition-colors"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  'h-5 w-5 shrink-0 text-text-secondary transition-transform duration-300',
                  isOpen && 'rotate-180 text-accent'
                )}
              />
            </button>
            <div
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              )}
            >
              <div className="overflow-hidden">
                <div className="px-5 pb-4 pt-2 text-body-md text-text-secondary border-t border-border-divider/60 leading-relaxed">
                  {item.answer}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
