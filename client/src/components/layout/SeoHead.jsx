import { useEffect } from 'react';
import { useSettings } from '../../context/SettingsContext';

function upsertMeta(selector, attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export default function SeoHead({
  title = 'Aura Gym',
  description = 'Aura Gym — Premium dark fitness facility, structured membership plans, and member management platform.',
  path = '/',
  noIndex = false,
}) {
  const { settings } = useSettings();

  useEffect(() => {
    const brandName = settings?.gymName || 'Aura Gym';
    const seoCfg = settings?.seo || {};
    const themeCfg = settings?.theme || {};
    const override = Array.isArray(seoCfg.pageOverrides)
      ? seoCfg.pageOverrides.find((p) => p.path === path)
      : null;

    const rawTitle =
      override?.title || (path === '/' && seoCfg.defaultTitle ? seoCfg.defaultTitle : title);
    const fullTitle = rawTitle.includes(brandName) ? rawTitle : `${rawTitle} | ${brandName}`;
    document.title = fullTitle;

    const resolvedDescription =
      override?.description ||
      (path === '/' && seoCfg.defaultDescription ? seoCfg.defaultDescription : description);

    const effectiveNoIndex = Boolean(noIndex || override?.noIndex);

    upsertMeta('meta[name="description"]', 'name', 'description', resolvedDescription);
    if (seoCfg.keywords) {
      upsertMeta('meta[name="keywords"]', 'name', 'keywords', seoCfg.keywords);
    }
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', resolvedDescription);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
    if (seoCfg.ogImage) {
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', seoCfg.ogImage);
    }
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      effectiveNoIndex ? 'noindex, nofollow' : 'index, follow'
    );

    const baseOrigin = seoCfg.canonicalBaseUrl
      ? String(seoCfg.canonicalBaseUrl).replace(/\/+$/, '')
      : window.location.origin;
    const canonicalUrl = `${baseOrigin}${path}`;
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    if (themeCfg.faviconUrl) {
      let iconEl = document.head.querySelector('link[rel="icon"]');
      if (!iconEl) {
        iconEl = document.createElement('link');
        iconEl.setAttribute('rel', 'icon');
        document.head.appendChild(iconEl);
      }
      iconEl.setAttribute('href', themeCfg.faviconUrl);
    }
  }, [title, description, path, noIndex, settings]);

  return null;
}
