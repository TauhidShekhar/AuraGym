import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { publicService } from '../services/publicService';
import {
  FAQ_CATEGORIES,
  SITE_SETTINGS_PLACEHOLDER,
  TRAINING_PROGRAMS,
  TRAINING_SERVICES,
  WHY_CHOOSE_AURA,
} from '../data/publicData';
import { DEFAULT_FLOATING_ACTIONS } from '../utils/contactLinks';

const SettingsContext = createContext(null);
const SYNC_CHANNEL_NAME = 'auragym_live_sync';
const SYNC_STORAGE_KEY = 'auragym_live_sync_ts';

export function broadcastLiveContentUpdate() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'CONTENT_UPDATED', ts: Date.now() });
      ch.close();
    }
    localStorage.setItem(SYNC_STORAGE_KEY, String(Date.now()));
  } catch {
    // Safe fallback if storage/BroadcastChannel unavailable
  }
}

export function parseOpeningHoursList(openingHours) {
  if (Array.isArray(openingHours) && openingHours.length > 0) {
    return openingHours;
  }
  if (typeof openingHours === 'string' && openingHours.trim()) {
    const segments = openingHours
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    return segments.map((seg) => {
      const idx = seg.indexOf(':');
      if (idx === -1) return { days: 'Gym Hours', time: seg };
      return { days: seg.slice(0, idx).trim(), time: seg.slice(idx + 1).trim() };
    });
  }
  return SITE_SETTINGS_PLACEHOLDER.openingHours;
}

export function groupFaqItemsByCategory(faqItems) {
  if (!Array.isArray(faqItems) || faqItems.length === 0) {
    return FAQ_CATEGORIES;
  }

  const map = new Map();
  for (const item of faqItems) {
    if (!item?.question || !item?.answer || item.isEnabled === false) continue;
    const label = String(item.category || 'General Gym').trim();
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!map.has(id)) {
      map.set(id, { id, label, items: [] });
    }
    map.get(id).items.push({ question: item.question, answer: item.answer });
  }

  return map.size > 0 ? Array.from(map.values()) : FAQ_CATEGORIES;
}

export function SettingsProvider({ children }) {
  const [rawSettings, setRawSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncVersion, setSyncVersion] = useState(0);
  const versionRef = useRef(null);

  const reloadSettings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await publicService.getPublicSettings();
      const next = res.data || null;
      setRawSettings(next);
      if (next?.version) {
        versionRef.current = next.version;
      }
      setSyncVersion((v) => v + 1);
    } catch (err) {
      if (!silent) {
        setError(err.response?.data?.message || 'Unable to load website settings.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadSettings();
  }, [reloadSettings]);

  // Cross-tab BroadcastChannel + visibility focus + lightweight version polling for live updates
  useEffect(() => {
    let ch = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.onmessage = () => {
        reloadSettings({ silent: true });
      };
    }

    const onStorage = (e) => {
      if (e.key === SYNC_STORAGE_KEY) {
        reloadSettings({ silent: true });
      }
    };
    window.addEventListener('storage', onStorage);

    const checkVersion = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await publicService.getSettingsVersion();
        const remoteVer = res.data?.version;
        if (remoteVer && versionRef.current !== null && remoteVer !== versionRef.current) {
          versionRef.current = remoteVer;
          await reloadSettings({ silent: true });
        } else if (remoteVer && versionRef.current === null) {
          versionRef.current = remoteVer;
        }
      } catch {
        // Ignore transient offline polls
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkVersion();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const interval = setInterval(checkVersion, 25000);

    return () => {
      ch?.close();
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, [reloadSettings]);

  const settings = useMemo(() => {
    const src = rawSettings || {};
    const dbFaq = Array.isArray(src.faqItems) && src.faqItems.length > 0;
    const dbServices = Array.isArray(src.services) && src.services.length > 0;
    const dbPrograms = Array.isArray(src.trainingPrograms) && src.trainingPrograms.length > 0;
    const dbWhy = Array.isArray(src.whyChooseItems) && src.whyChooseItems.length > 0;
    const dbTestimonials = Array.isArray(src.testimonials) && src.testimonials.length > 0;

    return {
      ...SITE_SETTINGS_PLACEHOLDER,
      ...src,
      gymName: src.gymName || SITE_SETTINGS_PLACEHOLDER.gymName,
      logo: src.logo || '',
      heroBadgeText: src.heroBadgeText || 'Strength • Conditioning • Digital Member Portal',
      heroTitle: src.heroTitle || SITE_SETTINGS_PLACEHOLDER.heroTitle,
      heroSubtitle: src.heroSubtitle || SITE_SETTINGS_PLACEHOLDER.heroSubtitle,
      heroDescription: src.heroDescription || '',
      heroVideoUrl: src.heroVideoUrl || '',
      ctaText: src.ctaText || 'Join Aura Gym',
      ctaLink: src.ctaLink || '/plans',
      secondaryCtaText: src.secondaryCtaText || 'Explore Our Facility',
      secondaryCtaLink: src.secondaryCtaLink || '/services',
      aboutHeading: src.aboutHeading || 'Strength, Discipline & Personal Growth',
      aboutStory: src.aboutStory || '',
      aboutMission:
        src.aboutMission ||
        'Provide a welcoming, high-standard gym floor supported by experienced trainers and a clear, dependable online membership experience with zero hidden complexity.',
      aboutVision:
        src.aboutVision ||
        'Set the benchmark for modern community gyms by uniting physical training excellence with transparent digital tools for members and administrators alike.',
      aboutPhilosophy:
        src.aboutPhilosophy ||
        'Our Monthly, Half-Yearly, and Yearly memberships reflect this philosophy—letting members pick the term that matches their commitment without surprise lock-in tricks.',
      aboutImages: Array.isArray(src.aboutImages) ? src.aboutImages : [],
      achievements: Array.isArray(src.achievements) ? src.achievements : [],
      trainingPrograms: dbPrograms ? src.trainingPrograms : TRAINING_PROGRAMS,
      services: dbServices ? src.services : TRAINING_SERVICES,
      whyChooseItems: dbWhy ? src.whyChooseItems : WHY_CHOOSE_AURA,
      faqCategories: dbFaq ? groupFaqItemsByCategory(src.faqItems) : FAQ_CATEGORIES,
      faqFromDb: dbFaq,
      servicesFromDb: dbServices,
      whyChooseFromDb: dbWhy,
      testimonials: dbTestimonials ? src.testimonials : [],
      announcementBanner: src.announcementBanner || { enabled: false },
      finalCta: src.finalCta || {},
      contactPage: src.contactPage || {},
      sectionVisibility: {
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
        ...(src.sectionVisibility || {}),
      },
      sectionOrder:
        Array.isArray(src.sectionOrder) && src.sectionOrder.length > 0
          ? src.sectionOrder
          : [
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
            ],
      seo: src.seo || {},
      theme: src.theme || {},
      address: src.address || SITE_SETTINGS_PLACEHOLDER.address,
      phone: src.phone || SITE_SETTINGS_PLACEHOLDER.phone,
      email: src.email || SITE_SETTINGS_PLACEHOLDER.email,
      openingHoursText:
        typeof src.openingHours === 'string' && src.openingHours.trim()
          ? src.openingHours
          : 'Mon – Sat: 05:00 AM – 11:00 PM | Sun: 06:00 AM – 09:00 PM',
      openingHoursList: parseOpeningHoursList(src.openingHours),
      socialLinks: {
        ...SITE_SETTINGS_PLACEHOLDER.socialLinks,
        ...(src.socialLinks || {}),
      },
      floatingActions: {
        ...DEFAULT_FLOATING_ACTIONS,
        ...(src.floatingActions || {}),
      },
    };
  }, [rawSettings]);

  const value = useMemo(
    () => ({
      settings,
      rawSettings,
      syncVersion,
      isConfigured: Boolean(rawSettings),
      usingFallback: !loading && !rawSettings,
      loading,
      error,
      reloadSettings,
    }),
    [settings, rawSettings, syncVersion, loading, error, reloadSettings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
