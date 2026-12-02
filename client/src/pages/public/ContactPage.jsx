import { Clock, ExternalLink, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Badge from '../../components/common/Badge';
import Card from '../../components/common/Card';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import ContactForm from '../../components/forms/ContactForm';
import { ParallaxLayer, ScrollReveal, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { useSettings } from '../../context/SettingsContext';

export default function ContactPage() {
  const { settings, rawSettings, loading, error, reloadSettings } = useSettings();
  const hasAddress = Boolean(rawSettings?.address || settings.address);
  const mapQuery = encodeURIComponent(settings.address || settings.gymName || 'Aura Gym');

  return (
    <PublicLayout>
      <SeoHead
        title="Contact Us — Location, Hours & Inquiries"
        description="Get in touch with Aura Gym. View gym address, opening hours, concierge phone/email, or submit a contact inquiry."
        path="/contact"
      />

      <section className="relative py-16 md:py-22 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.1} maxOffset={30} className="absolute inset-0">
          <img
            src="/images/website/aura-gym-cardio-corridor-interior.webp"
            alt="Aura Gym interior facility hall"
            className="h-full w-full object-cover object-center opacity-25"
          />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/80 to-canvas/65" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />
        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Concierge & Inquiries
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              CONTACT {settings.gymName}
            </h1>
            <p className="mt-4 text-body-lg text-text-secondary max-w-2xl leading-relaxed">
              Have questions about memberships, gym floor hours, or coaching? Reach out directly using the details or form below.
            </p>
          </div>
        </Container>
      </section>

      <section className="py-14 md:py-20 bg-canvas">
        <Container>
          {error && (
            <ErrorState
              title="Unable to load live facility details"
              message={error}
              onRetry={reloadSettings}
              className="mb-8"
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <ScrollReveal direction="left" className="lg:col-span-5 space-y-5">
              <Tilt3DCard maxTilt={3.5} className="rounded-xl">
                <Card variant="glass" padding="lg" className="space-y-5">
                  <div className="overflow-hidden rounded-lg border border-white/10 aspect-[16/9] bg-surface-card">
                    <img
                      src="/images/website/aura-gym-cardio-corridor-interior.webp"
                      alt="Aura Gym modern indoor facility lounge and cardio corridor"
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <h2 className="font-display text-headline-sm text-text-primary">Facility Details</h2>

                  {loading ? (
                    <div className="space-y-4">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-10 w-3/4" />
                      <Skeleton className="h-10 w-5/6" />
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start gap-3">
                        <MapPin className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                        <div>
                          <p className="text-label-sm uppercase tracking-wider text-text-muted">Address</p>
                          <p className="mt-1 text-body-md text-text-primary">{settings.address}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Phone className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                        <div>
                          <p className="text-label-sm uppercase tracking-wider text-text-muted">Phone</p>
                          <p className="mt-1 text-body-md text-text-primary tabular-nums">{settings.phone}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Mail className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                        <div>
                          <p className="text-label-sm uppercase tracking-wider text-text-muted">Email</p>
                          <p className="mt-1 text-body-md text-text-primary break-all">{settings.email}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Clock className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                        <div>
                          <p className="text-label-sm uppercase tracking-wider text-text-muted">Opening Hours</p>
                          <div className="mt-1 space-y-1">
                            {settings.openingHoursList.map((item) => (
                              <p key={item.days} className="text-body-md text-text-secondary">
                                {item.days}: <span className="text-text-primary tabular-nums">{item.time}</span>
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>

                      {(settings.socialLinks?.instagram || settings.socialLinks?.youtube || settings.socialLinks?.facebook) && (
                        <div className="pt-4 border-t border-border-divider flex items-center gap-3">
                          {settings.socialLinks?.instagram && (
                            <a
                              href={settings.socialLinks.instagram}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Instagram"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-elevated text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                            >
                              <Instagram className="h-4 w-4" />
                            </a>
                          )}
                          {settings.socialLinks?.youtube && (
                            <a
                              href={settings.socialLinks.youtube}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="YouTube"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-elevated text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                            >
                              <Youtube className="h-4 w-4" />
                            </a>
                          )}
                          {settings.socialLinks?.facebook && (
                            <a
                              href={settings.socialLinks.facebook}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Facebook"
                              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface-elevated text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
                            >
                              <Facebook className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </Card>
              </Tilt3DCard>

              <Card padding="md" className="bg-surface-secondary space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-label-sm uppercase tracking-wider text-accent font-bold">Location Map</p>
                  {hasAddress && (
                    <a
                      href={`https://maps.google.com/?q=${mapQuery}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-caption text-text-secondary hover:text-text-primary"
                    >
                      Open in Maps <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                {hasAddress ? (
                  <p className="text-body-md text-text-secondary">{settings.address}</p>
                ) : (
                  <p className="text-body-md text-text-secondary">
                    Facility address can be updated anytime from Admin Website Settings.
                  </p>
                )}
              </Card>
            </ScrollReveal>

            <ScrollReveal direction="right" delay={0.08} className="lg:col-span-7">
              <Card variant="elevated" padding="lg">
                <h2 className="font-display text-headline-md text-text-primary">Send An Inquiry</h2>
                <p className="mt-1.5 mb-6 text-body-md text-text-secondary">
                  Submit your question below and our administration team will respond via email.
                </p>
                <ContactForm />
              </Card>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </PublicLayout>
  );
}
