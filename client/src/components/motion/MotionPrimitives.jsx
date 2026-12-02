import { useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { cn } from '../../utils/cn';

const EASE_ATHLETIC = [0.22, 1, 0.36, 1];

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  distance = 22,
  duration = 0.55,
  once = true,
}) {
  const prefersReduced = useReducedMotion();

  const offsets = {
    up: { y: distance, x: 0 },
    down: { y: -distance, x: 0 },
    left: { x: distance, y: 0 },
    right: { x: -distance, y: 0 },
    none: { x: 0, y: 0 },
  };
  const offset = offsets[direction] || offsets.up;

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once, amount: 0.1 }}
      transition={{ duration, delay, ease: EASE_ATHLETIC }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerGrid({ children, className = '', stagger = 0.08, delay = 0 }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: EASE_ATHLETIC },
        },
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Lightweight GPU-accelerated mouse-tracked 3D perspective card.
 * Gracefully falls back to crisp flat styling on touchscreens and prefers-reduced-motion.
 */
export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 6,
  scale = 1.015,
  glowColor = 'rgba(229, 57, 53, 0.16)',
  disabled = false,
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    setFinePointer(mq.matches);
    const handler = (e) => setFinePointer(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const canTilt = finePointer && !prefersReduced && !disabled;

  const handleMouseMove = (e) => {
    if (!canTilt || !cardRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * (maxTilt * 2);
      const rotateX = (0.5 - py) * (maxTilt * 2);
      el.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`;
      el.style.setProperty('--glint-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--glint-y', `${(py * 100).toFixed(1)}%`);
    });
  };

  const handleMouseEnter = () => {
    if (!canTilt) return;
    setHovering(true);
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setHovering(false);
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        transition: hovering
          ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: canTilt ? 'transform' : 'auto',
      }}
      className={cn('relative preserve-3d', className)}
    >
      {canTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
          style={{
            opacity: hovering ? 1 : 0,
            background: `radial-gradient(360px circle at var(--glint-x, 50%) var(--glint-y, 50%), ${glowColor}, transparent 62%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}

/**
 * Passive scroll parallax container using GPU translate3d.
 */
export function ParallaxLayer({ children, speed = 0.16, maxOffset = 48, className = '' }) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    let rafId = null;

    const update = () => {
      const el = ref.current;
      if (!el) return;
      const offset = Math.max(-maxOffset, Math.min(maxOffset, window.scrollY * speed));
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.06)`;
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        update();
        rafId = null;
      });
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speed, maxOffset, prefersReduced]);

  return (
    <div ref={ref} className={cn('will-change-transform', className)}>
      {children}
    </div>
  );
}

/**
 * Smooth IntersectionObserver counter for verified numeric KPI values.
 */
export function AnimatedCounter({ value, suffix = '', prefix = '', duration = 900, className = '' }) {
  const prefersReduced = useReducedMotion();
  const numericValue = typeof value === 'number' ? value : Number(value);
  const isValidNumber = Number.isFinite(numericValue);
  const [display, setDisplay] = useState(isValidNumber ? (prefersReduced ? numericValue : 0) : value);
  const elRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!isValidNumber) {
      setDisplay(value);
      return;
    }
    if (prefersReduced) {
      setDisplay(numericValue);
      return;
    }

    const node = elRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setDisplay(numericValue);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        const start = performance.now();
        const animate = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(numericValue * eased));
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
        observer.disconnect();
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [value, numericValue, isValidNumber, prefersReduced, duration]);

  return (
    <span ref={elRef} className={cn('tabular-nums', className)}>
      {prefix}
      {isValidNumber ? display.toLocaleString('en-IN') : display}
      {suffix}
    </span>
  );
}

export function KineticScrollIndicator({ targetId = '#gym-stats', label = 'Scroll to explore' }) {
  return (
    <a
      href={targetId}
      className="group inline-flex flex-col items-center gap-2.5 text-label-sm uppercase tracking-[0.2em] text-text-muted hover:text-text-primary transition-colors"
    >
      <span>{label}</span>
      <span className="relative h-10 w-5 rounded-full border border-border-subtle bg-surface-lowest/70 overflow-hidden flex justify-center">
        <span className="mt-1.5 h-2 w-1 rounded-full bg-accent animate-scroll-pulse" />
      </span>
    </a>
  );
}

export function OrbitalAccent({ className = '' }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none select-none overflow-hidden', className)}>
      <div className="relative mx-auto h-[520px] w-[520px] sm:h-[680px] sm:w-[680px] opacity-35">
        <div className="absolute inset-0 rounded-full border border-white/[0.06] animate-orbit-slow">
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-accent shadow-crimson-glow" />
        </div>
        <div className="absolute inset-10 rounded-full border border-accent/20 border-dashed animate-orbit-reverse" />
        <div className="absolute inset-24 rounded-full border border-white/[0.04]" />
      </div>
    </div>
  );
}
