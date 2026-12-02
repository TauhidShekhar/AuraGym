import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Instagram,
  Linkedin,
  Search,
  Sparkles,
  Star,
  UserCheck,
  Youtube,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Skeleton from '../../components/common/Skeleton';
import Input from '../../components/forms/Input';
import EnrollmentBookingModal from '../../components/training/EnrollmentBookingModal';
import { ParallaxLayer, ScrollReveal, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { strengthZoneImg } from '../../assets/images';
import { publicService } from '../../services/publicService';
import { trainingService } from '../../services/trainingService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useSettings } from '../../context/SettingsContext';
import { cn } from '../../utils/cn';

export default function TrainersPage() {
  const { syncVersion } = useSettings();
  const trainersQuery = useAsyncData(() => publicService.getTrainers(), [], [syncVersion]);
  const categoriesQuery = useAsyncData(() => trainingService.getCategories(), [], [syncVersion]);

  const trainers = useMemo(
    () => (Array.isArray(trainersQuery.data) ? trainersQuery.data : []),
    [trainersQuery.data]
  );
  const categories = useMemo(
    () => (Array.isArray(categoriesQuery.data) ? categoriesQuery.data : []),
    [categoriesQuery.data]
  );

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingTrainerId, setBookingTrainerId] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);

  const categoryPills = useMemo(() => {
    const dbNames = categories.map((c) => c.name);
    const specNames = trainers.flatMap((t) => [t.specialization, ...(Array.isArray(t.categories) ? t.categories : [])]).filter(Boolean);
    const merged = Array.from(new Set([...dbNames, ...specNames]));
    return ['All', ...merged];
  }, [categories, trainers]);

  const visibleTrainers = useMemo(() => {
    return trainers.filter((t) => {
      const catMatch =
        selectedCategory === 'All' ||
        String(t.specialization || '').toLowerCase() === selectedCategory.toLowerCase() ||
        (Array.isArray(t.categories) && t.categories.some((c) => c.toLowerCase() === selectedCategory.toLowerCase()));

      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.designation || '').toLowerCase().includes(q) ||
        String(t.specialization || '').toLowerCase().includes(q) ||
        (Array.isArray(t.skills) && t.skills.some((s) => s.toLowerCase().includes(q)));

      return catMatch && searchMatch;
    });
  }, [trainers, selectedCategory, searchQuery]);

  const openBookForTrainer = (trainer) => {
    setBookingTrainerId(trainer?._id || '');
    setBookingOpen(true);
  };

  return (
    <PublicLayout>
      <SeoHead
        title="Meet Your Fitness Coach — Aura Gym Personal Training"
        description="Your fitness journey deserves the right guidance. Choose your expert trainer, follow a personalized plan and achieve your fitness goals with Aura Gym."
        path="/trainers"
      />

      {/* Cinematic Coaching Hero */}
      <section className="relative py-16 md:py-24 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.14} maxOffset={40} className="absolute inset-0">
          <img
            src="/images/website/aura-gym-personal-trainer-squat-coaching.webp"
            alt="Aura Gym coach guiding barbell squat training"
            className="h-full w-full object-cover object-center opacity-35"
          />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-canvas/60" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />

        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Expert Coaching & Personal Training
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              MEET YOUR FITNESS COACH
            </h1>
            <p className="mt-4 text-body-lg md:text-xl text-text-secondary max-w-2xl leading-relaxed">
              Your fitness journey deserves the right guidance. Choose your expert trainer, follow a personalized plan and achieve your fitness goals with Aura Gym.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#trainers-directory">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Find Your Trainer
                </Button>
              </a>
              <Link to="/training-programs">
                <Button variant="secondary" leftIcon={<Sparkles className="h-4 w-4" />}>
                  Explore Training Programs
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Filters & Trainers Directory */}
      <section id="trainers-directory" className="py-14 md:py-20 bg-canvas">
        <Container className="space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {categoryPills.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      'relative min-h-[38px] rounded-lg px-3.5 py-1.5 text-caption font-semibold border transition-colors',
                      isActive
                        ? 'text-canvas border-white'
                        : 'bg-surface-card text-text-secondary border-border-subtle hover:bg-surface-elevated hover:text-text-primary'
                    )}
                  >
                    {isActive && (
                      <m.span
                        layoutId="trainer-cat-pill"
                        className="absolute inset-0 rounded-lg bg-white -z-0"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full lg:w-72 shrink-0">
              <Input
                placeholder="Search coach name or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
          </div>

          {trainersQuery.error ? (
            <ErrorState title="Unable to Load Trainers" message={trainersQuery.error} onRetry={trainersQuery.reload} />
          ) : trainersQuery.loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((idx) => (
                <Skeleton key={idx} className="h-[460px] w-full rounded-xl" variant="card" />
              ))}
            </div>
          ) : visibleTrainers.length === 0 ? (
            <EmptyState
              icon={<UserCheck className="h-7 w-7 text-text-muted" />}
              title={trainers.length === 0 ? 'No Trainers Published Yet' : 'No Matching Coaches'}
              description={
                trainers.length === 0
                  ? 'Trainers created and published in the Admin Panel will appear here automatically.'
                  : 'Try another category or clear your search filter.'
              }
              actionLabel={trainers.length > 0 ? 'Reset Filters' : undefined}
              onAction={
                trainers.length > 0
                  ? () => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleTrainers.map((trainer, idx) => (
                <ScrollReveal key={trainer._id || trainer.slug} delay={Math.min(idx * 0.06, 0.3)}>
                  <Tilt3DCard maxTilt={5} className="h-full rounded-xl">
                    <Card padding="none" className="h-full flex flex-col justify-between overflow-hidden group border-white/10 hover:border-accent/40 transition-colors">
                      <div>
                        {/* Portrait Frame */}
                        <div className="relative aspect-[4/3] overflow-hidden bg-surface-elevated">
                          {trainer.image ? (
                            <img
                              src={trainer.image}
                              alt={trainer.name}
                              loading="lazy"
                              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-surface-secondary text-text-muted">
                              <UserCheck className="h-14 w-14 opacity-40" />
                            </div>
                          )}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-card via-transparent to-black/25" />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            {trainer.featured && (
                              <Badge variant="solidAccent" className="shadow">
                                <Star className="h-3 w-3 mr-1 inline fill-current" /> Featured Coach
                              </Badge>
                            )}
                            {typeof trainer.experienceYears === 'number' && trainer.experienceYears > 0 && (
                              <Badge variant="neutral" className="bg-canvas/85 backdrop-blur">
                                {trainer.experienceYears}+ Yrs Exp
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Coach Info */}
                        <div className="p-5 sm:p-6 space-y-3">
                          <div>
                            <h2 className="font-display text-headline-sm text-text-primary">
                              {trainer.name}
                            </h2>
                            <p className="text-label-md text-accent font-semibold mt-0.5">
                              {trainer.designation || trainer.specialization}
                            </p>
                            {trainer.designation && (
                              <p className="text-caption text-text-muted mt-0.5">{trainer.specialization}</p>
                            )}
                          </div>

                          <p className="text-body-md text-text-secondary line-clamp-3 leading-relaxed">
                            {trainer.shortIntro || trainer.description}
                          </p>

                          {Array.isArray(trainer.certifications) && trainer.certifications.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {trainer.certifications.slice(0, 3).map((cert) => (
                                <Badge key={cert} variant="neutral" className="text-[11px]">
                                  <Award className="h-3 w-3 mr-1 inline text-accent" />
                                  {cert}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {Array.isArray(trainer.programs) && trainer.programs.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {trainer.programs.slice(0, 3).map((prog) => (
                                <span
                                  key={prog}
                                  className="inline-flex items-center gap-1 rounded bg-surface-secondary border border-border-divider px-2 py-0.5 text-[11px] text-text-secondary"
                                >
                                  <CheckCircle2 className="h-3 w-3 text-accent" /> {prog}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Touch-friendly visible action footer */}
                      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-border-divider space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                          <Link to={`/trainers/${trainer.slug || trainer._id}`} className="w-full">
                            <Button variant="secondary" size="sm" fullWidth>
                              View Profile
                            </Button>
                          </Link>
                          <Button
                            variant="primary"
                            size="sm"
                            fullWidth
                            leftIcon={<CalendarCheck className="h-3.5 w-3.5" />}
                            onClick={() => openBookForTrainer(trainer)}
                          >
                            Book Training
                          </Button>
                        </div>

                        {(trainer.socialLinks?.instagram || trainer.socialLinks?.linkedin || trainer.socialLinks?.youtube) && (
                          <div className="flex items-center gap-2 pt-1 text-text-muted">
                            {trainer.socialLinks.instagram && (
                              <a href={trainer.socialLinks.instagram} target="_blank" rel="noreferrer" aria-label={`${trainer.name} Instagram`} className="hover:text-accent">
                                <Instagram className="h-4 w-4" />
                              </a>
                            )}
                            {trainer.socialLinks.linkedin && (
                              <a href={trainer.socialLinks.linkedin} target="_blank" rel="noreferrer" aria-label={`${trainer.name} LinkedIn`} className="hover:text-accent">
                                <Linkedin className="h-4 w-4" />
                              </a>
                            )}
                            {trainer.socialLinks.youtube && (
                              <a href={trainer.socialLinks.youtube} target="_blank" rel="noreferrer" aria-label={`${trainer.name} YouTube`} className="hover:text-accent">
                                <Youtube className="h-4 w-4" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </Tilt3DCard>
                </ScrollReveal>
              ))}
            </div>
          )}
        </Container>
      </section>

      <EnrollmentBookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialTrainerId={bookingTrainerId}
      />
    </PublicLayout>
  );
}
