import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CreditCard, ShieldCheck } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import SectionHeading from '../../components/layout/SectionHeading';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Accordion from '../../components/common/Accordion';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ContactForm from '../../components/forms/ContactForm';
import PricingCard from '../../components/membership/PricingCard';
import FeatureComparisonTable from '../../components/membership/FeatureComparisonTable';
import { ScrollReveal, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { PLAN_COMPARISON_ROWS } from '../../data/publicData';
import { publicService } from '../../services/publicService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { computePlanPricingMeta } from '../../utils/formatters';

export default function PlansPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { settings, syncVersion } = useSettings();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const plansQuery = useAsyncData(() => publicService.getPlans(), [], [syncVersion]);
  const plans = Array.isArray(plansQuery.data) ? plansQuery.data.filter((p) => p.isActive !== false) : [];
  const faqCategories = Array.isArray(settings.faqCategories) ? settings.faqCategories : [];
  const membershipFaqs =
    faqCategories.find((cat) => String(cat.id || '').includes('membership'))?.items ||
    faqCategories[0]?.items ||
    [];

  const comparisonGroups = (() => {
    if (plans.length === 0) return PLAN_COMPARISON_ROWS;
    const findPlan = (exactSlug, months) =>
      plans.find((p) => p.durationMonths === months) || plans.find((p) => p.slug === exactSlug);
    const p1 = findPlan('monthly', 1);
    const p6 = findPlan('half-yearly', 6);
    const p12 = findPlan('yearly', 12);
    const s6 = p6 ? computePlanPricingMeta(p6, plans).discountLabel : '';
    const s12 = p12 ? computePlanPricingMeta(p12, plans).discountLabel : '';

    return [
      PLAN_COMPARISON_ROWS[0],
      {
        category: 'Membership & Portal Features',
        features: [
          { label: 'Online Razorpay Purchase & Renewal', monthly: true, halfYearly: true, yearly: true },
          { label: 'Member Dashboard & Expiry Tracking', monthly: true, halfYearly: true, yearly: true },
          { label: 'Downloadable Payment Receipts', monthly: true, halfYearly: true, yearly: true },
          {
            label: 'Calendar-Month Validity (Asia/Kolkata)',
            monthly: p1 ? `${p1.durationMonths} Month` : '1 Month',
            halfYearly: p6 ? `${p6.durationMonths} Months` : '6 Months',
            yearly: p12 ? `${p12.durationMonths} Months` : '12 Months',
          },
          {
            label: 'Plan Savings & Discounts',
            monthly: (p1 && computePlanPricingMeta(p1, plans).discountLabel) || '—',
            halfYearly: s6 || '—',
            yearly: s12 || '—',
          },
        ],
      },
    ];
  })();

  const handleSelectPlan = (plan) => {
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
        title="Membership Plans — Monthly, Half-Yearly & Yearly"
        description="Compare Aura Gym Monthly, Half-Yearly, and Yearly membership plans with live pricing and calendar-month validity."
        path="/plans"
      />

      {/* Cinematic Plans Hero */}
      <section className="relative py-16 md:py-22 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-72 w-[740px] rounded-full bg-accent/12 blur-[130px]" />
        <div className="pointer-events-none absolute inset-0 bg-grid-architectural opacity-50" />
        <Container className="relative z-10 text-center">
          <Badge variant="accent" dot nowrap={false} className="mb-4">
            Transparent Membership Admissions
          </Badge>
          <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
            TRANSPARENT MEMBERSHIP PLANS
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-body-lg text-text-secondary">
            Calendar-month memberships in Asia/Kolkata timezone with live database pricing, instant Razorpay verification, and zero hidden fees.
          </p>
        </Container>
      </section>

      {/* Pricing Cards */}
      <section className="py-14 md:py-20 bg-canvas">
        <Container>
          {plansQuery.loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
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
            />
          ) : plans.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-7 w-7 text-text-muted" />}
              title="No Active Membership Plans Available"
              description="Membership plans configured by the administrator will appear here once published."
              actionLabel="Contact Concierge"
              onAction={() => navigate('/contact')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
              {plans.map((plan, idx) => {
                const tierNum = String(idx + 1).padStart(2, '0');
                const monthsLabel = `${plan.durationMonths} calendar month${plan.durationMonths > 1 ? 's' : ''}`;
                const { originalPrice, discountLabel } = computePlanPricingMeta(plan, plans);
                return (
                  <PricingCard
                    key={plan._id || plan.slug}
                    tierLabel={plan.isPopular ? `Tier ${tierNum} // Recommended` : `Tier ${tierNum}`}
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
                    onSelect={() => handleSelectPlan(plan)}
                  />
                );
              })}
            </div>
          )}
        </Container>
      </section>

      {/* Feature Comparison */}
      <section className="py-14 md:py-20 bg-surface-lowest border-y border-border-divider">
        <Container>
          <ScrollReveal>
            <SectionHeading
              align="center"
              eyebrow="Granular Comparison"
              title="Detailed Plan Comparison"
              subtitle="Review facility access and member portal privileges across active membership tiers."
            />
          </ScrollReveal>
          <ScrollReveal delay={0.08} className="mt-10">
            <FeatureComparisonTable groups={comparisonGroups} />
          </ScrollReveal>
        </Container>
      </section>

      {/* Policy Assurances + Membership FAQs */}
      <section className="py-14 md:py-20 bg-canvas">
        <Container className="space-y-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Tilt3DCard maxTilt={4} className="rounded-xl">
              <Card padding="md" hover className="flex items-start gap-4 h-full">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-headline-sm text-text-primary">Fair Renewal Chaining</h3>
                  <p className="mt-1.5 text-body-md text-text-secondary">
                    Purchasing a new plan while your current membership is Active automatically queues the new term to start after your existing expiry date.
                  </p>
                </div>
              </Card>
            </Tilt3DCard>
            <Tilt3DCard maxTilt={4} className="rounded-xl">
              <Card padding="md" hover className="flex items-start gap-4 h-full">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-headline-sm text-text-primary">Verified Online Activation</h3>
                  <p className="mt-1.5 text-body-md text-text-secondary">
                    Memberships activate strictly after server-side Razorpay payment verification, keeping your billing and membership records accurate.
                  </p>
                </div>
              </Card>
            </Tilt3DCard>
          </div>

          <div className="max-w-3xl mx-auto">
            <SectionHeading
              align="center"
              eyebrow="Membership Questions"
              title="Frequently Asked About Plans"
            />
            <Accordion items={membershipFaqs} className="mt-8" />
          </div>

          <Card variant="highlighted" padding="lg" className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="font-display text-headline-md text-text-primary">Need Help Choosing A Plan?</h2>
              <p className="mt-1.5 text-body-md text-text-secondary">
                Reach out to our team with any questions about gym facilities or membership terms.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button variant="secondary" onClick={() => setInquiryOpen(true)}>
                Membership Inquiry
              </Button>
              <Link to={isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/register'}>
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {isAuthenticated ? 'Go To Portal' : 'Join Online'}
                </Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>

      <Modal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title="Membership & Admission Inquiry"
        subtitle="Ask about plan durations, renewals, or gym floor hours"
        size="md"
      >
        <ContactForm
          defaultFormType="membership"
          defaultSubject="Membership Plan Inquiry"
          sourcePage="/plans"
          hideTypeSelector
        />
      </Modal>
    </PublicLayout>
  );
}
