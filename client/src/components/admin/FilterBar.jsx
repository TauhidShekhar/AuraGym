import { RotateCcw } from 'lucide-react';
import SearchInput from './SearchInput';
import Select from '../forms/Select';
import Button from '../common/Button';
import { cn } from '../../utils/cn';

export default function FilterBar({
  searchValue = '',
  onSearchChange = null,
  searchPlaceholder = 'Search records...',
  selects = [],
  chips = [],
  activeChip = '',
  onChipChange = null,
  onReset = null,
  actions = null,
  className = '',
}) {
  return (
    <div className={cn('space-y-3 rounded-lg bg-surface-card border border-border-subtle p-4', className)}>
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        {onSearchChange && (
          <div className="flex-1 min-w-0">
            <SearchInput
              value={searchValue}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {selects.map((sel) => (
            <div key={sel.name || sel.placeholder} className="w-full xs:w-auto xs:min-w-[160px]">
              <Select
                aria-label={sel.label || sel.placeholder}
                value={sel.value}
                onChange={(e) => sel.onChange(e.target.value)}
                options={sel.options}
                placeholder={sel.placeholder}
              />
            </div>
          ))}

          {onReset && (
            <Button variant="ghost" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={onReset}>
              Reset
            </Button>
          )}

          {actions}
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {chips.map((chip) => {
            const isActive = chip.value === activeChip;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => onChipChange?.(chip.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 min-h-[38px] rounded px-3 py-1.5 text-caption font-semibold border transition-colors',
                  isActive
                    ? 'bg-white text-canvas border-white'
                    : 'bg-surface-secondary text-text-secondary border-border-subtle hover:bg-surface-elevated hover:text-text-primary'
                )}
              >
                <span>{chip.label}</span>
                {typeof chip.count === 'number' && (
                  <span className={cn('tabular-nums', isActive ? 'text-canvas/70' : 'text-text-muted')}>
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
