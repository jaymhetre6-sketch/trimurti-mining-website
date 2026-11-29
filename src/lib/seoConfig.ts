import seoRoutesData from './seoRoutes.json';

export const SITE_URL = seoRoutesData.siteUrl;
export const DEFAULT_OG_IMAGE = seoRoutesData.defaultOgImage;

export interface RouteSeoMetadata {
  title: string;
  description: string;
  keywords: string;
  path: string;
  ogType?: 'website' | 'article';
  image?: string;
  imageAlt?: string;
  noIndex?: boolean;
  ssrHeading?: string;
  ssrSummary?: string;
}

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoMetadata> =
  seoRoutesData.routes as Record<string, RouteSeoMetadata>;

export function buildCanonicalUrl(path: string): string {
  if (!path || path === '/') {
    return `${SITE_URL}/`;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, '')}`;
}
