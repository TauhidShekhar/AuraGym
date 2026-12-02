import { useEffect, useRef } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Badge from './Badge';
import IconButton from './IconButton';
import { getOptimizedImageUrl } from '../../utils/cloudinaryUpload';

/**
 * Full-screen responsive gallery lightbox supporting keyboard navigation (Escape, Left, Right)
 * and mobile touch-swipe gestures.
 */
export default function Lightbox({
  items = [],
  currentIndex = -1,
  onClose,
  onNavigate,
}) {
  const isOpen = currentIndex >= 0 && currentIndex < items.length;
  const item = isOpen ? items[currentIndex] : null;
  const touchStartX = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        onNavigate?.((currentIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        onNavigate?.((currentIndex + 1) % items.length);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, currentIndex, items.length, onClose, onNavigate]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || items.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 45) {
      if (delta > 0) {
        onNavigate?.((currentIndex - 1 + items.length) % items.length);
      } else {
        onNavigate?.((currentIndex + 1) % items.length);
      }
    }
    touchStartX.current = null;
  };

  return (
    <AnimatePresence>
      {isOpen && item && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={item.caption || 'Gallery image preview'}
          className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md"
          onClick={() => onClose?.()}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {item.category && <Badge variant="accent">{item.category}</Badge>}
              <span className="text-caption text-text-secondary tabular-nums">
                {currentIndex + 1} / {items.length}
              </span>
            </div>
            <IconButton
              icon={<X className="h-5 w-5" />}
              label="Close lightbox"
              variant="surface"
              onClick={onClose}
            />
          </div>

          {/* Media Viewport */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center p-3 sm:p-8">
            {items.length > 1 && (
              <div className="hidden sm:block absolute left-4 z-10" onClick={(e) => e.stopPropagation()}>
                <IconButton
                  icon={<ChevronLeft className="h-5 w-5" />}
                  label="Previous image"
                  variant="surface"
                  onClick={() => onNavigate?.((currentIndex - 1 + items.length) % items.length)}
                />
              </div>
            )}

            <m.div
              key={item._id || item.id || currentIndex}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl max-h-full flex flex-col items-center justify-center"
            >
              <img
                src={getOptimizedImageUrl(item.imageUrl)}
                alt={item.altText || item.caption || 'Aura Gym facility photo'}
                className="max-h-[70vh] sm:max-h-[74vh] w-auto max-w-full rounded-xl border border-white/10 object-contain shadow-card-3d bg-surface-lowest"
              />
            </m.div>

            {items.length > 1 && (
              <div className="hidden sm:block absolute right-4 z-10" onClick={(e) => e.stopPropagation()}>
                <IconButton
                  icon={<ChevronRight className="h-5 w-5" />}
                  label="Next image"
                  variant="surface"
                  onClick={() => onNavigate?.((currentIndex + 1) % items.length)}
                />
              </div>
            )}
          </div>

          {/* Bottom Caption + Mobile Prev/Next Controls */}
          <div
            className="px-4 py-4 sm:px-6 border-t border-white/10 bg-surface-lowest/80 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto max-w-4xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                {item.title && (
                  <h3 className="font-display text-title-md text-text-primary break-words">{item.title}</h3>
                )}
                <p className="text-body-md text-text-secondary break-words">{item.caption}</p>
                {item.description && item.description !== item.caption && (
                  <p className="mt-0.5 text-caption text-text-muted break-words">{item.description}</p>
                )}
              </div>
              {items.length > 1 && (
                <div className="flex sm:hidden items-center gap-2 shrink-0">
                  <IconButton
                    icon={<ChevronLeft className="h-4 w-4" />}
                    label="Previous photo"
                    variant="surface"
                    onClick={() => onNavigate?.((currentIndex - 1 + items.length) % items.length)}
                  />
                  <IconButton
                    icon={<ChevronRight className="h-4 w-4" />}
                    label="Next photo"
                    variant="surface"
                    onClick={() => onNavigate?.((currentIndex + 1) % items.length)}
                  />
                </div>
              )}
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
