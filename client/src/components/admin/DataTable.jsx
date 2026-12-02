import { cn } from '../../utils/cn';
import Skeleton from '../common/Skeleton';
import EmptyState from '../common/EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyTitle = 'No data available',
  emptyDescription = 'No matching records were found.',
  emptyActionLabel = '',
  onEmptyAction = null,
  mobileCardRenderer = null,
  className = '',
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface-card p-4 space-y-3">
        {[1, 2, 3, 4].map((row) => (
          <Skeleton key={row} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {mobileCardRenderer && (
        <div className="space-y-3 md:hidden">
          {data.map((row, idx) => (
            <div key={row[keyField] ?? idx}>{mobileCardRenderer(row, idx)}</div>
          ))}
        </div>
      )}

      <div
        className={cn(
          'overflow-x-auto rounded-xl border border-white/[0.08] bg-surface-card shadow-card-3d',
          mobileCardRenderer && 'hidden md:block'
        )}
      >
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-lowest">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3.5 text-label-sm uppercase tracking-wider text-text-muted font-bold whitespace-nowrap',
                    col.align === 'right' && 'text-right',
                    col.headerClassName
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-divider">
            {data.map((row, rowIndex) => (
              <tr
                key={row[keyField] ?? rowIndex}
                className="transition-colors hover:bg-surface-elevated/80 group"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3.5 text-body-md text-text-primary align-middle',
                      col.align === 'right' && 'text-right',
                      col.cellClassName
                    )}
                  >
                    {col.render ? col.render(row, rowIndex) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
