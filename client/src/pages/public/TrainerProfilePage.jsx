import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Dumbbell,
  Globe,
  PlayCircle,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EnrollmentBookingModal from '../../components/training/EnrollmentBookingModal';
import { ParallaxLayer, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { strengthZoneImg } from '../../assets/images';
import { trainingService } from '../../services/trainingService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { formatCurrencyINR } from '../../utils/formatters';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TrainerProfilePage() {
  const { slug } = useParams();
  const profileQuery = useAsyncData(() => trainingService.getTrainerProfile(slug), null, [slug]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState('');

  const data = profileQuery.data;
  const trainer = data?.trainer || null;
  const programs = Array.isArray(data?.programs) ? data.programs : [];
  const packages = Array.isArray(data?.packages) ? data.packages : [];
  const availability = data?.availability || null;

  const openBookModal = (programId = '', packageId = '') => {
    setSelectedProgramId(programId);
    setSelectedPackageId(packageId);
    setBookingOpen(true);
  };

  return (
    <PublicLayout>
      <SeoHead
        title={trainer ? `${trainer.name} — ${trainer.designation || trainer.specialization}` : 'Trainer Profile'}
        description={trainer?.shortIntro || trainer?.description || 'Aura Gym certified fitness coach profile.'}
        path={`/trainers/${slug}`}
      />

      {profileQuery.loading ? (
        <section className="py-16 bg-canvas">
          <Container>
            <Skeleton className="h-96 w-full rounded-xl" variant="card" />
          </Container>
        </section>
      ) : profileQuery.error || !trainer ? (
        <section className="py-20 bg-canvas">
          <Container size="sm">
            <ErrorState
              title="Trainer Profile Unavailable"
              message={profileQuery.error || 'The requested trainer profile was not found.'}
              onRetry={profileQuery.reload}
            />
          </Container>
        </section>
      ) : (
        <>
          {/* Hero */}
          <section className="relative py-14 md:py-20 bg-surface-lowest border-b border-border-divider overflow-hidden">
            <ParallaxLayer speed={0.1} maxOffset={30} className="absolute inset-0">
              <img src={strengthZoneImg} alt="" className="h-full w-full object-cover opacity-20" />
            </ParallaxLayer>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/85 to-canvas/70" />

            <Container className="relative z-10 space-y-6">
              <Link to="/trainers" className="inline-flex items-center gap-1.5 text-caption text-text-secondary hover:text-text-primary">
                <ArrowLeft className="h-4 w-4" /> Back to All Trainers
              </Link>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4">
                  <Tilt3DCard maxTilt={5} className="rounded-2xl overflow-hidden border border-white/10 shadow-card-3d bg-surface-card">
                    <div className="aspect-[3/4] overflow-hidden">
                      {trainer.image ? (
                        <img src={trainer.image} alt={trainer.name} className="h-full w-full object-cover object-top" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-text-muted">
                          <UserCheck className="h-20 w-20 opacity-40" />
                        </div>
                      )}
                    </div>
                  </Tilt3DCard>
                </div>

                <div className="lg:col-span-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {trainer.featured && <Badge variant="solidAccent">Featured Coach</Badge>}
                    <Badge variant="info">{trainer.specialization}</Badge>
                    {trainer.experienceYears > 0 && (
                      <Badge variant="neutral">{trainer.experienceYears}+ Years Experience</Badge>
                    )}
                  </div>

                  <div>
                    <h1 className="font-display text-3xl sm:text-display-md font-extrabold uppercase text-text-primary">
                      {trainer.name}
                    </h1>
                    {trainer.designation && (
                      <p className="mt-1 text-title-lg text-accent font-semibold">{trainer.designation}</p>
                    )}
                  </div>

                  <p className="text-body-lg text-text-secondary leading-relaxed">
                    {trainer.shortIntro || trainer.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-caption">
                    {trainer.availability && (
                      <div className="flex items-center gap-2 rounded-lg bg-surface-card border border-border-subtle px-3.5 py-2.5 text-text-secondary">
                        <Clock className="h-4 w-4 text-accent shrink-0" />
                        <span>{trainer.availability}</span>
                      </div>
                    )}
                    {Array.isArray(trainer.languages) && trainer.languages.length > 0 && (
                      <div className="flex items-center gap-2 rounded-lg bg-surface-card border border-border-subtle px-3.5 py-2.5 text-text-secondary">
                        <Globe className="h-4 w-4 text-accent shrink-0" />
                        <span>Languages: {trainer.languages.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button
                      variant="primary"
                      size="lg"
                      leftIcon={<CalendarCheck className="h-4 w-4" />}
                      onClick={() => openBookModal(programs[0]?._id || '')}
                    >
                      BOOK PERSONAL TRAINING
                    </Button>
                    {trainer.introVideoUrl && (
                      <a href={trainer.introVideoUrl} target="_blank" rel="noreferrer">
                        <Button variant="secondary" size="lg" leftIcon={<PlayCircle className="h-4 w-4" />}>
                          Watch Intro Video
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </Container>
          </section>

          {/* Bio, Credentials & Coaching Philosophy */}
          <section className="py-14 bg-canvas">
            <Container className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-6">
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Biography & Coaching Experience</h2>
                  <p className="text-body-md text-text-secondary whitespace-pre-line leading-relaxed">
                    {trainer.bio || trainer.description || 'Structured athlete-focused coaching tailored around safe mechanics and long-term measurable strength.'}
                  </p>
                  {trainer.philosophy && (
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 flex items-start gap-3">
                      <Compass className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                      <div>
                        <p className="text-label-md text-text-primary">Training Philosophy</p>
                        <p className="text-caption text-text-secondary mt-1">{trainer.philosophy}</p>
                      </div>
                    </div>
                  )}
                  {trainer.coachingApproach && (
                    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4">
                      <p className="text-label-md text-text-primary">Coaching Approach</p>
                      <p className="text-caption text-text-secondary mt-1">{trainer.coachingApproach}</p>
                    </div>
                  )}
                </Card>

                {/* Training Gallery */}
                {Array.isArray(trainer.gallery) && trainer.gallery.length > 0 && (
                  <Card padding="lg" className="space-y-4">
                    <h2 className="font-display text-headline-sm text-text-primary">Coaching Gallery</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {trainer.gallery.map((imgUrl, idx) => (
                        <div key={idx} className="aspect-[4/3] overflow-hidden rounded-lg border border-border-subtle">
                          <img src={imgUrl} alt={`${trainer.name} gallery ${idx + 1}`} className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6">
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Qualifications & Credentials</h2>

                  {Array.isArray(trainer.certifications) && trainer.certifications.length > 0 && (
                    <div>
                      <p className="text-label-sm uppercase tracking-wider text-text-muted mb-2">Certifications</p>
                      <div className="flex flex-wrap gap-2">
                        {trainer.certifications.map((c) => (
                          <Badge key={c} variant="info">
                            <Award className="h-3 w-3 mr-1 inline" /> {c}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(trainer.qualifications) && trainer.qualifications.length > 0 && (
                    <div>
                      <p className="text-label-sm uppercase tracking-wider text-text-muted mb-2">Academic Qualifications</p>
                      <ul className="space-y-1.5 text-caption text-text-secondary">
                        {trainer.qualifications.map((q) => (
                          <li key={q} className="flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" /> {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(trainer.skills) && trainer.skills.length > 0 && (
                    <div>
                      <p className="text-label-sm uppercase tracking-wider text-text-muted mb-2">Core Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {trainer.skills.map((s) => (
                          <Badge key={s} variant="neutral">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(trainer.achievements) && trainer.achievements.length > 0 && (
                    <div>
                      <p className="text-label-sm uppercase tracking-wider text-text-muted mb-2">Achievements</p>
                      <ul className="space-y-1.5 text-caption text-text-secondary">
                        {trainer.achievements.map((a) => (
                          <li key={a} className="flex items-center gap-2">
                            <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" /> {a}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>

                {/* Weekly Availability */}
                {availability?.weeklySchedule && (
                  <Card padding="lg" className="space-y-3">
                    <h2 className="font-display text-headline-sm text-text-primary">Weekly Schedule (IST)</h2>
                    <div className="divide-y divide-border-divider text-caption">
                      {availability.weeklySchedule.map((day) => (
                        <div key={day.dayOfWeek} className="py-2 flex items-center justify-between">
                          <span className="font-semibold text-text-primary">{DAY_NAMES[day.dayOfWeek]}</span>
                          <span className={day.isWorking ? 'text-text-secondary tabular-nums' : 'text-text-muted'}>
                            {day.isWorking ? `${day.startTime} – ${day.endTime} IST` : 'Off Day'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>
            </Container>
          </section>

          {/* Programs & Packages Assigned */}
          <section className="py-14 bg-surface-lowest border-t border-border-divider">
            <Container className="space-y-8">
              <div>
                <h2 className="font-display text-headline-md text-text-primary">Training Programs with {trainer.name}</h2>
                <p className="text-body-md text-text-secondary mt-1">Choose a structured coaching track below to enroll or book a session.</p>
              </div>

              {programs.length === 0 ? (
                <p className="text-body-md text-text-muted">General personal training sessions available — click Book Personal Training above.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {programs.map((prog) => (
                    <Card key={prog._id} padding="lg" hover className="flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="accent">{prog.category}</Badge>
                          <Badge variant="neutral">{prog.fitnessLevel}</Badge>
                        </div>
                        <h3 className="font-display text-headline-sm text-text-primary">{prog.name}</h3>
                        <p className="text-caption text-text-secondary">{prog.shortDescription}</p>
                        <div className="text-caption text-text-muted space-y-1 pt-1 tabular-nums">
                          <p>Duration: {prog.durationWeeks} weeks • {prog.sessionsPerWeek} sessions/week</p>
                          <p>Session Length: {prog.sessionDurationMinutes} mins • Modes: {(prog.availableModes || []).join(', ')}</p>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-border-divider flex items-center justify-between gap-3">
                        <span className="font-display text-title-lg text-text-primary tabular-nums">
                          {prog.price > 0 ? formatCurrencyINR(prog.discountPrice || prog.price) : 'Custom Quote'}
                        </span>
                        <Button size="sm" variant="primary" onClick={() => openBookModal(prog._id)}>
                          Book Program
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {packages.length > 0 && (
                <div className="space-y-4 pt-6 border-t border-border-divider">
                  <h3 className="font-display text-headline-sm text-text-primary">Personal Training Session Packages</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {packages.map((pkg) => (
                      <Card key={pkg._id} padding="md" className="flex flex-col justify-between space-y-3">
                        <div>
                          <Badge variant="info">{pkg.trainingType}</Badge>
                          <h4 className="mt-2 font-display text-title-lg text-text-primary">{pkg.name}</h4>
                          <p className="text-caption text-text-secondary mt-1">
                            {pkg.sessionCount} Session(s) • Valid {pkg.validityDays} Days
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-border-divider">
                          <span className="font-bold text-text-primary tabular-nums">
                            {formatCurrencyINR(pkg.discountPrice || pkg.price)}
                          </span>
                          <Button size="sm" variant="secondary" onClick={() => openBookModal(pkg.programId || programs[0]?._id || '', pkg._id)}>
                            Select
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </Container>
          </section>
        </>
      )}

      {trainer && (
        <EnrollmentBookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialTrainerId={trainer._id}
          initialProgramId={selectedProgramId}
          initialPackageId={selectedPackageId}
        />
      )}
    </PublicLayout>
  );
}
