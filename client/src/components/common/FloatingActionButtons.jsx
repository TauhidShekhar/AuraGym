import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { ArrowUp, Phone } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import {
  DEFAULT_FLOATING_ACTIONS,
  buildTelUrl,
  buildWhatsAppUrl,
  formatDisplayPhone,
} from '../../utils/contactLinks';
import { cn } from '../../utils/cn';

function WhatsAppIcon({ className = 'h-5 w-5', style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path d="M12.04 2C6.53 2 2.05 6.48 2.05 11.99c0 1.77.46 3.5 1.34 5.02L2 22l5.13-1.35a9.93 9.93 0 0 0 4.91 1.29h.01c5.51 0 9.99-4.48 9.99-9.99C22.04 6.48 17.56 2 12.04 2Zm5.82 14.12c-.24.69-1.43 1.32-1.97 1.39-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.14 1.02 2.1 1.33 2.4 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.34.07.12.07.7-.17 1.39Z" />
    </svg>
  );
}

function ActionTooltip({ label, subLabel, position = 'right' }) {
  const isLeft = position === 'left';
  return (
    <span
      role="tooltip"
      className={cn(
        'pointer-events-none absolute top-1/2 -translate-y-1/2 hidden md:flex flex-col rounded-xl border border-white/15 bg-[#161616]/95 px-3 py-1.5 text-left shadow-[0_12px_28px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all duration-200 whitespace-nowrap z-50 opacity-0',
        'group-hover:opacity-100 group-focus-visible:opacity-100',
        isLeft
          ? 'left-full ml-3 -translate-x-1.5 group-hover:translate-x-0 group-focus-visible:translate-x-0'
          : 'right-full mr-3 translate-x-1.5 group-hover:translate-x-0 group-focus-visible:translate-x-0'
      )}
    >
      <span className="text-xs font-semibold tracking-wide text-white">{label}</span>
      {subLabel && <span className="text-[11px] text-[#B3B3B3]">{subLabel}</span>}
    </span>
  );
}

export default function FloatingActionButtons({
  previewConfig = null,
  previewMode = false,
}) {
  const { settings } = useSettings();
  const prefersReduced = useReducedMotion();
  const [showBackToTop, setShowBackToTop] = useState(previewMode);
  const [canHover, setCanHover] = useState(false);

  const config = useMemo(
    () => ({
      ...DEFAULT_FLOATING_ACTIONS,
      ...(settings?.floatingActions || {}),
      ...(previewConfig || {}),
    }),
    [settings?.floatingActions, previewConfig]
  );

  const scrollThreshold = Math.max(50, Number(config.scrollThreshold) || 300);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHover(mq.matches);
    const handler = (e) => setCanHover(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    if (previewMode) {
      setShowBackToTop(true);
      return;
    }
    if (typeof window === 'undefined') return;

    let rafId = null;
    const evaluateScroll = () => {
      rafId = null;
      const y = window.scrollY || window.pageYOffset || document.documentElement?.scrollTop || 0;
      setShowBackToTop(y > scrollThreshold);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateScroll);
    };

    evaluateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [scrollThreshold, previewMode]);

  const rawWhatsappNumber = previewMode
    ? config.whatsappNumber?.trim() || ''
    : config.whatsappNumber?.trim() || settings?.socialLinks?.whatsapp?.trim() || '';

  const rawCallNumber = previewMode
    ? config.callNumber?.trim() || ''
    : config.callNumber?.trim() || settings?.phone?.trim() || '';

  const whatsappUrl = buildWhatsAppUrl(rawWhatsappNumber, config.whatsappMessage);
  const telUrl = buildTelUrl(rawCallNumber);
  const displayWhatsappPhone = formatDisplayPhone(rawWhatsappNumber);
  const displayCallPhone = formatDisplayPhone(rawCallNumber);

  const isEnabled = previewMode ? Boolean(config.enabled) : Boolean(config.enabled && config.showOnPublic);
  if (!isEnabled) return null;

  const desktopVisible = config.desktopVisible !== false;
  const mobileVisible = config.mobileVisible !== false;
  if (!previewMode && !desktopVisible && !mobileVisible) return null;

  const showAnyButton =
    Boolean(config.whatsappEnabled) ||
    Boolean(config.callEnabled) ||
    Boolean(config.backToTopEnabled);
  if (!showAnyButton) return null;

  const responsiveVisibilityClass = previewMode
    ? 'flex'
    : desktopVisible && mobileVisible
      ? 'flex'
      : desktopVisible
        ? 'hidden md:flex'
        : 'flex md:hidden';

  const position = config.position === 'left' ? 'left' : 'right';
  const bottomOffset = Math.min(120, Math.max(8, Number(config.bottomOffset) || 20));
  const buttonSize = Math.min(64, Math.max(44, Number(config.buttonSize) || 48));
  const buttonGap = Math.min(28, Math.max(6, Number(config.buttonGap) || 12));
  const iconSizePx = Math.round(buttonSize * 0.42);

  const backToTopStyleClass =
    config.backToTopStyle === 'accent'
      ? 'bg-gradient-to-br from-[#FF4545] to-[#E53935] text-white border-[#FF7A7A]/40 shadow-[0_12px_28px_rgba(229,57,53,0.34),inset_0_1px_0_rgba(255,255,255,0.28)]'
      : config.backToTopStyle === 'glass'
        ? 'bg-black/65 backdrop-blur-xl text-white border-white/25 hover:border-[#E53935]/70 hover:text-[#FF5A56] shadow-[0_12px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.2)]'
        : 'bg-gradient-to-br from-[#232323] to-[#151515] text-white border-white/15 hover:border-[#E53935]/70 hover:text-[#FF5A56] shadow-[0_12px_28px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.16)]';

  const handleBackToTop = () => {
    if (previewMode || typeof window === 'undefined') return;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  const buttonMotionProps =
    prefersReduced || !canHover
      ? {}
      : {
          whileHover: { y: -3, scale: 1.07, rotateX: 6, rotateY: position === 'left' ? 6 : -6 },
          whileTap: { scale: 0.94, y: 0 },
          transition: { type: 'spring', stiffness: 420, damping: 24 },
        };

  const stackContent = (
    <div
      data-testid={previewMode ? 'floating-actions-preview' : 'floating-action-buttons'}
      role="region"
      aria-label="Quick Floating Actions"
      style={{ gap: `${buttonGap}px` }}
      className="pointer-events-auto flex flex-col items-center [perspective:800px]"
    >
      <AnimatePresence initial={false}>
        {config.backToTopEnabled && (previewMode || showBackToTop) && (
          <m.div
            key="fab-back-to-top"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.78 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.78 }}
            transition={{ duration: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative group"
          >
            <m.button
              type="button"
              onClick={handleBackToTop}
              aria-label="Back to top"
              title="Back to top"
              data-testid="fab-back-to-top"
              style={{ width: `${buttonSize}px`, height: `${buttonSize}px` }}
              className={cn(
                'relative flex items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4545] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]',
                backToTopStyleClass
              )}
              {...buttonMotionProps}
            >
              <ArrowUp
                style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px` }}
                strokeWidth={2.25}
                aria-hidden="true"
              />
            </m.button>
            <ActionTooltip label="Back to top" position={position} />
          </m.div>
        )}
      </AnimatePresence>

      {config.whatsappEnabled && (
        <div className="relative group">
          {whatsappUrl ? (
            <m.a
              href={whatsappUrl}
              target={previewMode ? undefined : '_blank'}
              rel={previewMode ? undefined : 'noopener noreferrer'}
              onClick={previewMode ? (e) => e.preventDefault() : undefined}
              aria-label="Chat on WhatsApp"
              data-testid="fab-whatsapp"
              style={{ width: `${buttonSize}px`, height: `${buttonSize}px` }}
              className="relative flex items-center justify-center rounded-full border border-[#5DF28E]/40 bg-gradient-to-br from-[#25D366] to-[#179E4B] text-white shadow-[0_12px_28px_rgba(37,211,102,0.34),inset_0_1px_0_rgba(255,255,255,0.3)] transition-all duration-200 hover:brightness-110 hover:shadow-[0_16px_34px_rgba(37,211,102,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]"
              {...buttonMotionProps}
            >
              <WhatsAppIcon
                className="shrink-0"
                style={{ width: `${iconSizePx + 1}px`, height: `${iconSizePx + 1}px` }}
              />
            </m.a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label="WhatsApp number not configured"
              title="WhatsApp number not configured"
              data-testid="fab-whatsapp-disabled"
              style={{ width: `${buttonSize}px`, height: `${buttonSize}px` }}
              className="relative flex cursor-not-allowed items-center justify-center rounded-full border border-white/10 bg-[#181818]/90 text-[#7A7A7A] opacity-65 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <WhatsAppIcon className="h-5 w-5" />
            </button>
          )}
          <ActionTooltip
            label={whatsappUrl ? 'Chat on WhatsApp' : 'WhatsApp unavailable'}
            subLabel={
              whatsappUrl
                ? displayWhatsappPhone || 'Instant gym support'
                : 'WhatsApp number not configured'
            }
            position={position}
          />
        </div>
      )}

      {config.callEnabled && (
        <div className="relative group">
          {telUrl ? (
            <m.a
              href={telUrl}
              onClick={previewMode ? (e) => e.preventDefault() : undefined}
              aria-label="Call Aura Gym"
              data-testid="fab-call"
              style={{ width: `${buttonSize}px`, height: `${buttonSize}px` }}
              className="relative flex items-center justify-center rounded-full border border-[#FF7875]/35 bg-gradient-to-br from-[#FF4545] to-[#E53935] text-white shadow-[0_12px_28px_rgba(229,57,53,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 hover:from-[#FF5555] hover:to-[#E53935] hover:shadow-[0_16px_34px_rgba(229,57,53,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4545] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]"
              {...buttonMotionProps}
            >
              <Phone
                style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px` }}
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </m.a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label="Phone number not configured"
              title="Phone number not configured"
              data-testid="fab-call-disabled"
              style={{ width: `${buttonSize}px`, height: `${buttonSize}px` }}
              className="relative flex cursor-not-allowed items-center justify-center rounded-full border border-white/10 bg-[#181818]/90 text-[#7A7A7A] opacity-65 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <ActionTooltip
            label={telUrl ? 'Call Aura Gym' : 'Call unavailable'}
            subLabel={
              telUrl ? displayCallPhone || 'Tap to call front desk' : 'Phone number not configured'
            }
            position={position}
          />
        </div>
      )}
    </div>
  );

  if (previewMode) {
    return stackContent;
  }

  return (
    <div
      className={cn(
        'pointer-events-none fixed z-40 transition-all duration-200',
        responsiveVisibilityClass
      )}
      style={{
        bottom: `calc(${bottomOffset}px + env(safe-area-inset-bottom, 0px))`,
        ...(position === 'left'
          ? { left: 'max(14px, env(safe-area-inset-left, 0px))' }
          : { right: 'max(14px, env(safe-area-inset-right, 0px))' }),
      }}
    >
      {stackContent}
    </div>
  );
}
