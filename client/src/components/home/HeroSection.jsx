import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
} from 'lucide-react';
import Container from '../layout/Container';
import Button from '../common/Button';
import Modal from '../common/Modal';
import { KineticScrollIndicator, Tilt3DCard } from '../motion/MotionPrimitives';
import { formatCurrencyINR } from '../../utils/formatters';

const STUDIO_TOUR_SLIDES = [
  {
    title: 'Calibrated Strength & Free Weights',
    zone: 'Zone 01 • Strength Floor',
    description:
      'Heavy power racks, Olympic deadlift platforms, competition barbells, and full dumbbell runs engineered for progressive overload.',
    image: '/images/website/aura-gym-power-rack-platforms.webp',
  },
  {
    title: 'Dark-Luxury Bodybuilding Studio',
    zone: 'Zone 02 • Plate-Loaded Bay',
    description:
      'Biomechanically aligned plate-loaded presses, cable crossovers, and isolation stations under focused architectural lighting.',
    image: '/images/website/aura-gym-luxury-strength-studio-interior.webp',
  },
  {
    title: 'Functional & HIIT Turf Arena',
    zone: 'Zone 03 • Conditioning Turf',
    description:
      'Structured metabolic conditioning circuits, sled tracks, kettlebells, and coach-led group performance sessions.',
    image: '/images/website/aura-gym-group-hiit-workout.webp',
  },
  {
    title: 'Cardio & Active Recovery Corridor',
    zone: 'Zone 04 • Endurance Deck',
    description:
      'Dedicated row of commercial treadmills, ergometers, bikes, and climate-controlled recovery lounges open daily.',
    image: '/images/gallery/aura-gym-luxury-cardio-deck.webp',
  },
];

const FALLBACK_COACH_AVATARS = [
  { name: 'Coach Vikram', photo: '/images/trainers/coach-vikram.jpg' },
  { name: 'Coach Ananya', photo: '/images/trainers/coach-ananya.jpg' },
  { name: 'Strength Coach', photo: '/images/trainers/program-strength.jpg' },
];

function splitTwoToneHeadline(rawTitle = '') {
  const clean = String(rawTitle || '').trim();
  if (!clean) {
    return {
      topLine: 'BUILD YOUR LEGACY.',
      accentLine: 'SEIZE YOUR POWER.',
    };
  }

  // If sentence split by period, preserve line break cleanly
  const periodIdx = clean.indexOf('.');
  if (periodIdx > 0 && periodIdx < clean.length - 2) {
    return {
      topLine: clean.slice(0, periodIdx + 1).trim(),
      accentLine: clean.slice(periodIdx + 1).trim(),
    };
  }

  const words = clean.split(/\s+/);
  if (words.length <= 2) {
    return {
      topLine: clean,
      accentLine: 'TRAIN WITHOUT LIMITS.',
    };
  }

  const splitAt = words.length >= 4 ? 2 : 1;
  return {
    topLine: words.slice(0, splitAt).join(' '),
    accentLine: `${words.slice(splitAt).join(' ').replace(/\.$/, '')}.`,
  };
}

export default function HeroSection({
  settings,
  plans = [],
  trainers = [],
  programs = [],
  galleryCount = 0,
  lowestMonthlyRate = null,
}) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef(null);
  const rafRef = useRef(null);

  const [finePointer, setFinePointer] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [tourOpen, setTourOpen] = useState(false);
  const [tourSlideIndex, setTourSlideIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setFinePointer(mq.matches);
    const handler = (e) => setFinePointer(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!tourOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') {
        setTourSlideIndex((prev) => (prev + 1) % STUDIO_TOUR_SLIDES.length);
      } else if (e.key === 'ArrowLeft') {
        setTourSlideIndex((prev) => (prev - 1 + STUDIO_TOUR_SLIDES.length) % STUDIO_TOUR_SLIDES.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen]);

  const canParallax = finePointer && !prefersReduced;

  const handleStageMouseMove = (e) => {
    if (!canParallax || !stageRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      setParallax({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
    });
  };

  const handleStageMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setParallax({ x: 0, y: 0 });
  };

  const { topLine, accentLine } = useMemo(
    () => splitTwoToneHeadline(settings?.heroTitle),
    [settings?.heroTitle]
  );

  const studioBrandEyebrow =
    settings?.heroBadgeText?.trim() ||
    `${(settings?.gymName || 'AURA GYM').toUpperCase()} FITNESS STUDIO — STRENGTH & CONDITIONING`;

  const featuredProgram = programs[0] || { title: 'HIIT & Strength Floor' };
  const primaryHours = settings?.openingHoursList?.[0];

  const coachAvatars = useMemo(() => {
    const withPhotos = trainers
      .filter((t) => Boolean(t?.profileImage || t?.photo || t?.image))
      .slice(0, 3)
      .map((t) => ({
        name: t.name || 'Aura Coach',
        photo: t.profileImage || t.photo || t.image,
      }));
    const used = new Set(withPhotos.map((c) => c.photo));
    const padded = [...withPhotos];
    for (const fb of FALLBACK_COACH_AVATARS) {
      if (padded.length >= 3) break;
      if (!used.has(fb.photo)) {
        padded.push(fb);
        used.add(fb.photo);
      }
    }
    return padded.slice(0, 3);
  }, [trainers]);

  const activeSlide = STUDIO_TOUR_SLIDES[tourSlideIndex] || STUDIO_TOUR_SLIDES[0];

  const cardMotionBgStyle = canParallax
    ? {
        transform: `translate3d(${(parallax.x * -10).toFixed(1)}px, ${(parallax.y * -8).toFixed(1)}px, 0)`,
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  const athleteMotionStyle = canParallax
    ? {
        transform: `perspective(1400px) rotateY(${(parallax.x * 2.4).toFixed(2)}deg) rotateX(${(-parallax.y * 1.8).toFixed(2)}deg) translate3d(${(parallax.x * 12).toFixed(1)}px, ${(parallax.y * 8).toFixed(1)}px, 0) scale(1.02)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  const hudMotionStyle = canParallax
    ? {
        transform: `translate3d(${(parallax.x * 22).toFixed(1)}px, ${(parallax.y * 14).toFixed(1)}px, 32px)`,
        transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : undefined;

  return (
    <>
      <section
        ref={stageRef}
        onMouseMove={handleStageMouseMove}
        onMouseLeave={handleStageMouseLeave}
        data-testid="hero-section"
        className="relative min-h-[86vh] lg:min-h-[650px] xl:min-h-[700px] flex items-center overflow-hidden bg-[#101010] border-b border-border-subtle"
      >
        {/* Subtle studio atmospheric grid & spotlight lighting */}
        <div className="pointer-events-none absolute inset-0 bg-grid-architectural opacity-35" />
        <div
          aria-hidden="true"
          style={cardMotionBgStyle}
          className="pointer-events-none absolute -top-20 right-[8%] h-[520px] w-[520px] rounded-full bg-accent/18 blur-[140px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[360px] w-[480px] rounded-full bg-accent/8 blur-[130px]"
        />

        {/* Desktop (lg+): Seamless Right-Anchored 3D Studio Athlete Stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-[72%] xl:w-[66%] overflow-hidden"
        >
          {/* Subtle 3D orbital rings behind athlete */}
          {!prefersReduced && (
            <div className="absolute right-[18%] top-[14%] h-[420px] w-[420px] rounded-full border border-accent/15 animate-orbit-slow opacity-60">
              <span className="absolute -top-1 left-1/2 h-2 w-2 rounded-full bg-accent/70 shadow-crimson-glow" />
            </div>
          )}

          <div style={athleteMotionStyle} className="relative h-full w-full will-change-transform">
            <img
              src="/images/website/aura-gym-hero-athlete.jpg"
              alt="Muscular athlete holding matte black dumbbells in Aura Gym dark studio lighting"
              className="h-full w-full object-cover object-[74%_top] brightness-[0.98] contrast-[1.06] select-none"
            />
          </div>

          {/* Seamless edge blending into #101010 obsidian backdrop */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#101010] via-[#101010]/75 via-28% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-transparent via-30% to-[#101010]/45" />
          <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#101010] to-transparent" />
        </div>

        {/* Main Hero Content Grid */}
        <Container className="relative z-10 py-10 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* LEFT COLUMN — Condensed Athletic Headline, Subtitle & Pill CTAs */}
            <div className="lg:col-span-7 text-left">
              <m.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-text-secondary"
              >
                <span className="h-[2px] w-5 rounded-full bg-accent" aria-hidden="true" />
                <span>{studioBrandEyebrow}</span>
              </m.div>

              <m.h1
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 font-hero font-extrabold uppercase tracking-[-0.015em] leading-[0.94] text-[2.85rem] xs:text-[3.35rem] sm:text-[4.25rem] md:text-[4.85rem] xl:text-[5.65rem] drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] break-words"
              >
                <span className="block text-white">{topLine}</span>
                <span className="block mt-1 bg-gradient-to-b from-[#FF5652] via-[#FF4545] to-[#E53935] bg-clip-text text-transparent">
                  {accentLine}
                </span>
              </m.h1>

              <m.p
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-xl text-sm xs:text-base md:text-lg text-text-secondary leading-relaxed"
              >
                {settings?.heroSubtitle ||
                  'Elite coaching. Calibrated equipment. A disciplined community that pushes you further — whatever your fitness goal.'}
              </m.p>

              {/* Pill CTA Pair matching luxury dark athletic hierarchy */}
              <m.div
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-7 sm:mt-8 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3.5 sm:gap-4"
              >
                <Link
                  to={settings?.ctaLink || '/plans'}
                  data-testid="hero-primary-cta"
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em] text-[#101010] shadow-[0_12px_32px_rgba(255,255,255,0.14)] transition-all duration-200 hover:bg-accent hover:text-white hover:shadow-[0_14px_34px_rgba(229,57,53,0.42)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]"
                >
                  <span>{settings?.ctaText || 'Get Started Today'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setTourSlideIndex(0);
                    setTourOpen(true);
                  }}
                  data-testid="hero-tour-btn"
                  className="group inline-flex items-center justify-center gap-3 rounded-full border border-white/25 bg-[#161616]/85 pl-6 pr-2.5 py-2 font-display text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-white backdrop-blur-md transition-all duration-200 hover:border-accent hover:bg-[#1E1E1E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]"
                >
                  <span>Watch Floor Tour</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition-colors duration-200 group-hover:border-accent group-hover:bg-accent">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" aria-hidden="true" />
                  </span>
                </button>
              </m.div>
            </div>

            {/* MOBILE / TABLET (< lg): Dedicated Athlete Showcase Card Stage */}
            <div className="lg:hidden mt-2 space-y-3">
              <div className="relative h-[340px] xs:h-[380px] sm:h-[430px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#101010] shadow-card-3d">
                <img
                  src="/images/website/aura-gym-hero-athlete.jpg"
                  alt="Muscular athlete holding matte black dumbbells at Aura Gym"
                  className="h-full w-full object-cover object-[72%_top] sm:object-[66%_top] brightness-[0.96] contrast-[1.06]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101010]/70 sm:from-[#101010]/85 via-transparent to-transparent" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101010] via-transparent to-[#101010]/20" />

                {/* Tablet (sm+): Floating Glass Cards on clean left negative space */}
                <div className="hidden sm:block absolute top-4 left-4 max-w-[210px] space-y-2.5 z-10">
                  <Link
                    to="/programs"
                    className="block rounded-xl border border-white/15 bg-[#151515]/82 backdrop-blur-md px-3.5 py-2.5 shadow-lg"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      <span>Trending</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-white leading-snug line-clamp-1">
                      {featuredProgram.title}
                    </p>
                    <p className="text-[11px] text-text-secondary line-clamp-1">
                      {primaryHours ? `${primaryHours.days}: ${primaryHours.time}` : '05 AM – 11 PM Daily'}
                    </p>
                  </Link>

                  <Link
                    to="/plans"
                    className="block rounded-xl border border-white/15 bg-[#151515]/84 backdrop-blur-md px-3.5 py-2.5 shadow-lg"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                      <Flame className="h-3 w-3" />
                      <span>Active Tiers</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-white leading-snug">
                      {plans.length > 0 ? `${plans.length} Live Plans` : 'Flexible Plans'}
                      {lowestMonthlyRate ? ` • ${formatCurrencyINR(lowestMonthlyRate)}/mo` : ''}
                    </p>
                  </Link>
                </div>

                {/* Bottom Coach Avatar Social Proof Pill */}
                <Link
                  to="/trainers"
                  className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#141414]/82 backdrop-blur-md px-3.5 py-2.5 z-10"
                >
                  <div className="flex -space-x-2 shrink-0">
                    {coachAvatars.map((coach) => (
                      <img
                        key={coach.name}
                        src={coach.photo}
                        alt={coach.name}
                        className="h-8 w-8 rounded-full object-cover border border-white/25 ring-2 ring-[#101010]"
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-white truncate">
                      {trainers.length > 0
                        ? `Coached by ${trainers.length} Certified Trainers`
                        : 'Certified Strength Coaches'}
                    </p>
                    <p className="text-[10px] text-text-secondary truncate">
                      {programs.length || 6} programs • {galleryCount || 15}+ gallery views
                    </p>
                  </div>
                </Link>
              </div>

              {/* Compact Mobile (< sm) Cards Grid Below Image so Face Never Gets Covered */}
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:hidden">
                <Link
                  to="/programs"
                  className="rounded-xl border border-white/12 bg-[#151515]/90 px-3.5 py-3 shadow-md"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                    <span>Trending</span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-white line-clamp-1">{featuredProgram.title}</p>
                  <p className="text-[11px] text-text-secondary line-clamp-1">
                    {primaryHours ? `${primaryHours.days}: ${primaryHours.time}` : '05 AM – 11 PM Daily'}
                  </p>
                </Link>
                <Link
                  to="/plans"
                  className="rounded-xl border border-white/12 bg-[#151515]/90 px-3.5 py-3 shadow-md"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    <Flame className="h-3 w-3" />
                    <span>Active Tiers</span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-white">
                    {plans.length > 0 ? `${plans.length} Live Plans` : 'Flexible Plans'}
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    {lowestMonthlyRate ? `From ${formatCurrencyINR(lowestMonthlyRate)}/mo` : 'Instant Razorpay'}
                  </p>
                </Link>
              </div>
            </div>

            {/* DESKTOP (lg+): Floating 3D Frosted Glass Cards Over/Beside Athlete Silhouette */}
            <div className="hidden lg:flex lg:col-span-5 flex-col items-end justify-end min-h-[480px] perspective-1200">
              <div style={hudMotionStyle} className="w-full max-w-[390px] space-y-4 preserve-3d">
                {/* Floating Card 1 — TRENDING */}
                <m.div
                  initial={prefersReduced ? false : { opacity: 0, x: 24, y: 12 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="ml-auto mr-1 w-[236px]"
                >
                  <Tilt3DCard maxTilt={8} scale={1.03} glowColor="rgba(229, 57, 53, 0.24)" className="rounded-2xl">
                    <Link
                      to="/programs"
                      data-testid="hero-card-trending"
                      className="block rounded-2xl border border-white/15 bg-[#151515]/75 backdrop-blur-xl px-4 py-3.5 shadow-[0_22px_50px_rgba(0,0,0,0.72)] transition-colors hover:border-accent/55"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-text-secondary">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                          TRENDING
                        </span>
                        <Dumbbell className="h-3.5 w-3.5 text-accent/90" />
                      </div>
                      <p className="mt-1.5 font-display text-sm font-bold text-white leading-snug">
                        {featuredProgram.title}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
                        {primaryHours
                          ? `${primaryHours.days} • ${primaryHours.time}`
                          : 'Mon – Sat • 05:00 AM – 11:00 PM'}
                      </p>
                    </Link>
                  </Tilt3DCard>
                </m.div>

                {/* Floating Card 2 — LIVE STUDIO & PLANS (staggered diagonally left for 3D depth) */}
                <m.div
                  initial={prefersReduced ? false : { opacity: 0, x: 18, y: 20 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="mr-auto ml-4 w-[248px]"
                >
                  <Tilt3DCard maxTilt={8} scale={1.03} glowColor="rgba(229, 57, 53, 0.24)" className="rounded-2xl">
                    <Link
                      to="/plans"
                      data-testid="hero-card-plans"
                      className="block rounded-2xl border border-white/15 bg-[#151515]/82 backdrop-blur-xl px-4 py-3.5 shadow-[0_24px_54px_rgba(0,0,0,0.78)] transition-colors hover:border-accent/55"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                          <Sparkles className="h-3 w-3" />
                          LIVE MEMBERSHIP
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-text-secondary" />
                      </div>
                      <p className="mt-1.5 font-display text-sm font-bold text-white leading-snug">
                        {plans.length > 0
                          ? `${plans.length} Transparent Plans`
                          : 'Instant Online Activation'}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
                        {lowestMonthlyRate
                          ? `From ${formatCurrencyINR(lowestMonthlyRate)}/mo • Zero hidden fees`
                          : `${programs.length || 6} structured training tracks`}
                      </p>
                    </Link>
                  </Tilt3DCard>
                </m.div>

                {/* Bottom-Right Overlapping Coach Avatars Social Proof Pill */}
                <m.div
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="ml-auto pt-4"
                >
                  <Link
                    to="/trainers"
                    data-testid="hero-coaches-badge"
                    className="group flex flex-col items-end gap-2 rounded-2xl px-2 py-1 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex -space-x-2.5">
                      {coachAvatars.map((coach) => (
                        <img
                          key={coach.name}
                          src={coach.photo}
                          alt={coach.name}
                          className="h-10 w-10 rounded-full object-cover border border-white/30 ring-2 ring-[#101010] shadow-md transition-transform duration-200 group-hover:scale-105"
                        />
                      ))}
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-white group-hover:text-accent transition-colors">
                        {trainers.length > 0
                          ? `COACHED BY ${trainers.length} CERTIFIED TRAINERS`
                          : 'CERTIFIED STRENGTH COACHES'}
                      </p>
                      <p className="text-[11px] font-medium text-text-secondary">
                        {programs.length || 6} disciplines • {galleryCount > 0 ? `${galleryCount}+ floor views` : 'Calibrated facility'}
                      </p>
                    </div>
                  </Link>
                </m.div>
              </div>
            </div>
          </div>

          <div className="mt-8 hidden md:flex justify-center">
            <KineticScrollIndicator targetId="#gym-stats" />
          </div>
        </Container>
      </section>

      {/* Interactive Facility Floor Tour Modal triggered by Watch Floor Tour pill */}
      <Modal
        isOpen={tourOpen}
        onClose={() => setTourOpen(false)}
        title="Aura Gym — Facility & Training Floor Tour"
        subtitle="Explore our dedicated strength platforms, conditioning turf, and cardio deck."
        size="xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span>
                Slide {tourSlideIndex + 1} of {STUDIO_TOUR_SLIDES.length}
              </span>
              <span className="hidden sm:inline text-text-muted">• Use arrow keys to browse</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/gallery" onClick={() => setTourOpen(false)}>
                <Button variant="secondary" size="sm">
                  Full Gallery
                </Button>
              </Link>
              <Link to="/plans" onClick={() => setTourOpen(false)}>
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Membership Plans
                </Button>
              </Link>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#101010] aspect-[16/9]">
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101010]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-accent/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {activeSlide.zone}
                </span>
                <h3 className="mt-1.5 font-display text-lg sm:text-xl font-bold text-white">
                  {activeSlide.title}
                </h3>
                <p className="mt-1 max-w-2xl text-xs sm:text-sm text-text-secondary">
                  {activeSlide.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Previous gym zone"
              onClick={() =>
                setTourSlideIndex(
                  (prev) => (prev - 1 + STUDIO_TOUR_SLIDES.length) % STUDIO_TOUR_SLIDES.length
                )
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:border-accent hover:bg-accent"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next gym zone"
              onClick={() =>
                setTourSlideIndex((prev) => (prev + 1) % STUDIO_TOUR_SLIDES.length)
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition hover:border-accent hover:bg-accent"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {STUDIO_TOUR_SLIDES.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                onClick={() => setTourSlideIndex(idx)}
                className={`group overflow-hidden rounded-lg border text-left transition-all ${
                  idx === tourSlideIndex
                    ? 'border-accent ring-1 ring-accent/50 bg-surface-elevated'
                    : 'border-white/10 bg-surface-card opacity-70 hover:opacity-100'
                }`}
              >
                <div className="aspect-[16/9] overflow-hidden">
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="truncate px-2.5 py-1.5 text-[11px] font-semibold text-white">
                  {slide.zone}
                </p>
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
