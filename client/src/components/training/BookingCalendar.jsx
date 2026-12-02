import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, List } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { cn } from '../../utils/cn';

const STATUS_BADGE = {
  Pending: 'warning',
  'Awaiting Payment': 'warning',
  Confirmed: 'success',
  Assigned: 'info',
  Rescheduled: 'info',
  Completed: 'success',
  Cancelled: 'danger',
  Rejected: 'danger',
};

function getISTTodayStr() {
  const nowIST = new Date(Date.now() + 330 * 60 * 1000);
  return nowIST.toISOString().slice(0, 10);
}

function addDaysToDateStr(dateStr, deltaDays) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export default function BookingCalendar({
  bookings = [],
  renderActions = null,
  showTrainer = true,
  showClient = true,
}) {
  const [viewMode, setViewMode] = useState('list'); // daily | weekly | monthly | list
  const [anchorDate, setAnchorDate] = useState(getISTTodayStr);

  const visibleBookings = useMemo(() => {
    const sorted = [...bookings].sort((a, b) => String(a.startAt || a.sessionDate).localeCompare(String(b.startAt || b.sessionDate)));
    if (viewMode === 'daily') {
      return sorted.filter((b) => b.sessionDate === anchorDate);
    }
    if (viewMode === 'weekly') {
      const d = new Date(`${anchorDate}T00:00:00Z`);
      const day = d.getUTCDay();
      const weekStart = addDaysToDateStr(anchorDate, -day);
      const weekEnd = addDaysToDateStr(weekStart, 6);
      return sorted.filter((b) => b.sessionDate >= weekStart && b.sessionDate <= weekEnd);
    }
    if (viewMode === 'monthly') {
      const monthKey = anchorDate.slice(0, 7);
      return sorted.filter((b) => String(b.sessionDate || '').startsWith(monthKey));
    }
    return sorted;
  }, [bookings, viewMode, anchorDate]);

  const monthDaysGrid = useMemo(() => {
    if (viewMode !== 'monthly') return [];
    const [year, month] = anchorDate.split('-').map(Number);
    const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells = [];
    for (let d = 1; d <= totalDays; d += 1) {
      const ds = `${anchorDate.slice(0, 7)}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: ds,
        dayNum: d,
        items: visibleBookings.filter((b) => b.sessionDate === ds),
      });
    }
    return cells;
  }, [viewMode, anchorDate, visibleBookings]);

  const stepAnchor = (dir) => {
    if (viewMode === 'daily') setAnchorDate((d) => addDaysToDateStr(d, dir));
    else if (viewMode === 'weekly') setAnchorDate((d) => addDaysToDateStr(d, dir * 7));
    else if (viewMode === 'monthly') {
      const dt = new Date(`${anchorDate}T00:00:00Z`);
      dt.setUTCMonth(dt.getUTCMonth() + dir);
      setAnchorDate(dt.toISOString().slice(0, 10));
    }
  };

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'list', label: 'List View', icon: List },
            { id: 'daily', label: 'Daily', icon: Clock },
            { id: 'weekly', label: 'Weekly', icon: Calendar },
            { id: 'monthly', label: 'Monthly', icon: Calendar },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-semibold border transition-colors',
                  viewMode === m.id
                    ? 'bg-accent border-accent text-white'
                    : 'bg-surface-secondary border-border-subtle text-text-secondary hover:text-text-primary'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        {viewMode !== 'list' && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => stepAnchor(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => e.target.value && setAnchorDate(e.target.value)}
              className="rounded bg-canvas border border-border-subtle px-2.5 py-1.5 text-caption text-text-primary tabular-nums"
            />
            <Button size="sm" variant="secondary" onClick={() => stepAnchor(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {viewMode === 'monthly' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {monthDaysGrid.map((cell) => (
            <div
              key={cell.dateStr}
              className={cn(
                'min-h-[86px] rounded-lg border p-2 text-caption space-y-1',
                cell.dateStr === anchorDate
                  ? 'border-accent bg-accent/10'
                  : 'border-border-divider bg-surface-secondary'
              )}
            >
              <p className="font-bold text-text-primary tabular-nums">{cell.dayNum}</p>
              {cell.items.slice(0, 3).map((b) => (
                <div key={b._id} className="truncate rounded bg-surface-card px-1.5 py-0.5 text-[11px] text-text-secondary border border-border-divider">
                  {b.startTime} {showClient ? b.userId?.name || b.guestInfo?.name : b.programId?.name}
                </div>
              ))}
              {cell.items.length > 3 && (
                <p className="text-[10px] text-accent">+{cell.items.length - 3} more</p>
              )}
            </div>
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <p className="text-body-md text-text-muted py-6 text-center">No training sessions scheduled for this view.</p>
      ) : (
        <div className="divide-y divide-border-divider">
          {visibleBookings.map((b) => (
            <div key={b._id} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-caption font-bold text-accent">{b.bookingCode}</span>
                  <Badge variant={STATUS_BADGE[b.status] || 'neutral'}>{b.status}</Badge>
                  <Badge variant="neutral">{b.trainingType}</Badge>
                </div>
                <p className="font-semibold text-text-primary">
                  {b.programId?.name || 'Training Session'}
                  {showClient && ` • Client: ${b.userId?.name || b.guestInfo?.name || 'Member'}`}
                  {showTrainer && b.trainerId?.name ? ` • Coach: ${b.trainerId.name}` : ''}
                </p>
                <p className="text-caption text-text-muted tabular-nums">
                  {b.sessionDate} · {b.startTime} – {b.endTime} IST ({b.durationMinutes || 60} mins)
                </p>
              </div>
              {renderActions && <div className="flex flex-wrap gap-2 shrink-0">{renderActions(b)}</div>}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
