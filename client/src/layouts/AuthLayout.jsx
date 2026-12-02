import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowLeft, Dumbbell, ShieldCheck } from 'lucide-react';
import Container from '../components/layout/Container';
import { cn } from '../utils/cn';

export default function AuthLayout({
  children,
  aside = null,
  brandName = 'AURAGYM',
  className = '',
}) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary relative overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 bg-grid-architectural opacity-45" />
      <div className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 h-96 w-[720px] rounded-full bg-accent/10 blur-[140px]" />

      <header className="relative z-10 h-20 border-b border-white/10 bg-canvas/90 backdrop-blur-xl">
        <Container className="h-full flex items-center justify-between gap-2.5 sm:gap-4">
          <Link to="/" className="group flex items-center gap-2 xs:gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-button-glow transition-transform group-hover:scale-105">
              <Dumbbell className="h-4 w-4" />
            </span>
            <span className="font-display text-title-md xs:text-headline-sm font-extrabold uppercase tracking-wider text-text-primary truncate">
              {brandName}
            </span>
          </Link>

          <div className="flex items-center gap-3 xs:gap-4 text-label-md uppercase tracking-wider shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-text-secondary hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Return to Public Site</span>
              <span className="sm:hidden">Site</span>
            </Link>
            <Link to="/contact" className="text-text-secondary hover:text-text-primary transition-colors">
              Support
            </Link>
          </div>
        </Container>
      </header>

      <main className={cn('relative z-10 flex-1 flex items-center py-8 sm:py-12', className)}>
        <Container>
          {aside ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <m.div
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="hidden lg:block lg:col-span-6"
              >
                {aside}
              </m.div>
              <m.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-6 w-full max-w-lg mx-auto"
              >
                {children}
              </m.div>
            </div>
          ) : (
            <m.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md mx-auto"
            >
              {children}
            </m.div>
          )}
        </Container>
      </main>

      <footer className="relative z-10 border-t border-border-subtle py-4 bg-surface-lowest">
        <Container className="flex flex-col sm:flex-row items-center justify-between gap-2 text-caption text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
            Encrypted Authentication Core
          </span>
          <div className="flex items-center gap-4">
            <Link to="/faq" className="hover:text-text-secondary transition-colors">
              FAQ
            </Link>
            <Link to="/plans" className="hover:text-text-secondary transition-colors">
              Membership Terms
            </Link>
            <span>© {new Date().getFullYear()} Aura Gym</span>
          </div>
        </Container>
      </footer>
    </div>
  );
}
