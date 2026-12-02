import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Dumbbell,
  Flame,
  HeartPulse,
  Image as ImageIcon,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Youtube,
  Zap,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import SectionHeading from '../../components/layout/SectionHeading';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Accordion from '../../components/common/Accordion';
import Lightbox from '../../components/common/Lightbox';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import PricingCard from '../../components/membership/PricingCard';
import {
  AnimatedCounter,
  KineticScrollIndicator,
  OrbitalAccent,
  ParallaxLayer,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
  Tilt3DCard,
} from '../../components/motion/MotionPrimitives';
import { facilityInteriorImg, heroGymImg, strengthZoneImg } from '../../assets/images';
import { TRAINING_PROGRAMS } from '../../data/publicData';
import { publicService } from '../../services/publicService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { getOptimizedImageUrl } from '../../utils/cloudinaryUpload';
import { computePlanPricingMeta, formatCurrencyINR } from '../../utils/formatters';

const WHY_ICONS = {
  equipment: Dumbbell,
  trainers: UserCheck,
  environment: Sparkles,
  digital: ShieldCheck,
};

const PROGRAM_IMAGES = {
  'strength-training': '/images/website/aura-gym-power-rack-platforms.webp',
  'muscle-building': '/images/gallery/aura-gym-strength-machine-floor.webp',
  'fat-loss-conditioning': '/images/gallery/aura-gym-luxury-cardio-deck.webp',
  'functional-training': '/images/website/aura-gym-group-hiit-workout.webp',
  'personal-training': '/images/website/aura-gym-personal-trainer-squat-coaching.webp',
  'fitness-wellness': '/images/website/aura-gym-personal-training-functional-session.webp',
};

const PROGRAM_ICONS = {
  'strength-training': Dumbbell,
  'muscle-building': Layers,
  'fat-loss-conditioning': Flame,
  'functional-training': Activity,
  'personal-training': UserCheck,
  'fitness-wellness': HeartPulse,
};

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { settings, syncVersion, usingFallback } = useSettings();

  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const plansQuery = useAsyncData(() => publicService.getPlans(), [], [syncVersion]);
  const trainersQuery = useAsyncData(() => publicService.getTrainers(), [], [syncVersion]);
  const galleryQuery = useAsyncData(() => publicService.getGallery(), [], [syncVersion]);

  const plans = useMemo(
    () => (Array.isArray(plansQuery.data) ? plansQuery.data.filter((p) => p.isActive !== false) : []),
    [plansQuery.data]
  );
  const trainers = useMemo(
    () => (Array.isArray(trainersQuery.data) ? trainersQuery.data : []),
    [trainersQuery.data]
  );
  const galleryImages = useMemo(
    () => (Array.isArray(galleryQuery.data) ? galleryQuery.data.filter((item) => item.isPublished !== false) : []),
    [galleryQuery.data]
  );

  const previewTrainers = trainers.slice(0, 3);
  const previewGallery = galleryImages.slice(0, 5);
  const previewPlans = plans.slice(0, 3);
  const testimonials = Array.isArray(settings.testimonials) ? settings.testimonials : [];
  const whyChooseItems = Array.isArray(settings.whyChooseItems) ? settings.whyChooseItems : [];
  const programsList = Array.isArray(settings.trainingPrograms) && settings.trainingPrograms.length > 0
    ? settings.trainingPrograms
    : TRAINING_PROGRAMS;
  const vis = settings.sectionVisibility || {};
  const heroImage = getOptimizedImageUrl(
    settings.heroImages?.[0] || '/images/website/aura-gym-luxury-strength-studio-interior.webp' || heroGymImg
  );
  const aboutShowcaseImage = getOptimizedImageUrl(
    settings.aboutImages?.[0] || '/images/website/aura-gym-free-weights-dumbbell-zone.webp' || facilityInteriorImg
  );

  const homeFaqs = useMemo(() => {
    const categories = Array.isArray(settings.faqCategories) ? settings.faqCategories : [];
    const flat = categories.flatMap((cat) => (Array.isArray(cat.items) ? cat.items : []));
    return flat.slice(0, 7);
  }, [settings.faqCategories]);

  const lowestMonthlyRate = useMemo(() => {
    if (plans.length === 0) return null;
    const sorted = [...plans].sort((a, b) => a.price / (a.durationMonths || 1) - b.price / (b.durationMonths || 1));
    const lowest = sorted[0];
    return lowest ? Math.round(lowest.price / (lowest.durationMonths || 1)) : null;
  }, [plans]);

  const handlePlanSelect = (plan) => {
    if (!isAuthenticated) {
      navigate(`/register?plan=${encodeURIComponent(plan.slug)}`);
      return;
    }
    if (isAdmin) {
      navigate('/admin/plans');
      return;
    }
    navigate(`/checkout/${encodeURIComponent(plan.slug)}`);
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${settings.gymName} — Modern Strength, Conditioning & Online Memberships`}
        description="Train with purpose at Aura Gym. Explore our strength floor, coaching team, facility gallery, and transparent Monthly, Half-Yearly, and Yearly memberships."
        path="/"
      />

      {/* SECTION 1 — CINEMATIC HERO */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden bg-surface-lowest border-b border-border-subtle">
        <ParallaxLayer speed={0.14} maxOffset={52} className="absolute inset-0">
          <img
            src={heroImage}
            alt="Aura Gym dark luxury strength floor with power racks and calibrated weights"
            className="h-full w-full object-cover object-center opacity-50"
          />
        </ParallaxLayer>

        <div className="pointer-events-none absolute inset-0 bg-grid-architectural opacity-60" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-canvas via-canvas/85 to-canvas/55" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-canvas via-transparent to-canvas/45" />
        <div className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[420px] rounded-full bg-accent/15 blur-[130px]" />

        <Container className="relative z-10 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Copy */}
            <div className="lg:col-span-7 text-left">
              <m.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <Badge variant="accent" dot nowrap={false} className="mb-5">
                  {usingFallback
                    ? 'Strength • Conditioning • Preview Content'
                    : settings.heroBadgeText || 'Strength • Conditioning • Digital Member Portal'}
                </Badge>
              </m.div>

              <m.h1
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-3xl xs:text-display-sm sm:text-5xl md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words"
              >
                {settings.heroTitle || 'BUILD YOUR STRONGER SELF.'}
              </m.h1>

              <m.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-2xl text-body-lg md:text-xl text-text-secondary leading-relaxed"
              >
                {settings.heroSubtitle ||
                  'Train with purpose. Build strength. Improve endurance. Become the strongest version of yourself at Aura Gym.'}
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center gap-3.5"
              >
                <Link to={settings.ctaLink || '/plans'} className="w-full xs:w-auto">
                  <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                    {settings.ctaText || 'Join Aura Gym'}
                  </Button>
                </Link>
                <Link to={settings.secondaryCtaLink || '/services'} className="w-full xs:w-auto">
                  <Button variant="secondary" size="lg" fullWidth>
                    {settings.secondaryCtaText || 'Explore Our Facility'}
                  </Button>
                </Link>
              </m.div>
            </div>

            {/* Hero Right 3D Floating Telemetry Stack */}
            <div className="lg:col-span-5">
              <m.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4 perspective-1200"
              >
                <Tilt3DCard maxTilt={5} scale={1.015} className="rounded-xl">
                  <Card variant="glass" padding="md" className="border-white/10">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-label-sm uppercase tracking-widest text-accent font-bold">
                          Live Membership Access
                        </span>
                        <h2 className="mt-1 font-display text-headline-sm text-text-primary">
                          {plans.length > 0
                            ? `${plans.length} Transparent Plans Ready`
                            : 'Online Membership Portal'}
                        </h2>
                      </div>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/35 text-accent">
                        <Zap className="h-5 w-5" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-body-md text-text-secondary">
                      {lowestMonthlyRate
                        ? `Starting from ${formatCurrencyINR(lowestMonthlyRate)}/mo equivalent on calendar-month plans.`
                        : 'Monthly, Half-Yearly, and Yearly tiers with server-verified Razorpay activation.'}
                    </p>
                    <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-caption">
                      <span className="inline-flex items-center gap-1.5 text-status-success font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Razorpay Instant Verification
                      </span>
                      <span className="text-text-muted">Asia/Kolkata Timezone</span>
                    </div>
                  </Card>
                </Tilt3DCard>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                  <Tilt3DCard maxTilt={4} className="rounded-xl">
                    <Card variant="glass" padding="sm" className="h-full border-white/10">
                      <div className="flex items-center gap-2.5 text-accent text-label-sm uppercase tracking-wider font-bold">
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>Training Hours</span>
                      </div>
                      <div className="mt-2 space-y-1 text-caption text-text-secondary">
                        {settings.openingHoursList.slice(0, 2).map((item) => (
                          <p key={item.days} className="tabular-nums">
                            <span className="text-text-primary font-medium">{item.days}:</span> {item.time}
                          </p>
                        ))}
                      </div>
                    </Card>
                  </Tilt3DCard>

                  <Tilt3DCard maxTilt={4} className="rounded-xl">
                    <Card variant="glass" padding="sm" className="h-full border-white/10">
                      <div className="flex items-center gap-2.5 text-accent text-label-sm uppercase tracking-wider font-bold">
                        <CalendarClock className="h-4 w-4 shrink-0" />
                        <span>Smart Renewals</span>
                      </div>
                      <p className="mt-2 text-caption text-text-secondary leading-relaxed">
                        Renewing before expiry queues your next term without losing remaining days.
                      </p>
                    </Card>
                  </Tilt3DCard>
                </div>
              </m.div>
            </div>
          </div>

          <div className="mt-10 hidden sm:flex justify-center">
            <KineticScrollIndicator targetId="#gym-stats" />
          </div>
        </Container>
      </section>

      {/* SECTION 2 — VERIFIED GYM STATISTICS */}
      {vis.showStats !== false && (
      <section id="gym-stats" className="py-12 md:py-14 bg-canvas border-b border-border-divider">
        <Container>
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <StaggerItem>
              <Card variant="default" hover padding="md" className="h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-sm uppercase tracking-widest text-text-muted font-bold">
                    Training Programs
                  </span>
                  <Dumbbell className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-display-sm font-extrabold text-text-primary">
                  <AnimatedCounter value={TRAINING_PROGRAMS.length} />
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  Structured strength, conditioning & coaching tracks
                </p>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card variant="default" hover padding="md" className="h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-sm uppercase tracking-widest text-text-muted font-bold">
                    Active Plans
                  </span>
                  <CreditCard className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-display-sm font-extrabold text-text-primary">
                  <AnimatedCounter value={plans.length} />
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  Live MongoDB tiers with calendar-month billing
                </p>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card variant="default" hover padding="md" className="h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-sm uppercase tracking-widest text-text-muted font-bold">
                    Published Coaches
                  </span>
                  <Users className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-display-sm font-extrabold text-text-primary">
                  <AnimatedCounter value={trainers.length} />
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  {trainers.length > 0
                    ? 'Active floor trainers in database'
                    : 'Manageable directly via Admin Portal'}
                </p>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card variant="default" hover padding="md" className="h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-sm uppercase tracking-widest text-text-muted font-bold">
                    Member Portal
                  </span>
                  <ShieldCheck className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-headline-lg font-extrabold text-text-primary">
                  24/7 Access
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  Check expiry dates, renewals & payment receipts online
                </p>
              </Card>
            </StaggerItem>
          </StaggerGrid>
        </Container>
      </section>
      )}

      {/* SECTION 3 — ABOUT AURA GYM */}
      {vis.showAbout !== false && (
      <section id="about" className="py-16 md:py-24 bg-canvas">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <ScrollReveal direction="left" className="lg:col-span-6 relative">
              <div className="pointer-events-none absolute -inset-2 rounded-2xl bg-accent/10 blur-2xl opacity-60" />
              <Tilt3DCard maxTilt={4} className="relative rounded-xl">
                <div className="overflow-hidden rounded-xl border border-white/10 aspect-[16/10] bg-surface-card shadow-card-3d">
                  <img
                    src={aboutShowcaseImage}
                    alt="Aura Gym free weights zone and architectural training floor"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </Tilt3DCard>
            </ScrollReveal>

            <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6 space-y-5">
              <SectionHeading
                eyebrow="About Aura Gym"
                title="Strength, Discipline & Personal Growth"
                subtitle="At Aura Gym, fitness is more than a workout. It's a commitment to strength, discipline, consistency and personal growth. Our training environment is designed to help you build healthier habits, improve performance and achieve your fitness goals."
              />

              {settings.aboutContent && (
                <p className="text-body-md text-text-secondary leading-relaxed">
                  {settings.aboutContent}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <Card variant="secondary" padding="sm">
                  <p className="text-label-sm uppercase tracking-wider text-accent font-bold">Our Mission</p>
                  <p className="mt-1.5 text-caption text-text-secondary leading-relaxed">
                    {settings.aboutMission}
                  </p>
                </Card>
                <Card variant="secondary" padding="sm">
                  <p className="text-label-sm uppercase tracking-wider text-accent font-bold">Philosophy</p>
                  <p className="mt-1.5 text-caption text-text-secondary leading-relaxed">
                    {settings.aboutPhilosophy}
                  </p>
                </Card>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/about">
                  <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Our Story & Facility
                  </Button>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>
      )}

      {/* SECTION 4 — TRAINING PROGRAMS */}
      {vis.showPrograms !== false && (
      <section id="programs" className="py-16 md:py-24 bg-surface-lowest border-y border-border-divider">
        <Container>
          <ScrollReveal>
            <SectionHeading
              eyebrow="Training Programs"
              title="Focused Disciplines For Every Goal"
              subtitle="From progressive barbell strength to sustained metabolic conditioning and floor coaching support."
              action={
                <Link to="/services">
                  <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Explore All Programs
                  </Button>
                </Link>
              }
            />
          </ScrollReveal>

          <StaggerGrid className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {programsList.map((program) => {
              const Icon = PROGRAM_ICONS[program.id] || Dumbbell;
              const progImg = program.image || PROGRAM_IMAGES[program.id] || '/images/website/aura-gym-power-rack-platforms.webp';
              return (
                <StaggerItem key={program.id || program.title}>
                  <Tilt3DCard maxTilt={5} className="h-full rounded-xl">
                    <Card padding="none" hover className="h-full flex flex-col justify-between overflow-hidden group">
                      <div className="relative aspect-[16/9] bg-surface-elevated overflow-hidden">
                        <img
                          src={getOptimizedImageUrl(progImg)}
                          alt={`${program.title} training area at Aura Gym`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-card via-black/25 to-transparent" />
                        <div className="absolute top-3 right-3">
                          <Badge variant="neutral">{program.category}</Badge>
                        </div>
                        <span className="absolute bottom-3 left-4 flex h-10 w-10 items-center justify-center rounded-lg bg-surface-overlay/90 border border-accent/35 text-accent backdrop-blur-sm">
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-display text-headline-sm text-text-primary">{program.title}</h3>
                          <p className="mt-2 text-body-md text-text-secondary leading-relaxed">{program.description}</p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-border-divider flex items-center justify-between text-caption">
                          <Link to="/training-programs" className="text-accent hover:text-accent-hover font-semibold inline-flex items-center gap-1">
                            Program Details <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </Card>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </Container>
      </section>
      )}

      {/* SECTION 5 — WHY CHOOSE AURA GYM */}
      {vis.showWhyChoose !== false && (
      <section className="py-16 md:py-24 bg-canvas">
        <Container>
          <ScrollReveal>
            <SectionHeading
              align="center"
              eyebrow="Why Choose Aura Gym"
              title="Designed Around Real Training Consistency"
              subtitle="Clean hardware, structured training space, supportive floor guidance, and zero surprise billing terms."
            />
          </ScrollReveal>

          <StaggerGrid className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {whyChooseItems.map((item, idx) => {
              const Icon = WHY_ICONS[item.id] || Dumbbell;
              return (
                <StaggerItem key={item.id || item.title || idx}>
                  <Tilt3DCard maxTilt={5} className="h-full rounded-xl">
                    <Card hover className="h-full flex flex-col justify-between">
                      <div>
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-display text-title-lg text-text-primary">{item.title}</h3>
                        <p className="mt-2 text-body-md text-text-secondary leading-relaxed">{item.description}</p>
                      </div>
                      <div className="mt-5 pt-3 border-t border-border-divider">
                        <span className="text-label-sm uppercase tracking-wider text-text-muted">{item.tag}</span>
                      </div>
                    </Card>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>

          <ScrollReveal delay={0.12} className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 overflow-hidden rounded-xl border border-white/10 aspect-[16/9] bg-surface-card">
              <img
                src="/images/website/aura-gym-power-rack-platforms.webp"
                alt="Aura Gym calibrated strength racks and competition weight plates"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <Card variant="elevated" padding="lg" className="lg:col-span-5 space-y-4">
              <Badge variant="accent">Built For Everyday Athletes</Badge>
              <h3 className="font-display text-headline-md text-text-primary">
                Supportive Floor Atmosphere Without Distractions
              </h3>
              <ul className="space-y-2.5 text-body-md text-text-secondary">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-1" />
                  <span>Structured routines across free weights, machines, and turf lanes</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-1" />
                  <span>Flexible Monthly, Half-Yearly, and Yearly plans managed online</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-1" />
                  <span>Direct floor support and transparent Asia/Kolkata expiry tracking</span>
                </li>
              </ul>
            </Card>
          </ScrollReveal>
        </Container>
      </section>
      )}

      {/* SECTION 6 — TRAINERS PREVIEW */}
      {vis.showTrainers !== false && (
      <section className="py-16 md:py-24 bg-surface-lowest border-y border-border-divider">
        <Container>
          <ScrollReveal>
            <SectionHeading
              eyebrow="Coaching Team"
              title="Meet The Coaches"
              subtitle="Floor trainers supporting safe mechanics, strength progression, and consistent habits."
              action={
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link to="/training-programs">
                    <Button variant="ghost" size="sm">
                      Training Programs
                    </Button>
                  </Link>
                  <Link to="/trainers">
                    <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View All Trainers
                    </Button>
                  </Link>
                </div>
              }
            />
          </ScrollReveal>

          {trainersQuery.loading ? (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((idx) => (
                <Card key={idx} padding="lg" className="space-y-4">
                  <Skeleton className="h-48 w-full rounded-lg" />
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-4 w-28" />
                </Card>
              ))}
            </div>
          ) : trainersQuery.error ? (
            <ErrorState
              title="Unable to Load Trainers"
              message={trainersQuery.error}
              onRetry={trainersQuery.reload}
              className="mt-10"
            />
          ) : previewTrainers.length === 0 ? (
            <EmptyState
              icon={<UserCheck className="h-7 w-7 text-text-muted" />}
              title="No Trainers Published Yet"
              description="Active trainer profiles created in the Admin Dashboard will automatically appear here with bios and specializations."
              actionLabel="Go to Trainers Page"
              onAction={() => navigate('/trainers')}
              className="mt-10"
            />
          ) : (
            <StaggerGrid className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewTrainers.map((trainer) => {
                const hasVerifiedExp =
                  typeof trainer.experienceYears === 'number' && trainer.experienceYears > 0;
                return (
                  <StaggerItem key={trainer._id || trainer.id}>
                    <Tilt3DCard maxTilt={5} className="h-full rounded-xl">
                      <Card padding="none" hover className="overflow-hidden h-full flex flex-col">
                        <div className="relative aspect-[4/3] bg-surface-elevated overflow-hidden">
                          {trainer.image ? (
                            <img
                              src={trainer.image}
                              alt={`${trainer.name} — ${trainer.specialization}`}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-slow hover:scale-105"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-surface-elevated to-surface-lowest">
                              <Avatar name={trainer.name} size="xl" ring />
                            </div>
                          )}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-card via-transparent to-transparent" />
                          <div className="absolute top-3 left-3">
                            <Badge variant="accent">{trainer.specialization}</Badge>
                          </div>
                        </div>

                          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div>
                            <h3 className="font-display text-headline-sm text-text-primary">{trainer.name}</h3>
                            <p className="mt-0.5 text-caption text-accent uppercase tracking-wider font-semibold">
                              {trainer.designation || 'Coaching Team'}
                            </p>
                            {hasVerifiedExp && (
                              <p className="mt-1 text-caption text-text-muted tabular-nums">
                                {trainer.experienceYears} year{trainer.experienceYears === 1 ? '' : 's'} experience
                              </p>
                            )}
                            {trainer.description && (
                              <p className="mt-3 text-body-md text-text-secondary line-clamp-3 leading-relaxed">
                                {trainer.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-border-divider flex items-center justify-between gap-2">
                            <Link to={`/trainers/${trainer.slug || trainer._id || trainer.id}`}>
                              <Button variant="secondary" size="sm">
                                View Profile
                              </Button>
                            </Link>
                            <Link
                              to="/training-programs"
                              className="text-caption text-text-secondary hover:text-accent transition-colors"
                            >
                              Explore Programs →
                            </Link>
                          </div>
                        </div>
                      </Card>
                    </Tilt3DCard>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </Container>
      </section>
      )}

      {/* SECTION 7 — GYM GALLERY PREVIEW */}
      {vis.showGallery !== false && (
      <section className="py-16 md:py-24 bg-canvas">
        <Container>
          <ScrollReveal>
            <SectionHeading
              eyebrow="Facility Gallery"
              title="Inside The Training Floor"
              subtitle="Browse real photography of Aura Gym equipment, lifting stations, and conditioning spaces."
              action={
                <Link to="/gallery">
                  <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    View Full Gallery
                  </Button>
                </Link>
              }
            />
          </ScrollReveal>

          {galleryQuery.loading ? (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx} padding="none" className="overflow-hidden">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                </Card>
              ))}
            </div>
          ) : galleryQuery.error ? (
            <ErrorState
              title="Unable to Load Gallery"
              message={galleryQuery.error}
              onRetry={galleryQuery.reload}
              className="mt-10"
            />
          ) : previewGallery.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-7 w-7 text-text-muted" />}
              title="No Gallery Photos Published Yet"
              description="Gym floor and equipment photography uploaded by the administrator will appear in this gallery preview."
              actionLabel="Open Gallery Page"
              onAction={() => navigate('/gallery')}
              className="mt-10"
            />
          ) : (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-4">
              {previewGallery.map((item, idx) => {
                const isLead = idx === 0;
                return (
                  <button
                    key={item._id || item.id || idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={
                      isLead
                        ? 'md:col-span-6 md:row-span-2 group relative overflow-hidden rounded-xl border border-border-subtle bg-surface-card text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent min-h-[260px]'
                        : 'md:col-span-3 group relative overflow-hidden rounded-xl border border-border-subtle bg-surface-card text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent aspect-[16/11]'
                    }
                  >
                    <img
                      src={getOptimizedImageUrl(item.thumbnailUrl || item.imageUrl)}
                      alt={item.altText || item.caption}
                      width={item.width || undefined}
                      height={item.height || undefined}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 space-y-1.5">
                      {item.category && <Badge variant="neutral">{item.category}</Badge>}
                      {item.title && <p className="font-display text-title-md text-white">{item.title}</p>}
                      <p className="text-body-md font-medium text-white/90 line-clamp-2">{item.caption}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Container>
      </section>
      )}

      {/* SECTION 8 — MEMBERSHIP PLANS */}
      {vis.showPlans !== false && (
      <section id="plans" className="py-16 md:py-24 bg-surface-lowest border-y border-border-divider">
        <Container>
          <ScrollReveal>
            <SectionHeading
              align="center"
              eyebrow="Membership Pricing"
              title="Choose Your Membership Tier"
              subtitle="Live database pricing with calendar-month validity in Asia/Kolkata timezone and instant Razorpay checkout."
            />
          </ScrollReveal>

          {plansQuery.loading ? (
            <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
              {[1, 2, 3].map((idx) => (
                <Card key={idx} padding="lg" className="space-y-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-44" />
                  <Skeleton className="h-12 w-32" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-11 w-full" />
                </Card>
              ))}
            </div>
          ) : plansQuery.error ? (
            <ErrorState
              title="Unable to Load Membership Plans"
              message={plansQuery.error}
              onRetry={plansQuery.reload}
              className="mt-12"
            />
          ) : previewPlans.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-7 w-7 text-text-muted" />}
              title="No Active Membership Plans Available"
              description="Membership plans published by the administrator will appear here automatically."
              actionLabel="Contact Concierge"
              onAction={() => navigate('/contact')}
              className="mt-12"
            />
          ) : (
            <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
              {previewPlans.map((plan, idx) => {
                const monthsLabel = `${plan.durationMonths} calendar month${plan.durationMonths > 1 ? 's' : ''}`;
                const { originalPrice, discountLabel } = computePlanPricingMeta(plan, plans);
                return (
                  <PricingCard
                    key={plan._id || plan.slug}
                    tierLabel={
                      plan.isPopular
                        ? `Tier ${String(idx + 1).padStart(2, '0')} // Recommended`
                        : `Tier ${String(idx + 1).padStart(2, '0')}`
                    }
                    name={plan.name}
                    description={plan.description || ''}
                    price={plan.price}
                    originalPrice={originalPrice}
                    discountLabel={discountLabel}
                    isPopular={Boolean(plan.isPopular)}
                    billingPeriodLabel={`/ ${monthsLabel}`}
                    benefits={Array.isArray(plan.benefits) ? plan.benefits : []}
                    footnote={`${monthsLabel} • Server time (Asia/Kolkata)`}
                    ctaText={`Choose ${plan.name.split(' ')[0]}`}
                    onSelect={() => handlePlanSelect(plan)}
                  />
                );
              })}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link to="/plans">
              <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Compare All Plan Benefits
              </Button>
            </Link>
          </div>
        </Container>
      </section>
      )}

      {/* SECTION 9 — TESTIMONIALS */}
      {vis.showTestimonials !== false && (
      <section className="py-16 md:py-24 bg-canvas">
        <Container>
          <ScrollReveal>
            <SectionHeading
              align="center"
              eyebrow="Member Voices"
              title="Community Experiences"
              subtitle="Verified member feedback published directly from Aura Gym administration."
            />
          </ScrollReveal>

          {testimonials.length === 0 ? (
            <EmptyState
              icon={<Quote className="h-7 w-7 text-text-muted" />}
              title="Verified Member Stories Coming Soon"
              description="Real member reviews published through Website Settings will be showcased in this section."
              className="mt-10"
            />
          ) : (
            <StaggerGrid className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map((item, idx) => (
                <StaggerItem key={item._id || item.id || idx}>
                  <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                    <Card hover className="h-full flex flex-col justify-between">
                      <div>
                        <Quote className="h-6 w-6 text-accent/70 mb-4" />
                        <p className="text-body-lg text-text-primary leading-relaxed">“{item.quote}”</p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-border-divider">
                        <p className="font-display text-title-md text-text-primary">{item.author}</p>
                        {item.meta && <p className="text-caption text-text-muted">{item.meta}</p>}
                      </div>
                    </Card>
                  </Tilt3DCard>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </Container>
      </section>
      )}

      {/* SECTION 10 — FAQ */}
      {vis.showFaq !== false && (
      <section className="py-16 md:py-24 bg-surface-lowest border-y border-border-divider">
        <Container size="md">
          <ScrollReveal>
            <SectionHeading
              align="center"
              eyebrow="Quick Answers"
              title="Frequently Asked Questions"
              subtitle="Key policies on joining Aura Gym, calendar-month expiries, renewals, and online payments."
            />
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <Accordion items={homeFaqs} className="mt-10" />
          </ScrollReveal>

          <div className="mt-8 text-center">
            <Link to="/faq">
              <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Read All FAQs
              </Button>
            </Link>
          </div>
        </Container>
      </section>
      )}

      {/* SECTION 11 — FINAL CTA */}
      {vis.showFinalCta !== false && (
      <section className="relative py-20 md:py-28 bg-canvas overflow-hidden">
        <OrbitalAccent className="absolute inset-0 flex items-center justify-center opacity-50" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />
        <Container size="md" className="relative z-10 text-center">
          <ScrollReveal>
            <Badge variant="accent" dot className="mb-5">
              Start Training Today
            </Badge>
            <h2 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              {settings.finalCta?.title || 'YOUR FITNESS JOURNEY STARTS HERE.'}
            </h2>
            <p className="mt-4 max-w-xl mx-auto text-body-lg text-text-secondary leading-relaxed">
              {settings.finalCta?.description ||
                'Take the first step toward a stronger, healthier and more confident you.'}
            </p>
            <div className="mt-8 flex flex-col xs:flex-row flex-wrap items-stretch xs:items-center justify-center gap-3.5">
              <Link to={settings.finalCta?.primaryLink || '/plans'} className="w-full xs:w-auto">
                <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {settings.finalCta?.primaryText || 'Join Aura Gym'}
                </Button>
              </Link>
              <Link to={settings.finalCta?.secondaryLink || '/contact'} className="w-full xs:w-auto">
                <Button variant="secondary" size="lg" fullWidth>
                  {settings.finalCta?.secondaryText || 'Contact Us'}
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-caption text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-accent" />
                {settings.address}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-accent" />
                {settings.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-accent" />
                {settings.email}
              </span>
            </div>
          </ScrollReveal>
        </Container>
      </section>
      )}

      {/* Trainer Dossier Modal */}
      <Modal
        isOpen={Boolean(selectedTrainer)}
        onClose={() => setSelectedTrainer(null)}
        title={selectedTrainer?.name || 'Trainer Profile'}
        subtitle={selectedTrainer?.specialization || ''}
        size="md"
        footer={
          <div className="flex flex-wrap gap-2.5 w-full justify-end">
            <Button variant="secondary" onClick={() => setSelectedTrainer(null)}>
              Close
            </Button>
            <Link to="/contact" onClick={() => setSelectedTrainer(null)}>
              <Button variant="primary">Inquire With Coach</Button>
            </Link>
          </div>
        }
      >
        {selectedTrainer && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar src={selectedTrainer.image} name={selectedTrainer.name} size="xl" ring />
              <div>
                <Badge variant="accent">{selectedTrainer.specialization}</Badge>
                {typeof selectedTrainer.experienceYears === 'number' && selectedTrainer.experienceYears > 0 && (
                  <p className="mt-2 text-caption text-text-secondary tabular-nums">
                    Verified Experience: {selectedTrainer.experienceYears} year
                    {selectedTrainer.experienceYears === 1 ? '' : 's'}
                  </p>
                )}
              </div>
            </div>
            {selectedTrainer.description && (
              <p className="text-body-md text-text-secondary leading-relaxed">{selectedTrainer.description}</p>
            )}
            {(selectedTrainer.socialLinks?.instagram ||
              selectedTrainer.socialLinks?.linkedin ||
              selectedTrainer.socialLinks?.youtube) && (
              <div className="flex items-center gap-2.5 pt-2 border-t border-border-divider">
                {selectedTrainer.socialLinks?.instagram && (
                  <a
                    href={selectedTrainer.socialLinks.instagram}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="p-2 rounded-lg border border-border-subtle hover:border-accent text-text-secondary hover:text-text-primary"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                )}
                {selectedTrainer.socialLinks?.linkedin && (
                  <a
                    href={selectedTrainer.socialLinks.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                    className="p-2 rounded-lg border border-border-subtle hover:border-accent text-text-secondary hover:text-text-primary"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {selectedTrainer.socialLinks?.youtube && (
                  <a
                    href={selectedTrainer.socialLinks.youtube}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="YouTube"
                    className="p-2 rounded-lg border border-border-subtle hover:border-accent text-text-secondary hover:text-text-primary"
                  >
                    <Youtube className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Gallery Preview Lightbox */}
      <Lightbox
        items={previewGallery}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(-1)}
        onNavigate={setLightboxIndex}
      />
    </PublicLayout>
  );
}
