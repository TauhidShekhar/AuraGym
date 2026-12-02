import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, Dumbbell, LogOut, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import Avatar from '../common/Avatar';
import IconButton from '../common/IconButton';

export default function DashboardSidebar({
  isOpen = false,
  onClose = () => {},
  brandTag = 'PORTAL',
  navItems = [],
  user = { name: 'Aura Member', roleLabel: 'Member', avatar: '' },
  onLogout = null,
  drawerOnly = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface-lowest border-r border-border-subtle">
      <div className="h-20 flex items-center justify-between px-5 border-b border-border-subtle shrink-0">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-accent text-white shrink-0">
            <Dumbbell className="h-4 w-4" />
          </span>
          <span className="font-display text-headline-sm uppercase tracking-wider text-text-primary truncate">
            {brandTag}
          </span>
        </Link>
        <IconButton
          icon={<X className="h-4 w-4" />}
          label="Close sidebar"
          variant="ghost"
          size="sm"
          className={drawerOnly ? '' : 'lg:hidden'}
          onClick={onClose}
        />
      </div>

      <nav aria-label={`${brandTag} navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          if (item.type === 'section') {
            return (
              <div
                key={item.label}
                className="pt-4 pb-1.5 px-3 text-label-sm uppercase tracking-widest text-text-muted font-bold"
              >
                {item.label}
              </div>
            );
          }

          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 min-h-[42px] px-3.5 py-2 rounded-lg text-body-md transition-colors',
                  isActive
                    ? 'bg-surface-elevated text-text-primary border-l-2 border-accent font-semibold shadow-[inset_2px_0_12px_rgba(229,57,53,0.14)]'
                    : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                )
              }
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 pb-1.5 px-3 text-label-sm uppercase tracking-widest text-text-muted font-bold">
          Public Site
        </div>
        <Link
          to="/"
          onClick={onClose}
          className="flex items-center gap-3 min-h-[42px] px-3.5 py-2 rounded text-body-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Return to Site</span>
        </Link>
      </nav>

      <div className="p-3 border-t border-border-subtle shrink-0">
        <div className="flex items-center gap-3 rounded-lg bg-surface-card border border-border-divider p-2.5">
          <Avatar src={user.avatar} name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-label-md text-text-primary truncate">{user.name}</p>
            <p className="text-caption text-accent truncate">{user.roleLabel}</p>
          </div>
          {onLogout && (
            <IconButton
              icon={<LogOut className="h-4 w-4" />}
              label="Log out"
              variant="ghost"
              size="sm"
              onClick={onLogout}
            />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {!drawerOnly && (
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
          {sidebarContent}
        </aside>
      )}

      <AnimatePresence>
        {isOpen && (
          <div
            className={cn('fixed inset-0 z-50', !drawerOnly && 'lg:hidden')}
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard sidebar"
          >
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={onClose}
            />
            <m.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-elevated"
            >
              {sidebarContent}
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
