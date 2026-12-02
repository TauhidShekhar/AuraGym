import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Dumbbell, Eye, ShieldCheck, Sparkles, Target, UserCheck } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import SectionHeading from '../../components/layout/SectionHeading';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import {
  ParallaxLayer,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
  Tilt3DCard,
} from '../../components/motion/MotionPrimitives';
import { facilityInteriorImg, strengthZoneImg } from '../../assets/images';
import { useSettings } from '../../context/SettingsContext';

const WHY_ICONS = {
  equipment: Dumbbell,
  trainers: UserCheck,
  environment: Sparkles,
  digital: ShieldCheck,
};

export default function AboutPage() {
  const { settings } = useSettings();
  const aboutText =
    settings.aboutContent ||
    'Whether you are focusing on foundational compound lifts, cardiovascular endurance, or balanced weekly conditioning, our facility pairs practical floor design with an intuitive online member portal for plans, renewals, and billing history.';
  const aboutHeading = settings.aboutHeading || 'A Purpose-Built Dark Fitness Environment';
  const aboutHeroImg =
    (Array.isArray(settings.aboutImages) && settings.aboutImages[0]) ||
    '/images/website/aura-gym-free-weights-dumbbell-zone.webp' ||
    facilityInteriorImg;
  const aboutBannerImg =
    (Array.isArray(settings.aboutImages) && settings.aboutImages[1]) ||
    '/images/website/aura-gym-cardio-corridor-interior.webp';
  const achievements = Array.isArray(settings.achievements) ? settings.achievements : [];
  const servicesList = Array.isArray(settings.services) ? settings.services : [];
  const whyChooseList = Array.isArray(settings.whyChooseItems) ? settings.whyChooseItems : [];

  return (
    <PublicLayout>
      <SeoHead
        title="About Us — Mission, Philosophy & Gym Environment"
        description="Learn about Aura Gym's training philosophy, mission, vision, workout facilities, and commitment to structured fitness."
        path="/about"
      />

      {/* Cinematic About Hero */}
      <section className="relative py-16 md:py-24 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.12} maxOffset={36} className="absolute inset-0">
          <img
            src={aboutBannerImg}
            alt="Aura Gym architectural cardio corridor and facility floor"
            className="h-full w-full object-cover object-center opacity-35"
          />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-canvas/60" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />

        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              About Aura Gym
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              BUILT FOR FOCUSED STRENGTH & CONSISTENCY
            </h1>
            <p className="mt-4 text-body-lg md:text-xl text-text-secondary max-w-2xl leading-relaxed">
              At Aura Gym, fitness is more than a workout. It&apos;s a commitment to strength, discipline, consistency and personal growth.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/plans">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Membership Plans
                </Button>
              </Link>
              <Link to="/trainers">
                <Button variant="secondary">Meet Trainers</Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Gym Introduction & Environment */}
      <section className="py-14 md:py-20 bg-canvas">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <ScrollReveal direction="left" className="lg:col-span-6 space-y-5">
              <SectionHeading
                eyebrow="Gym Introduction"
                title={aboutHeading}
                subtitle="Every training zone at Aura Gym is structured around clean sightlines, reliable strength hardware, and a distraction-free atmosphere."
              />
              <p className="text-body-md text-text-secondary leading-relaxed">{aboutText}</p>
              {settings.aboutStory && (
                <p className="text-body-md text-text-muted leading-relaxed">{settings.aboutStory}</p>
              )}
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6">
              <Tilt3DCard maxTilt={4} className="rounded-xl">
                <div className="overflow-hidden rounded-xl border border-white/10 aspect-[16/10] bg-surface-card shadow-card-3d">
                  <img
                    src={aboutHeroImg}
                    alt="Aura Gym interior training floor and modern amenities"
                    className="h-full w-full object-cover"
                  />
                </div>
              </Tilt3DCard>
            </ScrollReveal>
          </div>

          {achievements.length > 0 && (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {achievements.map((ach, idx) => (
                <Card key={`${ach.label}-${idx}`} padding="md" className="text-center">
                  <p className="font-display text-display-sm text-accent tabular-nums">{ach.value}</p>
                  <p className="mt-1 font-semibold text-text-primary">{ach.label}</p>
                  {ach.detail && <p className="mt-1 text-caption text-text-muted">{ach.detail}</p>}
                </Card>
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* Mission & Vision */}
      <section className="py-14 md:py-18 bg-surface-lowest border-y border-border-divider">
        <Container>
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StaggerItem>
              <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                <Card padding="lg" hover className="h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent mb-4">
                    <Target className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-headline-md text-text-primary">Our Mission</h2>
                  <p className="mt-3 text-body-md text-text-secondary leading-relaxed">{settings.aboutMission}</p>
                </Card>
              </Tilt3DCard>
            </StaggerItem>
            <StaggerItem>
              <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                <Card padding="lg" hover className="h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent mb-4">
                    <Eye className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-headline-md text-text-primary">Our Vision</h2>
                  <p className="mt-3 text-body-md text-text-secondary leading-relaxed">{settings.aboutVision}</p>
                </Card>
              </Tilt3DCard>
            </StaggerItem>
          </StaggerGrid>
        </Container>
      </section>

      {/* Training Philosophy */}
      <section className="py-14 md:py-20 bg-canvas">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <ScrollReveal direction="left" className="lg:col-span-6 order-2 lg:order-1">
              <Tilt3DCard maxTilt={4} className="rounded-xl">
                <div className="overflow-hidden rounded-xl border border-white/10 aspect-[16/10] bg-surface-card shadow-card-3d">
                  <img
                    src="/images/website/aura-gym-power-rack-platforms.webp"
                    alt="Calibrated competition power racks and barbell lifting zone at Aura Gym"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </Tilt3DCard>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <SectionHeading
                eyebrow="Fitness Philosophy"
                title="Consistency Beats Complexity"
                subtitle="Sustainable results come from showing up, progressing safely on reliable equipment, and maintaining simple routines over months and years."
              />
              <div className="flex items-start gap-3 rounded-xl border border-border-subtle bg-surface-card p-4">
                <Compass className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <p className="text-body-md text-text-secondary">{settings.aboutPhilosophy}</p>
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      {/* Facilities & Why Choose Aura Gym */}
      <section className="py-14 md:py-20 bg-surface-lowest border-t border-border-divider">
        <Container className="space-y-14">
          <div>
            <SectionHeading eyebrow="Facilities & Equipment" title="Workout Zones & Member Amenities" />
            <StaggerGrid className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {servicesList.map((facility, idx) => (
                <StaggerItem key={facility.id || facility.title || idx}>
                  <Card hover className="h-full">
                    <span className="text-label-sm uppercase tracking-widest text-accent font-bold">{facility.category}</span>
                    <h3 className="mt-2 font-display text-headline-sm text-text-primary">{facility.title}</h3>
                    <p className="mt-2 text-body-md text-text-secondary leading-relaxed">{facility.description}</p>
                  </Card>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>

          <div>
            <SectionHeading eyebrow="Why Choose Aura Gym" title="Core Pillars" />
            <StaggerGrid className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {whyChooseList.map((item, idx) => {
                const Icon = WHY_ICONS[item.id] || Dumbbell;
                return (
                  <StaggerItem key={item.id || item.title || idx}>
                    <Tilt3DCard maxTilt={4} className="h-full rounded-xl">
                      <Card variant="secondary" hover className="h-full">
                        <Icon className="h-5 w-5 text-accent mb-3" />
                        <h3 className="font-display text-title-lg text-text-primary">{item.title}</h3>
                        <p className="mt-2 text-body-md text-text-secondary">{item.description}</p>
                      </Card>
                    </Tilt3DCard>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>

          <Card variant="highlighted" padding="lg" className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="font-display text-headline-md text-text-primary">Experience Aura Gym In Person</h2>
              <p className="mt-1.5 text-body-md text-text-secondary">
                Compare our Monthly, Half-Yearly, and Yearly membership options or contact our team.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/plans">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore Plans
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="secondary">Contact Us</Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>
    </PublicLayout>
  );
}
