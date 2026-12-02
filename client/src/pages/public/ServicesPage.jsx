import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, Dumbbell, Flame, HeartPulse, Layers, ShieldCheck, UserCheck } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import SectionHeading from '../../components/layout/SectionHeading';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import ContactForm from '../../components/forms/ContactForm';
import {
  ParallaxLayer,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
  Tilt3DCard,
} from '../../components/motion/MotionPrimitives';
import { conditioningZoneImg, strengthZoneImg } from '../../assets/images';
import { TRAINING_PROGRAMS } from '../../data/publicData';
import { useSettings } from '../../context/SettingsContext';
import { getOptimizedImageUrl } from '../../utils/cloudinaryUpload';

const DISCIPLINE_IMAGES = {
  'strength-training': '/images/website/aura-gym-power-rack-platforms.webp',
  'muscle-building': '/images/gallery/aura-gym-strength-machine-floor.webp',
  'fat-loss-conditioning': '/images/gallery/aura-gym-luxury-cardio-deck.webp',
  'functional-training': '/images/website/aura-gym-group-hiit-workout.webp',
  'personal-training': '/images/website/aura-gym-personal-trainer-squat-coaching.webp',
  'fitness-wellness': '/images/website/aura-gym-personal-training-functional-session.webp',
};

const SERVICE_ICONS = {
  'strength-training': Dumbbell,
  'cardio-conditioning': HeartPulse,
  'functional-training': Flame,
  'locker-amenities': ShieldCheck,
  'muscle-building': Layers,
  'fat-loss-conditioning': Activity,
  'personal-training': UserCheck,
  'fitness-wellness': HeartPulse,
};

export default function ServicesPage() {
  const { settings } = useSettings();
  const [ptInquiryOpen, setPtInquiryOpen] = useState(false);
  const servicesList = Array.isArray(settings.services) ? settings.services : [];
  const programsList =
    Array.isArray(settings.trainingPrograms) && settings.trainingPrograms.length > 0
      ? settings.trainingPrograms
      : TRAINING_PROGRAMS;

  return (
    <PublicLayout>
      <SeoHead
        title="Training Programs & Gym Services — Aura Gym"
        description="Explore Aura Gym training programs: Strength Training, Muscle Building, Fat Loss & Conditioning, Functional Training, and facility amenities."
        path="/services"
      />

      {/* Cinematic Services Hero */}
      <section className="relative py-16 md:py-24 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.12} maxOffset={36} className="absolute inset-0">
          <img
            src="/images/website/aura-gym-power-rack-platforms.webp"
            alt="Aura Gym power racks and calibrated strength floor equipment"
            className="h-full w-full object-cover object-center opacity-35"
          />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-canvas/60" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />

        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Programs & Training Areas
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              TRAINING PROGRAMS & SERVICES
            </h1>
            <p className="mt-4 text-body-lg md:text-xl text-text-secondary max-w-2xl leading-relaxed">
              Structured strength zones, endurance conditioning equipment, functional training turf, and floor coaching designed for consistent progress.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/plans">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Membership Plans
                </Button>
              </Link>
              <Link to="/trainers">
                <Button variant="secondary">Meet Coaches</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Core Training Disciplines */}
      <section className="py-14 md:py-20 bg-canvas border-b border-border-divider">
        <Container className="space-y-10">
          <ScrollReveal>
            <SectionHeading
              eyebrow="Core Disciplines"
              title="Structured Training Categories"
              subtitle="Every membership includes access to our strength hardware, conditioning zones, functional turf, and coaching environment."
            />
          </ScrollReveal>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {programsList.map((program) => {
              const Icon = SERVICE_ICONS[program.id] || Dumbbell;
              const imgSrc = getOptimizedImageUrl(
                program.image || DISCIPLINE_IMAGES[program.id] || '/images/website/aura-gym-power-rack-platforms.webp'
              );
              return (
                <StaggerItem key={program.id}>
                  <Tilt3DCard maxTilt={4.5} className="h-full rounded-xl">
                    <Card padding="none" hover className="h-full flex flex-col justify-between overflow-hidden group">
                      <div className="relative aspect-[16/9] bg-surface-elevated overflow-hidden">
                        <img
                          src={imgSrc}
                          alt={`${program.title} studio space at Aura Gym`}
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
                          <h2 className="font-display text-headline-sm text-text-primary">{program.title}</h2>
                          <p className="mt-2 text-body-md text-text-secondary leading-relaxed">{program.description}</p>
                        </div>
                        <div className="mt-5 pt-3 border-t border-border-divider">
                          <Link to="/training-programs" className="text-caption font-semibold text-accent hover:text-accent-hover inline-flex items-center gap-1">
                            Explore Program Tracks <ArrowRight className="h-3.5 w-3.5" />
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

      {/* Facility Zones (CMS-backed) */}
      <section className="py-14 md:py-20 bg-surface-lowest">
        <Container className="space-y-12">
          <ScrollReveal>
            <SectionHeading
              eyebrow="Facility Breakdown"
              title="Dedicated Workout Floors & Amenities"
              subtitle="Live facility sections configured for Aura Gym operations."
            />
          </ScrollReveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {servicesList.map((service, idx) => {
              const Icon = SERVICE_ICONS[service.id] || Dumbbell;
              const benefits = Array.isArray(service.benefits) ? service.benefits : [];
              return (
                <StaggerItem key={service.id || service.title || idx}>
                  <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                    <Card padding="lg" hover className="h-full flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent">
                            <Icon className="h-5 w-5" />
                          </div>
                          <Badge variant="neutral">{service.category}</Badge>
                        </div>
                        <h3 className="font-display text-headline-md text-text-primary">{service.title}</h3>
                        <p className="mt-2.5 text-body-md text-text-secondary leading-relaxed">{service.description}</p>

                        <ul className="mt-5 space-y-2.5">
                          {benefits.map((benefit) => (
                            <li key={benefit} className="flex items-start gap-2.5 text-body-md text-text-primary">
                              <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-1" />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {service.protocol && (
                        <div className="mt-6 pt-4 border-t border-border-divider">
                          <span className="text-label-sm uppercase tracking-wider text-text-muted">Training Focus</span>
                          <p className="mt-1 text-body-md text-text-secondary">{service.protocol}</p>
                        </div>
                      )}
                    </Card>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>

          {/* Visual Facility Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Tilt3DCard maxTilt={3} className="rounded-xl">
              <Card padding="none" hover className="overflow-hidden h-full">
                <div className="aspect-[16/9] bg-surface-elevated overflow-hidden">
                  <img
                    src="/images/gallery/aura-gym-plate-loaded-leg-zone.webp"
                    alt="Plate-loaded Hammer Strength and free weight machines at Aura Gym"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <SectionHeading
                    eyebrow="Zone 01"
                    title="Progressive Strength Floor"
                    subtitle="Structured free weights, power racks, and resistance machines supporting beginners and experienced lifters alike."
                  />
                </div>
              </Card>
            </Tilt3DCard>

            <Tilt3DCard maxTilt={3} className="rounded-xl">
              <Card padding="none" hover className="overflow-hidden h-full">
                <div className="aspect-[16/9] bg-surface-elevated overflow-hidden">
                  <img
                    src="/images/gallery/aura-gym-luxury-cardio-deck.webp"
                    alt="Technogym cardio treadmills, cycles, and conditioning deck at Aura Gym"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <SectionHeading
                    eyebrow="Zone 02"
                    title="Cardio & Functional Conditioning"
                    subtitle="Dedicated endurance equipment and turf lanes built for stamina, mobility, and full-body conditioning."
                  />
                </div>
              </Card>
            </Tilt3DCard>
          </div>

          <Card variant="highlighted" padding="lg" className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="font-display text-headline-md text-text-primary">All Core Services Included In Every Plan</h2>
              <p className="mt-1.5 text-body-md text-text-secondary">
                Select Monthly, Half-Yearly, or Yearly access to start training at Aura Gym.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button variant="secondary" size="lg" onClick={() => setPtInquiryOpen(true)}>
                Personal Training Inquiry
              </Button>
              <Link to="/plans">
                <Button variant="primary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Compare Memberships
                </Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>

      <Modal
        isOpen={ptInquiryOpen}
        onClose={() => setPtInquiryOpen(false)}
        title="Training Program Inquiry"
        subtitle="Ask about strength programs, personal coaching, or facility equipment"
        size="md"
      >
        <ContactForm
          defaultFormType="personal-training"
          defaultSubject="Personal Training & Program Inquiry"
          sourcePage="/services"
          hideTypeSelector
        />
      </Modal>
    </PublicLayout>
  );
}
