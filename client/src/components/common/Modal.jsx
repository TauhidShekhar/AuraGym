import { useEffect } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import IconButton from './IconButton';

const SIZE_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle = '',
  children,
  footer = null,
  size = 'md',
  closeOnBackdrop = true,
  className = '',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={() => closeOnBackdrop && onClose?.()}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative w-full rounded-xl bg-surface-overlay border border-white/10 shadow-card-3d flex flex-col max-h-[90vh] overflow-hidden',
              SIZE_MAP[size] || SIZE_MAP.md,
              className
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-border-subtle shrink-0">
              <div className="min-w-0">
                <h2 id="modal-title" className="font-display text-headline-sm text-text-primary break-words">
                  {title}
                </h2>
                {subtitle && <p className="mt-1 text-body-md text-text-secondary break-words">{subtitle}</p>}
              </div>
              <IconButton
                icon={<X className="h-4 w-4" />}
                label="Close dialog"
                variant="ghost"
                size="sm"
                onClick={onClose}
              />
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1">{children}</div>

            {footer && (
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 px-4 py-4 sm:px-6 border-t border-border-subtle shrink-0 bg-surface-elevated/40">
                {footer}
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
