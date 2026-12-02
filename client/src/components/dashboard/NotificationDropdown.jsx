import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import IconButton from '../common/IconButton';
import { cn } from '../../utils/cn';

export default function NotificationDropdown({
  notifications = [],
  unreadCount: unreadCountProp = null,
  onMarkRead = null,
  onMarkAllRead = null,
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [localItems, setLocalItems] = useState(notifications);
  const containerRef = useRef(null);

  useEffect(() => {
    setLocalItems(notifications);
  }, [notifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const computedUnread = localItems.filter((n) => !n.read && !n.isRead).length;
  const unreadCount = typeof unreadCountProp === 'number' ? unreadCountProp : computedUnread;

  const handleMarkAll = () => {
    setLocalItems((prev) => prev.map((item) => ({ ...item, read: true, isRead: true })));
    onMarkAllRead?.();
  };

  const handleItemClick = (item) => {
    const itemId = item._id || item.id;
    if (!(item.read || item.isRead) && itemId) {
      setLocalItems((prev) =>
        prev.map((n) => ((n._id || n.id) === itemId ? { ...n, read: true, isRead: true } : n))
      );
      onMarkRead?.(itemId);
    }
    if (item.link) {
      setOpen(false);
      navigate(item.link);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <IconButton
          icon={<Bell className="h-4 w-4" />}
          label="Open notifications"
          variant="surface"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        />
        {unreadCount > 0 && (
          <span className="pointer-events-none absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </div>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-2 sm:w-80 rounded-xl bg-surface-overlay border border-white/10 shadow-card-3d z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-divider">
            <span className="text-label-md uppercase tracking-wider text-text-primary">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-caption text-accent hover:text-accent-hover transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border-divider">
            {localItems.length === 0 ? (
              <p className="px-4 py-6 text-center text-body-md text-text-muted">No notifications yet.</p>
            ) : (
              localItems.map((item) => {
                const isRead = Boolean(item.read || item.isRead);
                return (
                  <button
                    key={item._id || item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={cn(
                      'w-full text-left px-4 py-3 transition-colors hover:bg-surface-elevated/70',
                      !isRead && 'bg-accent/5'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-body-md font-medium text-text-primary break-words">{item.title}</p>
                      {!isRead && <span className="h-2 w-2 rounded-full bg-accent shrink-0 mt-1.5" />}
                    </div>
                    {(item.message || item.description) && (
                      <p className="mt-0.5 text-caption text-text-secondary break-words">
                        {item.message || item.description}
                      </p>
                    )}
                    {item.time && <p className="mt-1 text-[11px] text-text-muted">{item.time}</p>}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
