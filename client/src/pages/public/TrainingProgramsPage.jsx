import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, Dumbbell, Search, Sparkles, Users } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Skeleton from '../../components/common/Skeleton';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import EnrollmentBookingModal from '../../components/training/EnrollmentBookingModal';
import { ParallaxLayer, ScrollReveal, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { conditioningZoneImg } from '../../assets/images';
import { trainingService } from '../../services/trainingService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrencyINR } from '../../utils/formatters';

export default function TrainingProgramsPage() {
  const { syncVersion } = useSettings();
  const programsQuery = useAsyncData(() => trainingService.getPrograms(), [], [syncVersion]);
  const packagesQuery = useAsyncData(() => trainingService.getPackages(), [], [syncVersion]);

  const programs = useMemo(
    () => (Array.isArray(programsQuery.data) ? programsQuery.data : []),
    [programsQuery.data]
  );
  const packages = useMemo(
    () => (Array.isArray(packagesQuery.data) ? packagesQuery.data : []),
    [packagesQuery.data]
  );

  const [categoryFilter, setCategoryFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [initialProgId, setInitialProgId] = useState('');
  const [initialPkgId, setInitialPkgId] = useState('');

  const categoryOptions = useMemo(() => {
    const names = Array.from(new Set(programs.map((p) => p.category).filter(Boolean)));
    return [{ value: '', label: 'All Categories' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [programs]);

  const filtered = useMemo(() => {
    return programs.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (levelFilter && p.fitnessLevel !== levelFilter) return false;
      if (modeFilter && !(Array.isArray(p.availableModes) && p.availableModes.includes(modeFilter))) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.name} ${p.shortDescription} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [programs, categoryFilter, levelFilter, modeFilter, search]);

  return (
    <PublicLayout>
      <SeoHead
        title="Training Programs & Coaching Tracks — Aura Gym"
        description="Explore personalized strength, transformation, hypertrophy, functional fitness, and mobility training programs at Aura Gym."
        path="/training-programs"
      />

      <section className="relative py-16 md:py-24 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.12} maxOffset={34} className="absolute inset-0">
          <img src={conditioningZoneImg} alt="Aura Gym training zone" className="h-full w-full object-cover opacity-30" />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-canvas/60" />

        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Structured Coaching Tracks
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight">
              PERSONAL TRAINING PROGRAMS
            </h1>
            <p className="mt-4 text-body-lg text-text-secondary leading-relaxed">
              Choose from coach-led One-to-One, Small Group, and Group programs tailored to strength, transformation, endurance, and mobility.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                variant="primary"
                leftIcon={<CalendarCheck className="h-4 w-4" />}
                onClick={() => {
                  setInitialProgId(programs[0]?._id || '');
                  setInitialPkgId('');
                  setModalOpen(true);
                }}
              >
                Enroll / Book Training
              </Button>
              <Link to="/trainers">
                <Button variant="secondary">Meet Coaches</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-14 bg-canvas">
        <Container className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              placeholder="Search programs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
            <Select
              value={categoryFilter}
              options={categoryOptions}
              onChange={(e) => setCategoryFilter(e.target.value)}
            />
            <Select
              value={levelFilter}
              options={[
                { value: '', label: 'All Fitness Levels' },
                { value: 'Beginner', label: 'Beginner' },
                { value: 'Intermediate', label: 'Intermediate' },
                { value: 'Advanced', label: 'Advanced' },
                { value: 'All Levels', label: 'All Levels' },
              ]}
              onChange={(e) => setLevelFilter(e.target.value)}
            />
            <Select
              value={modeFilter}
              options={[
                { value: '', label: 'All Training Modes' },
                { value: 'One-to-One', label: 'One-to-One' },
                { value: 'Small Group', label: 'Small Group' },
                { value: 'Group Session', label: 'Group Session' },
              ]}
              onChange={(e) => setModeFilter(e.target.value)}
            />
          </div>

          {programsQuery.error ? (
            <ErrorState title="Unable to Load Programs" message={programsQuery.error} onRetry={programsQuery.reload} />
          ) : programsQuery.loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((idx) => (
                <Skeleton key={idx} className="h-96 w-full rounded-xl" variant="card" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Dumbbell className="h-7 w-7 text-text-muted" />}
              title="No Training Programs Found"
              description="Training programs published by Admin will appear here automatically."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((prog, idx) => (
                <ScrollReveal key={prog._id} delay={Math.min(idx * 0.05, 0.25)}>
                  <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                    <Card padding="none" className="h-full flex flex-col justify-between overflow-hidden border-white/10 hover:border-accent/40 transition-colors">
                      <div>
                        <div className="relative aspect-[16/9] overflow-hidden bg-surface-elevated">
                          {prog.image ? (
                            <img src={prog.image} alt={prog.name} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-text-muted">
                              <Dumbbell className="h-10 w-10 opacity-40" />
                            </div>
                          )}
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <Badge variant="accent">{prog.category}</Badge>
                            {prog.featured && <Badge variant="solidAccent">Featured</Badge>}
                          </div>
                        </div>

                        <div className="p-5 sm:p-6 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-caption text-text-muted">
                            <span>{prog.fitnessLevel}</span>
                            <span className="tabular-nums">{prog.durationWeeks} Weeks • {prog.sessionsPerWeek}x/wk</span>
                          </div>
                          <h2 className="font-display text-headline-sm text-text-primary">{prog.name}</h2>
                          <p className="text-body-md text-text-secondary line-clamp-3">{prog.shortDescription}</p>

                          <div className="flex flex-wrap gap-1.5">
                            {(prog.availableModes || []).map((m) => (
                              <Badge key={m} variant="neutral">{m}</Badge>
                            ))}
                            <Badge variant="neutral">
                              <Clock className="h-3 w-3 mr-1 inline" /> {prog.sessionDurationMinutes}m
                            </Badge>
                            <Badge variant="neutral">
                              <Users className="h-3 w-3 mr-1 inline" /> Max {prog.maxCapacity}
                            </Badge>
                          </div>

                          {Array.isArray(prog.includedServices) && prog.includedServices.length > 0 && (
                            <ul className="space-y-1 pt-1 text-caption text-text-secondary">
                              {prog.includedServices.slice(0, 3).map((inc) => (
                                <li key={inc} className="flex items-center gap-1.5">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" /> {inc}
                                </li>
                              ))}
                            </ul>
                          )}

                          {Array.isArray(prog.assignedTrainers) && prog.assignedTrainers.length > 0 && (
                            <div className="pt-2 flex items-center gap-2">
                              <div className="flex -space-x-2">
                                {prog.assignedTrainers.slice(0, 3).map((t) => (
                                  <Avatar key={t._id} src={t.image} name={t.name} size="xs" />
                                ))}
                              </div>
                              <span className="text-caption text-text-muted truncate">
                                Led by {prog.assignedTrainers.map((t) => t.name).join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-border-divider flex items-center justify-between gap-3">
                        <div>
                          {prog.discountPrice && prog.discountPrice < prog.price && (
                            <p className="text-caption text-text-muted line-through tabular-nums">
                              {formatCurrencyINR(prog.price)}
                            </p>
                          )}
                          <p className="font-display text-title-lg text-text-primary tabular-nums">
                            {prog.price > 0 ? formatCurrencyINR(prog.discountPrice || prog.price) : 'Package / Inquiry'}
                          </p>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setInitialProgId(prog._id);
                            setInitialPkgId('');
                            setModalOpen(true);
                          }}
                        >
                          Enroll Now
                        </Button>
                      </div>
                    </Card>
                  </Tilt3DCard>
                </ScrollReveal>
              ))}
            </div>
          )}

          {/* Session Packages Showcase */}
          {packages.length > 0 && (
            <div className="pt-10 border-t border-border-divider space-y-6">
              <div>
                <Badge variant="info" className="mb-2">Personal Training Credits</Badge>
                <h2 className="font-display text-headline-md text-text-primary">Session Packages & Pricing</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {packages.map((pkg) => (
                  <Card key={pkg._id} padding="lg" hover className="flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <Badge variant="accent">{pkg.trainingType}</Badge>
                      <h3 className="font-display text-title-lg text-text-primary">{pkg.name}</h3>
                      <p className="text-caption text-text-secondary">
                        {pkg.sessionCount} Guided Session(s) • Valid {pkg.validityDays} Days
                      </p>
                      {pkg.description && <p className="text-caption text-text-muted">{pkg.description}</p>}
                    </div>
                    <div className="pt-3 border-t border-border-divider flex items-center justify-between gap-2">
                      <span className="font-display text-headline-sm text-text-primary tabular-nums">
                        {formatCurrencyINR(pkg.discountPrice || pkg.price)}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setInitialProgId(pkg.programId?._id || pkg.programId || programs[0]?._id || '');
                          setInitialPkgId(pkg._id);
                          setModalOpen(true);
                        }}
                      >
                        Choose
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </Container>
      </section>

      <EnrollmentBookingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialProgramId={initialProgId}
        initialPackageId={initialPkgId}
      />
    </PublicLayout>
  );
}
