import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CloudUpload,
  Dumbbell,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Megaphone,
  MessageSquareQuote,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Textarea from '../../components/forms/Textarea';
import Select from '../../components/forms/Select';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { uploadFileToCloudinary } from '../../utils/cloudinaryUpload';
import { cn } from '../../utils/cn';
import {
  FAQ_CATEGORIES,
  SITE_SETTINGS_PLACEHOLDER,
  TESTIMONIALS_PLACEHOLDERS,
  TRAINING_PROGRAMS,
  TRAINING_SERVICES,
  WHY_CHOOSE_AURA,
} from '../../data/publicData';

const CMS_TABS = [
  { id: 'hero', label: 'Hero & Banner', icon: Megaphone },
  { id: 'about', label: 'About & Stats', icon: FileText },
  { id: 'programs', label: 'Programs & Services', icon: Dumbbell },
  { id: 'why', label: 'Why Choose & CTA', icon: Sparkles },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
  { id: 'sections', label: 'Sections & Order', icon: Eye },
  { id: 'seo', label: 'SEO & Branding', icon: Globe },
];

const DEFAULT_FLAT_FAQS = FAQ_CATEGORIES.flatMap((group) =>
  group.items.map((item, idx) => ({
    category: group.label,
    question: item.question,
    answer: item.answer,
    isEnabled: true,
    displayOrder: idx,
  }))
);

const DEFAULT_SECTION_VISIBILITY = {
  showAnnouncement: true,
  showHero: true,
  showStats: true,
  showAbout: true,
  showPrograms: true,
  showWhyChoose: true,
  showTrainers: true,
  showGallery: true,
  showPlans: true,
  showTestimonials: true,
  showFaq: true,
  showFinalCta: true,
};

const DEFAULT_SECTION_ORDER = [
  'hero',
  'stats',
  'about',
  'programs',
  'whyChoose',
  'trainers',
  'gallery',
  'plans',
  'testimonials',
  'faq',
  'finalCta',
];

const SECTION_LABELS = {
  hero: 'Hero Showcase Banner',
  stats: 'Facility Stats Strip',
  about: 'About Aura Gym',
  programs: 'Training Programs Grid',
  whyChoose: 'Why Choose Aura Gym',
  trainers: 'Expert Coaches Strip',
  gallery: 'Facility Gallery Showcase',
  plans: 'Membership Plans Preview',
  testimonials: 'Member Testimonials',
  faq: 'FAQs Preview',
  finalCta: 'Final Join Call-To-Action',
};

export default function AdminContentPage() {
  const settingsQuery = useAsyncData(adminService.getSettings, null);
  const { reloadSettings } = useSettings();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('hero');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [notice, setNotice] = useState(null);

  const [formState, setFormState] = useState({
    gymName: SITE_SETTINGS_PLACEHOLDER.gymName,
    logo: '',
    heroBadgeText: 'Strength • Conditioning • Digital Member Portal',
    heroTitle: SITE_SETTINGS_PLACEHOLDER.heroTitle,
    heroSubtitle: SITE_SETTINGS_PLACEHOLDER.heroSubtitle,
    heroDescription: '',
    heroImage: '',
    heroVideoUrl: '',
    ctaText: 'Explore Memberships',
    ctaLink: '/plans',
    secondaryCtaText: 'Join Now',
    secondaryCtaLink: '/services',
    announcementBanner: {
      enabled: false,
      text: '',
      linkText: '',
      linkUrl: '/plans',
      variant: 'accent',
    },
    aboutHeading: 'Engineered for Serious Training.',
    aboutContent: '',
    aboutStory: '',
    aboutMission: '',
    aboutVision: '',
    aboutPhilosophy: '',
    aboutImage: '',
    achievements: [],
    facilitiesText: '',
    footerContent: 'Strength, conditioning, and precision coaching built for athletes and everyday lifters alike.',
    trainingPrograms: TRAINING_PROGRAMS,
    services: TRAINING_SERVICES,
    whyChooseItems: WHY_CHOOSE_AURA,
    finalCta: {
      title: 'Start Your Transformation Today',
      description: 'Lock in your training membership in under 60 seconds with transparent plans and verified trainers.',
      primaryText: 'Choose A Plan',
      primaryLink: '/plans',
      secondaryText: 'Book Facility Visit',
      secondaryLink: '/contact',
    },
    testimonials: TESTIMONIALS_PLACEHOLDERS,
    faqItems: DEFAULT_FLAT_FAQS,
    sectionVisibility: DEFAULT_SECTION_VISIBILITY,
    sectionOrder: DEFAULT_SECTION_ORDER,
    theme: {
      siteTitle: 'Aura Gym',
      siteDescription: '',
      faviconUrl: '',
      accentColor: '#E53935',
      secondaryColor: '#1B1B1B',
      maintenanceMode: false,
      maintenanceMessage: 'Aura Gym portal is undergoing scheduled maintenance. Please check back shortly.',
    },
    seo: {
      defaultTitle: 'Aura Gym — Strength & Conditioning Facility',
      defaultDescription: '',
      keywords: 'gym, strength training, fitness, conditioning, personal training',
      ogImage: '',
      canonicalBaseUrl: '',
      pageOverrides: [],
    },
  });

  useEffect(() => {
    const d = settingsQuery.data;
    if (!d) return;

    setFormState({
      gymName: d.gymName || SITE_SETTINGS_PLACEHOLDER.gymName,
      logo: d.logo || '',
      heroBadgeText: d.heroBadgeText || 'Strength • Conditioning • Digital Member Portal',
      heroTitle: d.heroTitle || SITE_SETTINGS_PLACEHOLDER.heroTitle,
      heroSubtitle: d.heroSubtitle || SITE_SETTINGS_PLACEHOLDER.heroSubtitle,
      heroDescription: d.heroDescription || '',
      heroImage: Array.isArray(d.heroImages) ? d.heroImages[0] || '' : '',
      heroVideoUrl: d.heroVideoUrl || '',
      ctaText: d.ctaText || 'Explore Memberships',
      ctaLink: d.ctaLink || '/plans',
      secondaryCtaText: d.secondaryCtaText || 'Join Now',
      secondaryCtaLink: d.secondaryCtaLink || '/services',
      announcementBanner: {
        enabled: Boolean(d.announcementBanner?.enabled),
        text: d.announcementBanner?.text || '',
        linkText: d.announcementBanner?.linkText || '',
        linkUrl: d.announcementBanner?.linkUrl || '/plans',
        variant: d.announcementBanner?.variant || 'accent',
      },
      aboutHeading: d.aboutHeading || 'Engineered for Serious Training.',
      aboutContent: d.aboutContent || '',
      aboutStory: d.aboutStory || '',
      aboutMission: d.aboutMission || '',
      aboutVision: d.aboutVision || '',
      aboutPhilosophy: d.aboutPhilosophy || '',
      aboutImage: Array.isArray(d.aboutImages) ? d.aboutImages[0] || '' : '',
      achievements: Array.isArray(d.achievements) ? d.achievements : [],
      facilitiesText: Array.isArray(d.facilities) ? d.facilities.join('\n') : '',
      footerContent:
        d.footerContent ||
        'Strength, conditioning, and precision coaching built for athletes and everyday lifters alike.',
      trainingPrograms:
        Array.isArray(d.trainingPrograms) && d.trainingPrograms.length > 0
          ? d.trainingPrograms
          : TRAINING_PROGRAMS,
      services: Array.isArray(d.services) && d.services.length > 0 ? d.services : TRAINING_SERVICES,
      whyChooseItems:
        Array.isArray(d.whyChooseItems) && d.whyChooseItems.length > 0 ? d.whyChooseItems : WHY_CHOOSE_AURA,
      finalCta: {
        title: d.finalCta?.title || 'Start Your Transformation Today',
        description:
          d.finalCta?.description ||
          'Lock in your training membership in under 60 seconds with transparent plans and verified trainers.',
        primaryText: d.finalCta?.primaryText || 'Choose A Plan',
        primaryLink: d.finalCta?.primaryLink || '/plans',
        secondaryText: d.finalCta?.secondaryText || 'Book Facility Visit',
        secondaryLink: d.finalCta?.secondaryLink || '/contact',
      },
      testimonials:
        Array.isArray(d.testimonials) && d.testimonials.length > 0
          ? d.testimonials.map((t, idx) => ({
              quote: t.quote || '',
              author: t.author || '',
              meta: t.meta || '',
              avatar: t.avatar || '',
              rating: t.rating || 5,
              isApproved: t.isApproved !== false,
              isPublished: t.isPublished !== false,
              featured: Boolean(t.featured),
              displayOrder: t.displayOrder ?? idx,
            }))
          : TESTIMONIALS_PLACEHOLDERS,
      faqItems:
        Array.isArray(d.faqItems) && d.faqItems.length > 0
          ? d.faqItems.map((f, idx) => ({
              category: f.category || 'General',
              question: f.question || '',
              answer: f.answer || '',
              isEnabled: f.isEnabled !== false,
              displayOrder: f.displayOrder ?? idx,
            }))
          : DEFAULT_FLAT_FAQS,
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY, ...(d.sectionVisibility || {}) },
      sectionOrder:
        Array.isArray(d.sectionOrder) && d.sectionOrder.length > 0 ? d.sectionOrder : DEFAULT_SECTION_ORDER,
      theme: {
        siteTitle: d.theme?.siteTitle || 'Aura Gym',
        siteDescription: d.theme?.siteDescription || '',
        faviconUrl: d.theme?.faviconUrl || '',
        accentColor: d.theme?.accentColor || '#E53935',
        secondaryColor: d.theme?.secondaryColor || '#1B1B1B',
        maintenanceMode: Boolean(d.theme?.maintenanceMode),
        maintenanceMessage:
          d.theme?.maintenanceMessage || 'Aura Gym portal is undergoing scheduled maintenance. Please check back shortly.',
      },
      seo: {
        defaultTitle: d.seo?.defaultTitle || 'Aura Gym — Strength & Conditioning Facility',
        defaultDescription: d.seo?.defaultDescription || '',
        keywords: d.seo?.keywords || '',
        ogImage: d.seo?.ogImage || '',
        canonicalBaseUrl: d.seo?.canonicalBaseUrl || '',
        pageOverrides: Array.isArray(d.seo?.pageOverrides) ? d.seo.pageOverrides : [],
      },
    });
  }, [settingsQuery.data]);

  const handleImageUpload = async (key, onUrl) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploadingKey(key);
      try {
        const res = await uploadFileToCloudinary(file, 'auragym/cms');
        onUrl(res.imageUrl);
        showToast({ title: 'Image uploaded', message: 'Cloudinary URL attached to field.', variant: 'success' });
      } catch (err) {
        showToast({ title: 'Upload failed', message: err.response?.data?.message || err.message, variant: 'error' });
      } finally {
        setUploadingKey('');
      }
    };
    input.click();
  };

  const moveSection = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= formState.sectionOrder.length) return;
    setFormState((s) => {
      const next = [...s.sectionOrder];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...s, sectionOrder: next };
    });
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const normalizeService = (item, idx) => ({
      id: item.id || `item-${idx + 1}`,
      category: String(item.category || 'Training').trim() || 'Training',
      title: String(item.title || '').trim(),
      description: String(item.description || '').trim(),
      image: String(item.image || '').trim(),
      trainingType: String(item.trainingType || '').trim(),
      duration: String(item.duration || '').trim(),
      schedule: String(item.schedule || '').trim(),
      priceLabel: String(item.priceLabel || '').trim(),
      benefits: Array.isArray(item.benefits)
        ? item.benefits.filter(Boolean)
        : String(item.benefitsText || '')
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean),
      protocol: String(item.protocol || '').trim(),
      isFeatured: Boolean(item.isFeatured),
      isVisible: item.isVisible !== false,
      displayOrder: Number(item.displayOrder ?? idx),
    });

    const payload = {
      gymName: formState.gymName.trim(),
      logo: formState.logo.trim(),
      heroBadgeText: formState.heroBadgeText.trim(),
      heroTitle: formState.heroTitle.trim(),
      heroSubtitle: formState.heroSubtitle.trim(),
      heroDescription: formState.heroDescription.trim(),
      heroImages: formState.heroImage.trim() ? [formState.heroImage.trim()] : [],
      heroVideoUrl: formState.heroVideoUrl.trim(),
      ctaText: formState.ctaText.trim(),
      ctaLink: formState.ctaLink.trim() || '/plans',
      secondaryCtaText: formState.secondaryCtaText.trim(),
      secondaryCtaLink: formState.secondaryCtaLink.trim() || '/services',
      announcementBanner: formState.announcementBanner,
      aboutHeading: formState.aboutHeading.trim(),
      aboutContent: formState.aboutContent.trim(),
      aboutStory: formState.aboutStory.trim(),
      aboutMission: formState.aboutMission.trim(),
      aboutVision: formState.aboutVision.trim(),
      aboutPhilosophy: formState.aboutPhilosophy.trim(),
      aboutImages: formState.aboutImage.trim() ? [formState.aboutImage.trim()] : [],
      achievements: formState.achievements
        .filter((a) => String(a.label || '').trim() && String(a.value || '').trim())
        .map((a) => ({
          label: a.label.trim(),
          value: a.value.trim(),
          detail: String(a.detail || '').trim(),
        })),
      facilities: formState.facilitiesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      footerContent: formState.footerContent.trim(),
      trainingPrograms: formState.trainingPrograms
        .map(normalizeService)
        .filter((item) => item.title.length >= 2),
      services: formState.services.map(normalizeService).filter((item) => item.title.length >= 2),
      whyChooseItems: formState.whyChooseItems
        .filter((w) => String(w.title || '').trim().length >= 2)
        .map((w, idx) => ({
          id: w.id || `why-${idx + 1}`,
          title: w.title.trim(),
          description: String(w.description || '').trim(),
          tag: String(w.tag || '').trim(),
        })),
      finalCta: formState.finalCta,
      testimonials: formState.testimonials
        .filter((t) => String(t.quote || '').trim().length >= 3 && String(t.author || '').trim().length >= 2)
        .map((t, idx) => ({
          quote: t.quote.trim(),
          author: t.author.trim(),
          meta: String(t.meta || '').trim(),
          avatar: String(t.avatar || '').trim(),
          rating: Number(t.rating || 5),
          isApproved: t.isApproved !== false,
          isPublished: t.isPublished !== false,
          featured: Boolean(t.featured),
          displayOrder: Number(t.displayOrder ?? idx),
        })),
      faqItems: formState.faqItems
        .map((item, idx) => ({
          category: String(item.category || 'General Gym').trim() || 'General Gym',
          question: String(item.question || '').trim(),
          answer: String(item.answer || '').trim(),
          isEnabled: item.isEnabled !== false,
          displayOrder: Number(item.displayOrder ?? idx),
        }))
        .filter((item) => item.question.length >= 3 && item.answer.length >= 3),
      sectionVisibility: formState.sectionVisibility,
      sectionOrder: formState.sectionOrder,
      theme: formState.theme,
      seo: {
        ...formState.seo,
        pageOverrides: (formState.seo.pageOverrides || []).filter((p) => String(p.path || '').trim()),
      },
    };

    try {
      await adminService.updateSettings(payload);
      await Promise.all([settingsQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
      setNotice({
        variant: 'success',
        title: 'Live CMS Published',
        message: 'All website content, section visibility, SEO metadata, and branding updated cleanly in MongoDB and synced live.',
      });
      showToast({ title: 'CMS Updated', message: 'Public website refreshed immediately.', variant: 'success' });
    } catch (err) {
      setNotice({
        variant: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Unable to save CMS changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDashboardLayout>
      <SeoHead title="Website CMS Editor" description="Manage complete Aura Gym public website content" path="/admin/content" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Full Site CMS"
          title="Website Content Management"
          subtitle="Control every public headline, banner, program, service, testimonial, FAQ, section order, theme, and SEO tag from one workspace."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Website CMS' }]}
          actions={
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              leftIcon={<Save className="h-4 w-4" />}
              onClick={handleSaveAll}
            >
              Publish All CMS Changes
            </Button>
          }
        />

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
          {CMS_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-label-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-accent text-white'
                    : 'bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {notice && (
          <Alert
            variant={notice.variant}
            title={notice.title}
            message={notice.message}
            onDismiss={() => setNotice(null)}
          />
        )}

        {settingsQuery.error ? (
          <ErrorState title="Unable to Load CMS Data" message={settingsQuery.error} onRetry={settingsQuery.reload} />
        ) : settingsQuery.loading ? (
          <Skeleton className="h-96 w-full" variant="card" />
        ) : (
          <form onSubmit={handleSaveAll} className="space-y-6">
            {/* TAB 1: HERO & ANNOUNCEMENT BANNER */}
            {activeTab === 'hero' && (
              <div className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-divider">
                    <h2 className="font-display text-headline-sm text-text-primary">Hero Showcase Section</h2>
                    <Badge variant="accent">Home Page Top</Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Hero Top Eyebrow / Badge Text" htmlFor="cms-badge">
                      <Input
                        id="cms-badge"
                        value={formState.heroBadgeText}
                        onChange={(e) => setFormState((s) => ({ ...s, heroBadgeText: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Hero Headline" htmlFor="cms-hero-title">
                      <Input
                        id="cms-hero-title"
                        value={formState.heroTitle}
                        onChange={(e) => setFormState((s) => ({ ...s, heroTitle: e.target.value }))}
                      />
                    </FormField>
                  </div>

                  <FormField label="Hero Subtitle" htmlFor="cms-hero-sub">
                    <Textarea
                      id="cms-hero-sub"
                      rows={2}
                      value={formState.heroSubtitle}
                      onChange={(e) => setFormState((s) => ({ ...s, heroSubtitle: e.target.value }))}
                    />
                  </FormField>

                  <FormField label="Extended Hero Narrative (Optional)" htmlFor="cms-hero-desc">
                    <Textarea
                      id="cms-hero-desc"
                      rows={2}
                      value={formState.heroDescription}
                      onChange={(e) => setFormState((s) => ({ ...s, heroDescription: e.target.value }))}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <FormField label="Hero Background Image URL" htmlFor="cms-hero-img">
                      <Input
                        id="cms-hero-img"
                        value={formState.heroImage}
                        onChange={(e) => setFormState((s) => ({ ...s, heroImage: e.target.value }))}
                        placeholder="https://res.cloudinary.com/..."
                      />
                    </FormField>
                    <Button
                      type="button"
                      variant="secondary"
                      loading={uploadingKey === 'hero'}
                      leftIcon={<CloudUpload className="h-4 w-4" />}
                      onClick={() =>
                        handleImageUpload('hero', (url) => setFormState((s) => ({ ...s, heroImage: url })))
                      }
                    >
                      Upload Hero Image via Cloudinary
                    </Button>
                  </div>

                  <FormField label="Hero Video URL (Optional)" htmlFor="cms-hero-vid">
                    <Input
                      id="cms-hero-vid"
                      value={formState.heroVideoUrl}
                      onChange={(e) => setFormState((s) => ({ ...s, heroVideoUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField label="Primary CTA Text" htmlFor="cms-cta-primary">
                      <Input
                        id="cms-cta-primary"
                        value={formState.ctaText}
                        onChange={(e) => setFormState((s) => ({ ...s, ctaText: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Primary CTA Link" htmlFor="cms-cta-primary-link">
                      <Input
                        id="cms-cta-primary-link"
                        value={formState.ctaLink}
                        onChange={(e) => setFormState((s) => ({ ...s, ctaLink: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Secondary CTA Text" htmlFor="cms-cta-sec">
                      <Input
                        id="cms-cta-sec"
                        value={formState.secondaryCtaText}
                        onChange={(e) => setFormState((s) => ({ ...s, secondaryCtaText: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Secondary CTA Link" htmlFor="cms-cta-sec-link">
                      <Input
                        id="cms-cta-sec-link"
                        value={formState.secondaryCtaLink}
                        onChange={(e) => setFormState((s) => ({ ...s, secondaryCtaLink: e.target.value }))}
                      />
                    </FormField>
                  </div>
                </Card>

                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Top Announcement Promo Bar</h2>
                  <Checkbox
                    id="cms-ann-enabled"
                    label="Show top announcement banner across public pages"
                    checked={formState.announcementBanner.enabled}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        announcementBanner: { ...s.announcementBanner, enabled: e.target.checked },
                      }))
                    }
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="lg:col-span-2">
                      <FormField label="Banner Message" htmlFor="ann-text">
                        <Input
                          id="ann-text"
                          value={formState.announcementBanner.text}
                          onChange={(e) =>
                            setFormState((s) => ({
                              ...s,
                              announcementBanner: { ...s.announcementBanner, text: e.target.value },
                            }))
                          }
                          placeholder="Summer Strength Challenge starts Monday — 20% off Yearly!"
                        />
                      </FormField>
                    </div>
                    <FormField label="Link Label" htmlFor="ann-link-text">
                      <Input
                        id="ann-link-text"
                        value={formState.announcementBanner.linkText}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            announcementBanner: { ...s.announcementBanner, linkText: e.target.value },
                          }))
                        }
                        placeholder="View Plans"
                      />
                    </FormField>
                    <FormField label="Banner Style" htmlFor="ann-variant">
                      <Select
                        id="ann-variant"
                        value={formState.announcementBanner.variant}
                        options={[
                          { value: 'accent', label: 'Crimson Accent' },
                          { value: 'info', label: 'Slate Info' },
                          { value: 'warning', label: 'Amber Promo' },
                        ]}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            announcementBanner: { ...s.announcementBanner, variant: e.target.value },
                          }))
                        }
                      />
                    </FormField>
                  </div>
                </Card>
              </div>
            )}

            {/* TAB 2: ABOUT & ACHIEVEMENTS */}
            {activeTab === 'about' && (
              <div className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">About Narrative & Facility Story</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <FormField label="About Section Heading" htmlFor="cms-about-heading">
                      <Input
                        id="cms-about-heading"
                        value={formState.aboutHeading}
                        onChange={(e) => setFormState((s) => ({ ...s, aboutHeading: e.target.value }))}
                      />
                    </FormField>
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <FormField label="About Feature Image URL" htmlFor="cms-about-img">
                          <Input
                            id="cms-about-img"
                            value={formState.aboutImage}
                            onChange={(e) => setFormState((s) => ({ ...s, aboutImage: e.target.value }))}
                          />
                        </FormField>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        loading={uploadingKey === 'about'}
                        onClick={() =>
                          handleImageUpload('about', (url) => setFormState((s) => ({ ...s, aboutImage: url })))
                        }
                      >
                        Upload
                      </Button>
                    </div>
                  </div>

                  <FormField label="About Summary (Home & About Hero)" htmlFor="cms-about">
                    <Textarea
                      id="cms-about"
                      rows={3}
                      value={formState.aboutContent}
                      onChange={(e) => setFormState((s) => ({ ...s, aboutContent: e.target.value }))}
                    />
                  </FormField>

                  <FormField label="Brand Origin Story (Optional)" htmlFor="cms-story">
                    <Textarea
                      id="cms-story"
                      rows={3}
                      value={formState.aboutStory}
                      onChange={(e) => setFormState((s) => ({ ...s, aboutStory: e.target.value }))}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="Our Mission" htmlFor="cms-mission">
                      <Textarea
                        id="cms-mission"
                        rows={3}
                        value={formState.aboutMission}
                        onChange={(e) => setFormState((s) => ({ ...s, aboutMission: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="Our Vision" htmlFor="cms-vision">
                      <Textarea
                        id="cms-vision"
                        rows={3}
                        value={formState.aboutVision}
                        onChange={(e) => setFormState((s) => ({ ...s, aboutVision: e.target.value }))}
                      />
                    </FormField>
                  </div>

                  <FormField label="Training Philosophy Note" htmlFor="cms-philosophy">
                    <Textarea
                      id="cms-philosophy"
                      rows={2}
                      value={formState.aboutPhilosophy}
                      onChange={(e) => setFormState((s) => ({ ...s, aboutPhilosophy: e.target.value }))}
                    />
                  </FormField>

                  <FormField label="Key Facility Highlights (One per line)" htmlFor="cms-facilities">
                    <Textarea
                      id="cms-facilities"
                      rows={3}
                      value={formState.facilitiesText}
                      onChange={(e) => setFormState((s) => ({ ...s, facilitiesText: e.target.value }))}
                    />
                  </FormField>

                  <FormField label="Footer Summary Copy" htmlFor="cms-footer">
                    <Textarea
                      id="cms-footer"
                      rows={2}
                      value={formState.footerContent}
                      onChange={(e) => setFormState((s) => ({ ...s, footerContent: e.target.value }))}
                    />
                  </FormField>
                </Card>

                <Card padding="lg" className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-accent" />
                      <h2 className="font-display text-headline-sm text-text-primary">Achievements / Stats Strip</h2>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() =>
                        setFormState((s) => ({
                          ...s,
                          achievements: [...s.achievements, { value: '15,000+', label: 'Sq Ft Facility', detail: '' }],
                        }))
                      }
                    >
                      Add Stat
                    </Button>
                  </div>

                  {formState.achievements.length === 0 ? (
                    <p className="text-caption text-text-muted">No custom stats added yet. Public page displays built-in gym capacity highlights.</p>
                  ) : (
                    <div className="space-y-3">
                      {formState.achievements.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-surface-secondary p-3 rounded-lg border border-border-subtle">
                          <div className="sm:col-span-3">
                            <FormField label="Value" id={`ach-v-${idx}`}>
                              <Input
                                id={`ach-v-${idx}`}
                                value={item.value}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    achievements: s.achievements.map((a, i) => (i === idx ? { ...a, value: e.target.value } : a)),
                                  }))
                                }
                              />
                            </FormField>
                          </div>
                          <div className="sm:col-span-4">
                            <FormField label="Label" id={`ach-l-${idx}`}>
                              <Input
                                id={`ach-l-${idx}`}
                                value={item.label}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    achievements: s.achievements.map((a, i) => (i === idx ? { ...a, label: e.target.value } : a)),
                                  }))
                                }
                              />
                            </FormField>
                          </div>
                          <div className="sm:col-span-4">
                            <FormField label="Detail" id={`ach-d-${idx}`}>
                              <Input
                                id={`ach-d-${idx}`}
                                value={item.detail || ''}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    achievements: s.achievements.map((a, i) => (i === idx ? { ...a, detail: e.target.value } : a)),
                                  }))
                                }
                              />
                            </FormField>
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  achievements: s.achievements.filter((_, i) => i !== idx),
                                }))
                              }
                            >
                              <Trash2 className="h-4 w-4 text-status-error" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* TAB 3: PROGRAMS & SERVICES */}
            {activeTab === 'programs' && (
              <div className="space-y-6">
                {[
                  { field: 'trainingPrograms', title: 'Home Page Training Programs' },
                  { field: 'services', title: 'Services Page Catalog' },
                ].map(({ field, title }) => (
                  <Card key={field} padding="lg" className="space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-divider">
                      <h2 className="font-display text-headline-sm text-text-primary">{title}</h2>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        leftIcon={<Plus className="h-4 w-4" />}
                        onClick={() =>
                          setFormState((s) => ({
                            ...s,
                            [field]: [
                              ...s[field],
                              {
                                id: `${field}-${Date.now()}`,
                                category: 'Strength',
                                title: 'New Program',
                                description: '',
                                duration: '60 mins',
                                schedule: 'Mon–Sat',
                                priceLabel: '',
                                isVisible: true,
                                isFeatured: false,
                                displayOrder: s[field].length,
                              },
                            ],
                          }))
                        }
                      >
                        Add Item
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {formState[field].map((item, idx) => (
                        <div key={item.id || idx} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="text-label-sm uppercase text-text-muted">#{idx + 1}</span>
                              <Checkbox
                                label="Visible"
                                checked={item.isVisible !== false}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    [field]: s[field].map((x, i) => (i === idx ? { ...x, isVisible: e.target.checked } : x)),
                                  }))
                                }
                              />
                              <Checkbox
                                label="Featured"
                                checked={Boolean(item.isFeatured)}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    [field]: s[field].map((x, i) => (i === idx ? { ...x, isFeatured: e.target.checked } : x)),
                                  }))
                                }
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setFormState((s) => ({
                                  ...s,
                                  [field]: s[field].filter((_, i) => i !== idx),
                                }))
                              }
                            >
                              <Trash2 className="h-4 w-4 text-status-error" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <FormField label="Category" id={`${field}-cat-${idx}`}>
                              <Input
                                id={`${field}-cat-${idx}`}
                                value={item.category || ''}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    [field]: s[field].map((x, i) => (i === idx ? { ...x, category: e.target.value } : x)),
                                  }))
                                }
                              />
                            </FormField>
                            <FormField label="Title" id={`${field}-title-${idx}`}>
                              <Input
                                id={`${field}-title-${idx}`}
                                value={item.title || ''}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    [field]: s[field].map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                                  }))
                                }
                              />
                            </FormField>
                            <FormField label="Duration / Schedule" id={`${field}-dur-${idx}`}>
                              <Input
                                id={`${field}-dur-${idx}`}
                                value={item.duration || ''}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    [field]: s[field].map((x, i) => (i === idx ? { ...x, duration: e.target.value } : x)),
                                  }))
                                }
                              />
                            </FormField>
                          </div>

                          <FormField label="Description" id={`${field}-desc-${idx}`}>
                            <Textarea
                              id={`${field}-desc-${idx}`}
                              rows={2}
                              value={item.description || ''}
                              onChange={(e) =>
                                setFormState((s) => ({
                                  ...s,
                                  [field]: s[field].map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)),
                                }))
                              }
                            />
                          </FormField>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* TAB 4: WHY CHOOSE & FINAL CTA */}
            {activeTab === 'why' && (
              <div className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-divider">
                    <h2 className="font-display text-headline-sm text-text-primary">Why Choose Aura Gym Pillars</h2>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() =>
                        setFormState((s) => ({
                          ...s,
                          whyChooseItems: [
                            ...s.whyChooseItems,
                            { id: `why-${Date.now()}`, title: 'New Advantage', description: '', tag: 'Facility' },
                          ],
                        }))
                      }
                    >
                      Add Pillar
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {formState.whyChooseItems.map((item, idx) => (
                      <div key={item.id || idx} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-caption text-text-muted">Pillar #{idx + 1}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setFormState((s) => ({
                                ...s,
                                whyChooseItems: s.whyChooseItems.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            <Trash2 className="h-4 w-4 text-status-error" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <FormField label="Tag" id={`why-tag-${idx}`}>
                            <Input
                              id={`why-tag-${idx}`}
                              value={item.tag || ''}
                              onChange={(e) =>
                                setFormState((s) => ({
                                  ...s,
                                  whyChooseItems: s.whyChooseItems.map((x, i) => (i === idx ? { ...x, tag: e.target.value } : x)),
                                }))
                              }
                            />
                          </FormField>
                          <div className="sm:col-span-2">
                            <FormField label="Title" id={`why-title-${idx}`}>
                              <Input
                                id={`why-title-${idx}`}
                                value={item.title || ''}
                                onChange={(e) =>
                                  setFormState((s) => ({
                                    ...s,
                                    whyChooseItems: s.whyChooseItems.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                                  }))
                                }
                              />
                            </FormField>
                          </div>
                        </div>
                        <FormField label="Description" id={`why-desc-${idx}`}>
                          <Textarea
                            id={`why-desc-${idx}`}
                            rows={2}
                            value={item.description || ''}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                whyChooseItems: s.whyChooseItems.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)),
                              }))
                            }
                          />
                        </FormField>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Final Home Call-To-Action Band</h2>
                  <FormField label="Headline" id="fcta-title">
                    <Input
                      id="fcta-title"
                      value={formState.finalCta.title}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, title: e.target.value } }))
                      }
                    />
                  </FormField>
                  <FormField label="Description" id="fcta-desc">
                    <Textarea
                      id="fcta-desc"
                      rows={2}
                      value={formState.finalCta.description}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, description: e.target.value } }))
                      }
                    />
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField label="Primary Button Text" id="fcta-p-text">
                      <Input
                        id="fcta-p-text"
                        value={formState.finalCta.primaryText}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, primaryText: e.target.value } }))
                        }
                      />
                    </FormField>
                    <FormField label="Primary Button Link" id="fcta-p-link">
                      <Input
                        id="fcta-p-link"
                        value={formState.finalCta.primaryLink}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, primaryLink: e.target.value } }))
                        }
                      />
                    </FormField>
                    <FormField label="Secondary Button Text" id="fcta-s-text">
                      <Input
                        id="fcta-s-text"
                        value={formState.finalCta.secondaryText}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, secondaryText: e.target.value } }))
                        }
                      />
                    </FormField>
                    <FormField label="Secondary Button Link" id="fcta-s-link">
                      <Input
                        id="fcta-s-link"
                        value={formState.finalCta.secondaryLink}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, finalCta: { ...s.finalCta, secondaryLink: e.target.value } }))
                        }
                      />
                    </FormField>
                  </div>
                </Card>
              </div>
            )}

            {/* TAB 5: TESTIMONIALS */}
            {activeTab === 'testimonials' && (
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-divider">
                  <h2 className="font-display text-headline-sm text-text-primary">Member Testimonials Moderation</h2>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() =>
                      setFormState((s) => ({
                        ...s,
                        testimonials: [
                          ...s.testimonials,
                          { quote: '', author: '', meta: 'Member', rating: 5, isApproved: true, isPublished: true, featured: false },
                        ],
                      }))
                    }
                  >
                    Add Testimonial
                  </Button>
                </div>

                <div className="space-y-4">
                  {formState.testimonials.map((t, idx) => (
                    <div key={idx} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-4">
                          <Checkbox
                            label="Approved"
                            checked={t.isApproved !== false}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, isApproved: e.target.checked } : x)),
                              }))
                            }
                          />
                          <Checkbox
                            label="Published"
                            checked={t.isPublished !== false}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, isPublished: e.target.checked } : x)),
                              }))
                            }
                          />
                          <Checkbox
                            label="Featured"
                            checked={Boolean(t.featured)}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, featured: e.target.checked } : x)),
                              }))
                            }
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setFormState((s) => ({
                              ...s,
                              testimonials: s.testimonials.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-status-error" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <FormField label="Member Name" id={`tm-auth-${idx}`}>
                          <Input
                            id={`tm-auth-${idx}`}
                            value={t.author}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, author: e.target.value } : x)),
                              }))
                            }
                          />
                        </FormField>
                        <FormField label="Program / Role Label" id={`tm-meta-${idx}`}>
                          <Input
                            id={`tm-meta-${idx}`}
                            value={t.meta || ''}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, meta: e.target.value } : x)),
                              }))
                            }
                          />
                        </FormField>
                        <FormField label="Star Rating (1-5)" id={`tm-rate-${idx}`}>
                          <Input
                            id={`tm-rate-${idx}`}
                            type="number"
                            min={1}
                            max={5}
                            value={t.rating ?? 5}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, rating: e.target.value } : x)),
                              }))
                            }
                          />
                        </FormField>
                      </div>

                      <FormField label="Testimonial Quote" id={`tm-quote-${idx}`}>
                        <Textarea
                          id={`tm-quote-${idx}`}
                          rows={2}
                          value={t.quote}
                          onChange={(e) =>
                            setFormState((s) => ({
                              ...s,
                              testimonials: s.testimonials.map((x, i) => (i === idx ? { ...x, quote: e.target.value } : x)),
                            }))
                          }
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* TAB 6: FAQS */}
            {activeTab === 'faqs' && (
              <Card padding="lg" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-divider">
                  <h2 className="font-display text-headline-sm text-text-primary">Frequently Asked Questions</h2>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() =>
                      setFormState((s) => ({
                        ...s,
                        faqItems: [...s.faqItems, { category: 'General Gym', question: '', answer: '', isEnabled: true }],
                      }))
                    }
                  >
                    Add FAQ
                  </Button>
                </div>

                <div className="space-y-4">
                  {formState.faqItems.map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <Checkbox
                          label={`FAQ #${idx + 1} Enabled on Public Site`}
                          checked={item.isEnabled !== false}
                          onChange={(e) =>
                            setFormState((s) => ({
                              ...s,
                              faqItems: s.faqItems.map((f, i) => (i === idx ? { ...f, isEnabled: e.target.checked } : f)),
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setFormState((s) => ({
                              ...s,
                              faqItems: s.faqItems.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4 text-status-error" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <FormField label="Category" htmlFor={`faq-cat-${idx}`}>
                          <Input
                            id={`faq-cat-${idx}`}
                            value={item.category}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                faqItems: s.faqItems.map((f, i) => (i === idx ? { ...f, category: e.target.value } : f)),
                              }))
                            }
                          />
                        </FormField>
                        <div className="md:col-span-2">
                          <FormField label="Question" htmlFor={`faq-q-${idx}`}>
                            <Input
                              id={`faq-q-${idx}`}
                              value={item.question}
                              onChange={(e) =>
                                setFormState((s) => ({
                                  ...s,
                                  faqItems: s.faqItems.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)),
                                }))
                              }
                            />
                          </FormField>
                        </div>
                      </div>
                      <FormField label="Answer" htmlFor={`faq-a-${idx}`}>
                        <Textarea
                          id={`faq-a-${idx}`}
                          rows={2}
                          value={item.answer}
                          onChange={(e) =>
                            setFormState((s) => ({
                              ...s,
                              faqItems: s.faqItems.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)),
                            }))
                          }
                        />
                      </FormField>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* TAB 7: SECTIONS VISIBILITY & ORDER */}
            {activeTab === 'sections' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card padding="lg" className="space-y-3">
                  <h2 className="font-display text-headline-sm text-text-primary">Section Visibility Controls</h2>
                  <p className="text-caption text-text-muted">Toggle any public Home section on or off instantly.</p>
                  <div className="space-y-2.5 pt-2">
                    {Object.entries(DEFAULT_SECTION_VISIBILITY).map(([key]) => (
                      <Checkbox
                        key={key}
                        label={key.replace(/^show/, 'Show ').replace(/([A-Z])/g, ' $1').trim()}
                        checked={formState.sectionVisibility[key] !== false}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            sectionVisibility: { ...s.sectionVisibility, [key]: e.target.checked },
                          }))
                        }
                      />
                    ))}
                  </div>
                </Card>

                <Card padding="lg" className="space-y-3">
                  <h2 className="font-display text-headline-sm text-text-primary">Home Section Render Order</h2>
                  <p className="text-caption text-text-muted">Reorder sections from top to bottom cleanly.</p>
                  <div className="space-y-2 pt-2">
                    {formState.sectionOrder.map((secKey, idx) => (
                      <div
                        key={secKey}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-secondary px-3.5 py-2.5"
                      >
                        <span className="text-body-md font-medium text-text-primary">
                          {idx + 1}. {SECTION_LABELS[secKey] || secKey}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={idx === formState.sectionOrder.length - 1}
                            onClick={() => moveSection(idx, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {/* TAB 8: SEO, BRANDING & MAINTENANCE */}
            {activeTab === 'seo' && (
              <div className="space-y-6">
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Branding, Theme & Maintenance Mode</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <FormField label="Brand Logo URL (Header & Footer)" htmlFor="cms-logo">
                      <Input
                        id="cms-logo"
                        value={formState.logo}
                        onChange={(e) => setFormState((s) => ({ ...s, logo: e.target.value }))}
                        placeholder="https://res.cloudinary.com/..."
                      />
                    </FormField>
                    <Button
                      type="button"
                      variant="secondary"
                      loading={uploadingKey === 'logo'}
                      leftIcon={<CloudUpload className="h-4 w-4" />}
                      onClick={() => handleImageUpload('logo', (url) => setFormState((s) => ({ ...s, logo: url })))}
                    >
                      Upload Brand Logo
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <FormField label="Browser Favicon URL" htmlFor="cms-fav">
                      <Input
                        id="cms-fav"
                        value={formState.theme.faviconUrl}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, theme: { ...s.theme, faviconUrl: e.target.value } }))
                        }
                      />
                    </FormField>
                    <Button
                      type="button"
                      variant="secondary"
                      loading={uploadingKey === 'favicon'}
                      leftIcon={<CloudUpload className="h-4 w-4" />}
                      onClick={() =>
                        handleImageUpload('favicon', (url) =>
                          setFormState((s) => ({ ...s, theme: { ...s.theme, faviconUrl: url } }))
                        )
                      }
                    >
                      Upload Favicon
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Primary Accent Color (Hex)" htmlFor="cms-accent">
                      <Input
                        id="cms-accent"
                        value={formState.theme.accentColor}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, theme: { ...s.theme, accentColor: e.target.value } }))
                        }
                      />
                    </FormField>
                    <FormField label="Site Title Label" htmlFor="cms-site-title">
                      <Input
                        id="cms-site-title"
                        value={formState.theme.siteTitle}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, theme: { ...s.theme, siteTitle: e.target.value } }))
                        }
                      />
                    </FormField>
                  </div>

                  <div className="rounded-lg border border-status-warning/40 bg-status-warning/10 p-4 space-y-3">
                    <Checkbox
                      id="cms-maint"
                      label="Enable Public Maintenance Mode"
                      description="Shows a clean maintenance notice banner on public pages while keeping Admin Portal accessible."
                      checked={formState.theme.maintenanceMode}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, theme: { ...s.theme, maintenanceMode: e.target.checked } }))
                      }
                    />
                    <FormField label="Maintenance Banner Message" htmlFor="cms-maint-msg">
                      <Input
                        id="cms-maint-msg"
                        value={formState.theme.maintenanceMessage}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, theme: { ...s.theme, maintenanceMessage: e.target.value } }))
                        }
                      />
                    </FormField>
                  </div>
                </Card>

                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-headline-sm text-text-primary">Global SEO & OpenGraph Meta</h2>
                  <FormField label="Default Meta Title" htmlFor="seo-title">
                    <Input
                      id="seo-title"
                      value={formState.seo.defaultTitle}
                      onChange={(e) => setFormState((s) => ({ ...s, seo: { ...s.seo, defaultTitle: e.target.value } }))}
                    />
                  </FormField>
                  <FormField label="Default Meta Description" htmlFor="seo-desc">
                    <Textarea
                      id="seo-desc"
                      rows={2}
                      value={formState.seo.defaultDescription}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, seo: { ...s.seo, defaultDescription: e.target.value } }))
                      }
                    />
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Keywords" htmlFor="seo-kw">
                      <Input
                        id="seo-kw"
                        value={formState.seo.keywords}
                        onChange={(e) => setFormState((s) => ({ ...s, seo: { ...s.seo, keywords: e.target.value } }))}
                      />
                    </FormField>
                    <FormField label="OpenGraph Preview Image URL" htmlFor="seo-og">
                      <Input
                        id="seo-og"
                        value={formState.seo.ogImage}
                        onChange={(e) => setFormState((s) => ({ ...s, seo: { ...s.seo, ogImage: e.target.value } }))}
                      />
                    </FormField>
                  </div>
                </Card>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save & Publish Website Content
              </Button>
            </div>
          </form>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
