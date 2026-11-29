export const SITE_URL = 'https://trimurtimininginfrastructure.in';
export const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1200&q=80';

export interface RouteSeoMetadata {
  title: string;
  description: string;
  keywords: string;
  path: string;
  ogType?: 'website' | 'article';
  image?: string;
  imageAlt?: string;
  noIndex?: boolean;
}

const CORE_KEYWORDS =
  'TRIMURTI MINING AND INFRASTRUCTURE, TRIMURTI MINING, TRIMURTI INFRASTRUCTURE PRIVATE LIMITED, TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED, Mining and Infrastructure Company in Maharashtra, Mining Services, Infrastructure Development, Mining Contractor';

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoMetadata> = {
  '/': {
    title: 'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED | Mining & Infrastructure',
    description:
      'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED is a mining and infrastructure company in Maharashtra delivering mining services, bulk earthwork, excavation, road construction, civil works, and material handling.',
    keywords: `${CORE_KEYWORDS}, Civil Construction, Earthwork and Excavation, Road Construction, Material Handling`,
    path: '/',
  },
  '/about': {
    title:
      'About TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED | Leadership & Corporate Profile',
    description:
      'Corporate profile, vision, mission, quality and zero-harm safety commitments, and board leadership (Gaurav Aabaso Darekar and Ayush Ravindra Shinde) of TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.',
    keywords: `${CORE_KEYWORDS}, About Trimurti Mining, Gaurav Aabaso Darekar, Ayush Ravindra Shinde`,
    path: '/about',
  },
  '/services': {
    title:
      'Mining Services & Infrastructure Development | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description:
      'Explore open-cast mining services, infrastructure development, civil construction, haul road formation, precision earthwork and excavation, and bulk material handling capabilities.',
    keywords: `${CORE_KEYWORDS}, Open-cast Mining Contractor, Haul Road Construction, Bulk Earthmoving`,
    path: '/services',
  },
  '/projects': {
    title:
      'Mining & Infrastructure Projects | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description:
      'Explore surface mining overburden removal, precision site grading, pit haulage logistics, and heavy access road construction work by TRIMURTI MINING AND INFRASTRUCTURE.',
    keywords: `${CORE_KEYWORDS}, Overburden Removal Projects, Industrial Site Grading, Quarry Logistics`,
    path: '/projects',
  },
  '/gallery': {
    title:
      'Field Gallery & Site Media | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description:
      'Field photographs and site videos of hydraulic excavators, haul tippers, mining strata benches, mass earthmoving, and road compaction by TRIMURTI MINING AND INFRASTRUCTURE.',
    keywords: `${CORE_KEYWORDS}, Mining Machinery Gallery, Heavy Earthmoving Equipment Photos`,
    path: '/gallery',
  },
  '/news': {
    title:
      'News & Operational Updates | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description:
      'Operational announcements, machinery fleet updates, and zero-harm safety standards from TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.',
    keywords: `${CORE_KEYWORDS}, Fleet Expansion, Mining Safety Standards`,
    path: '/news',
  },
  '/contact': {
    title:
      'Contact TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED | Project Inquiries',
    description:
      'Contact TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED (+91 70285 32906) for mining services, bulk excavation tenders, machinery deployment, and infrastructure quotes.',
    keywords: `${CORE_KEYWORDS}, Request Mining Quote, Mining Contractor Contact`,
    path: '/contact',
  },
  '/admin': {
    title: 'Admin Dashboard | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description: 'Protected administration portal.',
    keywords: 'Trimurti Administration',
    path: '/admin',
    noIndex: true,
  },
  '/admin/login': {
    title: 'Admin Login | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
    description: 'Protected administrator authentication portal.',
    keywords: 'Trimurti Administration Login',
    path: '/admin/login',
    noIndex: true,
  },
};

export function buildCanonicalUrl(path: string): string {
  if (!path || path === '/') {
    return `${SITE_URL}/`;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, '')}`;
}
