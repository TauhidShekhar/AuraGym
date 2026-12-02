import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Shield, User } from 'lucide-react';
import Avatar from '../common/Avatar';
import { cn } from '../../utils/cn';

const DEFAULT_LINKS = [
  { label: 'My Profile', to: '/dashboard/profile', icon: User },
  { label: 'Security', to: '/dashboard/security', icon: Shield },
];

export default function ProfileDropdown({
  user = { name: 'Aura Member', email: 'member@auragym.com', roleLabel: 'Member', avatar: '' },
  links = DEFAULT_LINKS,
  onLogout = null,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full p-1 pr-2 border border-border-subtle bg-surface-card hover:bg-surface-elevated transition-colors"
      >
        <Avatar src={user.avatar} name={user.name} size="sm" />
        <span className="hidden md:block text-left max-w-[120px]">
          <span className="block text-caption font-semibold text-text-primary truncate">{user.name}</span>
        </span>
        <ChevronDown className={cn('h-3.5 w-3.5 text-text-muted transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          role="menu"
          className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 mt-2 sm:w-60 max-w-[calc(100vw-2rem)] rounded-lg bg-surface-overlay border border-border-subtle shadow-elevated py-2 z-50"
        >
          <div className="px-4 py-2.5 border-b border-border-divider">
            <p className="text-label-md text-text-primary truncate">{user.name}</p>
            <p className="text-caption text-text-muted truncate">{user.email}</p>
          </div>
          <div className="py-1">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to + item.label}
                  to={item.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 min-h-[44px] px-4 py-2 text-body-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary transition-colors"
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          {onLogout && (
            <div className="pt-1 border-t border-border-divider">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 min-h-[44px] px-4 py-2 text-body-md text-status-error hover:bg-status-error/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
