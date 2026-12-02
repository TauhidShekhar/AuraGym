import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { Dumbbell, LayoutDashboard, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import IconButton from '../common/IconButton';
import MobileMenu from './MobileMenu';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

export const PUBLIC_NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Membership Plans', to: '/plans' },
  { label: 'Trainers', to: '/trainers' },
  { label: 'Programs', to: '/training-programs' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
  { label: 'FAQ', to: '/faq' },
];

export default function Navbar({ brandName, navItems = PUBLIC_NAV_ITEMS }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isAuthenticated, isAdmin, isTrainer, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const resolvedBrand = brandName || settings.gymName || 'AURA GYM';
  const portalPath = isAdmin ? '/admin' : isTrainer ? '/trainer/dashboard' : '/dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 h-20 w-full transition-all duration-300 border-b',
          scrolled
            ? 'bg-canvas/95 backdrop-blur-xl border-white/10 shadow-elevated'
            : 'bg-canvas/75 backdrop-blur-md border-border-divider'
        )}
      >
        <div className="mx-auto flex h-full max-w-canvas items-center justify-between gap-2.5 sm:gap-4 px-3.5 xs:px-5 md:px-8 xl:px-12">
          <Link to="/" className="group flex items-center gap-2 xs:gap-2.5 min-w-0">
            {settings.logo ? (
              <img
                src={settings.logo}
                alt={resolvedBrand}
                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-white/10"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-button-glow transition-transform duration-base group-hover:scale-105">
                <Dumbbell className="h-5 w-5" />
              </span>
            )}
            <span className="font-display text-title-md xs:text-headline-sm font-extrabold uppercase tracking-wider text-text-primary truncate">
              {resolvedBrand}
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className="relative py-2 text-label-md uppercase tracking-wider whitespace-nowrap"
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'transition-colors duration-fast',
                        isActive ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary'
                      )}
                    >
                      {item.label}
                    </span>
                    {isActive && (
                      <m.span
                        layoutId="aura-nav-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-accent shadow-crimson-glow"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              <>
                <Link to={portalPath} className="hidden xs:inline-flex">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={isAdmin ? <ShieldCheck className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
                  >
                    {isAdmin ? 'Admin' : 'Dashboard'}
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  className="hidden sm:inline-flex"
                  leftIcon={<LogOut className="h-4 w-4" />}
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex">
                  <Button variant="secondary" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register" className="hidden xs:inline-flex">
                  <Button variant="primary" size="sm">
                    Join Now
                  </Button>
                </Link>
              </>
            )}
            <IconButton
              icon={<Menu className="h-5 w-5" />}
              label="Open navigation menu"
              variant="surface"
              className="xl:hidden"
              onClick={() => setMobileOpen(true)}
            />
          </div>
        </div>
      </header>

      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} navItems={navItems} brandName={resolvedBrand} />
    </>
  );
}
