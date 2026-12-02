import { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { Dumbbell, LayoutDashboard, LogOut, ShieldCheck, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import IconButton from '../common/IconButton';
import { useAuth } from '../../context/AuthContext';

export default function MobileMenu({ isOpen, onClose, navItems = [], brandName = 'AURA GYM' }) {
  const { isAuthenticated, isAdmin, logout } = useAuth();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const portalPath = isAdmin ? '/admin' : '/dashboard';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <m.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-surface-card border-l border-border-subtle shadow-elevated flex flex-col"
          >
            <div className="h-20 px-4 xs:px-5 flex items-center justify-between gap-3 border-b border-border-subtle">
              <Link to="/" onClick={onClose} className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-button-glow">
                  <Dumbbell className="h-4 w-4" />
                </span>
                <span className="font-display text-title-lg xs:text-headline-sm uppercase tracking-wider text-text-primary truncate">
                  {brandName}
                </span>
              </Link>
              <IconButton icon={<X className="h-5 w-5" />} label="Close menu" variant="ghost" onClick={onClose} />
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
              {navItems.map((item, idx) => (
                <m.div
                  key={item.to}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(0.24, idx * 0.03), duration: 0.25 }}
                >
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center min-h-[44px] px-4 py-2.5 rounded-lg text-label-md uppercase tracking-wider transition-colors',
                        isActive
                          ? 'bg-surface-elevated text-text-primary border-l-2 border-accent'
                          : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </m.div>
              ))}
            </nav>

            <div className="p-5 border-t border-border-subtle space-y-2.5">
              {isAuthenticated ? (
                <>
                  <Link to={portalPath} onClick={onClose} className="block">
                    <Button
                      variant="primary"
                      fullWidth
                      leftIcon={isAdmin ? <ShieldCheck className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
                    >
                      {isAdmin ? 'Admin Dashboard' : 'Member Dashboard'}
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    fullWidth
                    leftIcon={<LogOut className="h-4 w-4" />}
                    onClick={async () => {
                      await logout();
                      onClose();
                    }}
                  >
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={onClose} className="block">
                    <Button variant="secondary" fullWidth>
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={onClose} className="block">
                    <Button variant="primary" fullWidth>
                      Join Now
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
