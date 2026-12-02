import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Accordion from '../../components/common/Accordion';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Skeleton from '../../components/common/Skeleton';
import { ScrollReveal } from '../../components/motion/MotionPrimitives';
import { useSettings } from '../../context/SettingsContext';
import { cn } from '../../utils/cn';

export default function FaqPage() {
  const { settings, loading } = useSettings();
  const categories = Array.isArray(settings.faqCategories) ? settings.faqCategories : [];
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id || 'memberships');

  useEffect(() => {
    if (categories.length > 0 && !categories.some((cat) => cat.id === activeCategory)) {
      setActiveCategory(categories[0].id);
    }
  }, [categories, activeCategory]);

  const currentGroup = categories.find((cat) => cat.id === activeCategory) || categories[0] || {
    id: 'general',
    label: 'General',
    items: [],
  };

  return (
    <PublicLayout>
      <SeoHead
        title="Frequently Asked Questions — Aura Gym"
        description="Answers to common questions about joining Aura Gym, membership plans, calendar-month expiries, Razorpay online payments, and renewals."
        path="/faq"
      />

      <section className="relative py-16 md:py-22 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid-architectural opacity-50" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />
        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Clarification & Policies
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              FREQUENTLY ASKED QUESTIONS
            </h1>
            <p className="mt-4 text-body-lg text-text-secondary max-w-2xl leading-relaxed">
              Everything you need to know about joining Aura Gym, training programs, Razorpay online checkout, and member portal access.
            </p>
          </div>
        </Container>
      </section>

      <section className="py-14 md:py-20 bg-canvas">
        <Container size="md" className="space-y-8">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-24 w-full" variant="card" />
              <Skeleton className="h-24 w-full" variant="card" />
            </div>
          ) : (
            <ScrollReveal className="space-y-8">
              <div className="flex flex-wrap items-center gap-2.5">
                {categories.map((category) => {
                  const isActive = category.id === currentGroup.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setActiveCategory(category.id)}
                      className={cn(
                        'relative min-h-[42px] rounded-lg px-4 py-2 text-label-md uppercase tracking-wider border transition-colors',
                        isActive
                          ? 'text-white border-accent'
                          : 'bg-surface-card border-border-subtle text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                      )}
                    >
                      {isActive && (
                        <m.span
                          layoutId="faq-cat-pill"
                          className="absolute inset-0 rounded-lg bg-accent shadow-button-glow -z-0"
                          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        />
                      )}
                      <span className="relative z-10">{category.label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <h2 className="mb-4 font-display text-headline-sm text-text-primary">
                  {currentGroup.label} Questions
                </h2>
                <Accordion key={currentGroup.id} items={currentGroup.items} />
              </div>
            </ScrollReveal>
          )}

          <Card variant="highlighted" padding="lg" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <h3 className="font-display text-headline-sm text-text-primary">Still Have Questions?</h3>
              <p className="mt-1 text-body-md text-text-secondary">
                Reach out directly via our Contact page or browse our Membership Plans.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/contact">
                <Button variant="secondary">Contact Us</Button>
              </Link>
              <Link to="/plans">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  View Plans
                </Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>
    </PublicLayout>
  );
}
