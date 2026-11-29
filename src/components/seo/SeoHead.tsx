import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  ROUTE_SEO_CONFIG,
  RouteSeoMetadata,
} from '../../lib/seoConfig';

interface SeoHeadProps {
  override?: Partial<RouteSeoMetadata>;
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${selectorAttr}="${attrValue}"]`
  );
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes page title, description, canonical URL, robots directives, and Open Graph tags per route.
 */
export const SeoHead: React.FC<SeoHeadProps> = ({ override }) => {
  const { pathname } = useLocation();
  const overrideKey = override
    ? `${override.title || ''}|${override.description || ''}|${override.path || ''}|${override.image || ''}|${override.noIndex ? '1' : '0'}`
    : '';

  useEffect(() => {
    const isUnknownRoute =
      !ROUTE_SEO_CONFIG[pathname] && !pathname.startsWith('/projects/');
    const base =
      ROUTE_SEO_CONFIG[pathname] ||
      (isUnknownRoute
        ? {
            title: 'Page Not Found | Trimurti Mining and Infrastructure',
            description:
              'The requested page could not be found on Trimurti Mining and Infrastructure Private Limited.',
            keywords: 'Trimurti Mining and Infrastructure',
            path: pathname,
            noIndex: true,
          }
        : ROUTE_SEO_CONFIG['/']);

    const meta: RouteSeoMetadata = {
      ...base,
      ...override,
      path: override?.path || base.path || pathname,
    };

    const canonicalUrl = buildCanonicalUrl(meta.path);
    const ogImage = meta.image || DEFAULT_OG_IMAGE;
    const ogImageAlt =
      meta.imageAlt || 'Trimurti Mining and Infrastructure operations overview';
    const robotsValue = meta.noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.title = meta.title;
    upsertCanonicalLink(canonicalUrl);

    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'keywords', meta.keywords);
    upsertMetaTag('name', 'robots', robotsValue);

    upsertMetaTag('property', 'og:type', meta.ogType || 'website');
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:image', ogImage);
    upsertMetaTag('property', 'og:image:alt', ogImageAlt);

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:image', ogImage);

    const gscToken = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION as string | undefined;
    if (gscToken && gscToken.trim()) {
      upsertMetaTag('name', 'google-site-verification', gscToken.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, overrideKey]);

  return null;
};
