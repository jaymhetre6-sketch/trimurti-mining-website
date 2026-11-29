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
  'Trimurti Mining and Infrastructure, Mining Company in Maharashtra, Mining Services, Infrastructure Development, Mining Contractor';

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoMetadata> = {
  '/': {
    title:
      'Trimurti Mining and Infrastructure Pvt. Ltd. | Mining Company in Maharashtra & Infrastructure Development',
    description:
      'Trimurti Mining and Infrastructure Private Limited is a trusted mining contractor delivering surface mining services, bulk earthwork, excavation, road construction, civil works, and material handling in Maharashtra and beyond.',
    keywords: `${CORE_KEYWORDS}, Civil Construction, Earthwork and Excavation, Road Construction, Material Handling`,
    path: '/',
  },
  '/about': {
    title:
      'About Us | Trimurti Mining and Infrastructure Private Limited — Leadership & Corporate Profile',
    description:
      'Learn about Trimurti Mining and Infrastructure Private Limited, our vision, mission, commitment to zero-harm safety, board leadership, and infrastructure development operations.',
    keywords: `${CORE_KEYWORDS}, About Trimurti Mining, Gaurav Aabaso Darekar, Ayush Ravindra Shinde`,
    path: '/about',
  },
  '/services': {
    title:
      'Mining Services & Infrastructure Development | Trimurti Mining and Infrastructure',
    description:
      'Explore comprehensive mining services, infrastructure development, civil construction, road construction, bulk earthwork and excavation, and material handling capabilities.',
    keywords: `${CORE_KEYWORDS}, Open-cast Mining Contractor, Haul Road Construction, Bulk Earthmoving`,
    path: '/services',
  },
  '/projects': {
    title:
      'Mining & Infrastructure Projects | Trimurti Mining and Infrastructure',
    description:
      'Browse mining operations, overburden removal, site grading, pit haulage logistics, and heavy access road construction assignments executed by Trimurti Mining and Infrastructure.',
    keywords: `${CORE_KEYWORDS}, Overburden Removal Projects, Industrial Site Grading, Quarry Logistics`,
    path: '/projects',
  },
  '/gallery': {
    title:
      'Field Gallery & Site Operations | Trimurti Mining and Infrastructure',
    description:
      'View field photography and site videos showcasing heavy hydraulic excavators, tippers, mining benches, earthmoving, and road compaction operations.',
    keywords: `${CORE_KEYWORDS}, Mining Machinery Gallery, Heavy Earthmoving Equipment Photos`,
    path: '/gallery',
  },
  '/news': {
    title:
      'News & Operational Updates | Trimurti Mining and Infrastructure Private Limited',
    description:
      'Read operational updates, fleet expansion milestones, and zero-harm safety protocols from Trimurti Mining and Infrastructure Private Limited.',
    keywords: `${CORE_KEYWORDS}, Fleet Expansion, Mining Safety Standards`,
    path: '/news',
  },
  '/contact': {
    title:
      'Contact & Project Inquiries | Trimurti Mining and Infrastructure — Mining Contractor',
    description:
      'Contact Trimurti Mining and Infrastructure Private Limited for mining services, earthwork tenders, heavy equipment mobilization, and infrastructure development quotations.',
    keywords: `${CORE_KEYWORDS}, Request Mining Quote, Mining Contractor Contact`,
    path: '/contact',
  },
  '/admin': {
    title: 'Admin Dashboard | Trimurti Mining and Infrastructure',
    description: 'Protected administration portal.',
    keywords: 'Trimurti Administration',
    path: '/admin',
    noIndex: true,
  },
  '/admin/login': {
    title: 'Admin Login | Trimurti Mining and Infrastructure',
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
