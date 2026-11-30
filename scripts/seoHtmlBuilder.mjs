import fs from 'node:fs';
import path from 'node:path';

export const SITE_URL = 'https://trimurtimininginfrastructure.in';
export const SITE_NAME = 'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED';
export const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1200&q=80';

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildCanonicalUrl(routePath = '/') {
  if (!routePath || routePath === '/') return `${SITE_URL}/`;
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_URL}${normalized.replace(/\/+$/, '')}`;
}

function replaceOrInsertTag(html, regex, newTag) {
  if (regex.test(html)) {
    return html.replace(regex, newTag);
  }
  return html.replace('</head>', `    ${newTag}\n  </head>`);
}

/**
 * Rewrites HTML <head> SEO, Canonical, Open Graph, Twitter tags, optional extra JSON-LD,
 * and injects a screen-reader-only SSR summary inside <div id="root"> so bots/crawlers
 * without JS receive complete page metadata and semantic headings in initial HTML.
 */
export function injectSeoIntoHtml(baseHtml, meta, options = {}) {
  const canonicalUrl = buildCanonicalUrl(meta.path || '/');
  const title = escapeHtml(meta.title || SITE_NAME);
  const description = escapeHtml(meta.description || '');
  const keywords = escapeHtml(meta.keywords || '');
  const ogType = escapeHtml(meta.ogType || 'website');
  const ogImage = escapeHtml(meta.image || DEFAULT_OG_IMAGE);
  const ogImageAlt = escapeHtml(
    meta.imageAlt || `${SITE_NAME} — Mining and Infrastructure Operations`
  );
  const robots = meta.noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  let out = baseHtml;

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']description["'][^>]*>/i,
    `<meta name="description" content="${description}" />`
  );
  if (keywords) {
    out = replaceOrInsertTag(
      out,
      /<meta\b[^>]*\bname=["']keywords["'][^>]*>/i,
      `<meta name="keywords" content="${keywords}" />`
    );
  }
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']robots["'][^>]*>/i,
    `<meta name="robots" content="${robots}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<link\b[^>]*\brel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );

  // Open Graph tags (WhatsApp, Facebook, LinkedIn)
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:type["'][^>]*>/i,
    `<meta property="og:type" content="${ogType}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:site_name["'][^>]*>/i,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${title}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${description}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:image["'][^>]*>/i,
    `<meta property="og:image" content="${ogImage}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:image:alt["'][^>]*>/i,
    `<meta property="og:image:alt" content="${ogImageAlt}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:image:width["'][^>]*>/i,
    `<meta property="og:image:width" content="1200" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bproperty=["']og:image:height["'][^>]*>/i,
    `<meta property="og:image:height" content="800" />`
  );

  // Twitter Card tags
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']twitter:card["'][^>]*>/i,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${title}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${description}" />`
  );
  out = replaceOrInsertTag(
    out,
    /<meta\b[^>]*\bname=["']twitter:image["'][^>]*>/i,
    `<meta name="twitter:image" content="${ogImage}" />`
  );

  if (options.gscToken && options.gscToken.trim()) {
    out = replaceOrInsertTag(
      out,
      /<meta\b[^>]*\bname=["']google-site-verification["'][^>]*>/i,
      `<meta name="google-site-verification" content="${escapeHtml(options.gscToken.trim())}" />`
    );
  }

  if (options.jsonLdExtra) {
    const ldScript = `<script type="application/ld+json">${JSON.stringify(options.jsonLdExtra)}</script>`;
    out = out.replace('</head>', `    ${ldScript}\n  </head>`);
  }

  if (meta.ssrHeading || meta.ssrSummary) {
    const heading = escapeHtml(meta.ssrHeading || meta.title || SITE_NAME);
    const summary = escapeHtml(meta.ssrSummary || meta.description || '');
    const ssrFallback =
      `<div id="root"><main class="sr-only" data-ssr-seo="true" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;">` +
      `<h1>${heading}</h1><p>${summary}</p>` +
      `<nav aria-label="Primary">` +
      `<a href="/">Home</a> <a href="/about">About</a> <a href="/services">Services</a> ` +
      `<a href="/projects">Projects</a> <a href="/gallery">Gallery</a> ` +
      `<a href="/news">News</a> <a href="/contact">Contact</a>` +
      `</nav></main></div>`;

    out = out.replace(/<div id="root">[\s\S]*?<\/div>/i, ssrFallback);
  }

  return out;
}

/**
 * Extracts published projects from src/lib/seedData.ts safely via regex fallback
 * in case Supabase env vars are not supplied at build time.
 */
export function extractSeedProjectsFromSource(rootDir) {
  const fallback = [
    {
      slug: 'mining-operations-strata-bench-development',
      title: 'Mining Operations & Strata Bench Development',
      category: 'Mining Services',
      location: 'Central Mining Belt',
      summary: 'Large-scale open-cast overburden removal and highwall bench stabilization.',
      cover_url:
        'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85',
    },
    {
      slug: 'precision-earthwork-site-grading',
      title: 'Precision Earthwork & Site Grading',
      category: 'Earthwork & Excavation',
      location: 'Western Industrial Corridor',
      summary:
        'Mass terrain excavation, subgrade leveling, and soil compaction for complex industrial layouts.',
      cover_url:
        'https://images.unsplash.com/photo-1719411606465-5143b163b608?auto=format&fit=crop&w=1400&q=85',
    },
    {
      slug: 'material-movement-pit-logistics-hub',
      title: 'Material Movement & Pit Logistics Hub',
      category: 'Material Handling',
      location: 'Regional Quarry Complex',
      summary: 'Round-the-clock aggregate haulage and synchronized primary crusher feeding.',
      cover_url:
        'https://images.unsplash.com/photo-1517089152318-42ec560349c0?auto=format&fit=crop&w=1400&q=85',
    },
    {
      slug: 'industrial-access-corridor-road-formation',
      title: 'Industrial Access Corridor & Heavy Haul Road Formation',
      category: 'Road Construction',
      location: 'Industrial Gateway Zone',
      summary:
        'Engineered high-tonnage multi-lane access road designed for continuous heavy vehicle traffic.',
      cover_url:
        'https://images.unsplash.com/photo-1637669886956-bf0e1cc4f0d3?auto=format&fit=crop&w=1400&q=85',
    },
  ];

  try {
    const seedPath = path.join(rootDir, 'src', 'lib', 'seedData.ts');
    const source = fs.readFileSync(seedPath, 'utf-8');
    const matchBlock = source.match(/export const INITIAL_PROJECTS:\s*Project\[\]\s*=\s*(\[[\s\S]*?\n\]);/);
    if (!matchBlock) return fallback;

    const projectChunks = matchBlock[1].split(/\n  \{\n    id: '/).slice(1);
    const parsed = projectChunks
      .map((chunk) => {
        const title = chunk.match(/title:\s*'([^']+)'/)?.[1] || '';
        const slug = chunk.match(/slug:\s*'([^']+)'/)?.[1] || '';
        const category = chunk.match(/category:\s*'([^']+)'/)?.[1] || 'Mining Services';
        const location = chunk.match(/location:\s*'([^']+)'/)?.[1] || '';
        const summary = chunk.match(/summary:\s*'([^']+)'/)?.[1] || '';
        const description = chunk.match(/description:\s*'([^']+)'/)?.[1] || '';
        const cover_url = chunk.match(/cover_url:\s*'([^']+)'/)?.[1] || DEFAULT_OG_IMAGE;
        const status = chunk.match(/status:\s*'([^']+)'/)?.[1] || 'published';
        const updated_at =
          chunk.match(/created_at:\s*'([^']+)'/)?.[1] || new Date().toISOString().slice(0, 10);
        if (!slug || !title || status !== 'published') return null;
        return { slug, title, category, location, summary, description, cover_url, updated_at };
      })
      .filter(Boolean);

    return parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function fetchLivePublishedProjectsFromSupabase(supabaseUrl, supabaseAnonKey) {
  if (!supabaseUrl || !supabaseAnonKey || !supabaseUrl.startsWith('https://')) {
    return [];
  }
  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/projects?status=eq.published&select=slug,title,category,location,summary,description,cover_url,updated_at&order=order_num.asc`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.filter((p) => p && p.slug && p.title) : [];
  } catch {
    return [];
  }
}

export function buildSitemapXml(projects = []) {
  const staticEntries = [
    { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/services`, changefreq: 'monthly', priority: '0.9' },
    { loc: `${SITE_URL}/projects`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/gallery`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/news`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.8' },
  ];

  const seen = new Set(staticEntries.map((e) => e.loc));
  const projectEntries = [];

  for (const p of projects) {
    if (!p?.slug) continue;
    const loc = `${SITE_URL}/projects/${encodeURIComponent(p.slug).replace(/%2F/g, '/')}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const lastmod = p.updated_at ? String(p.updated_at).slice(0, 10) : '';
    projectEntries.push({ loc, changefreq: 'monthly', priority: '0.8', lastmod });
  }

  const urlsXml = [...staticEntries, ...projectEntries]
    .map(
      (entry) =>
        `  <url>\n` +
        `    <loc>${escapeHtml(entry.loc)}</loc>\n` +
        (entry.lastmod ? `    <lastmod>${escapeHtml(entry.lastmod)}</lastmod>\n` : '') +
        `    <changefreq>${entry.changefreq}</changefreq>\n` +
        `    <priority>${entry.priority}</priority>\n` +
        `  </url>`
    )
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${urlsXml}\n` +
    `</urlset>\n`
  );
}

/**
 * Pre-renders per-route static HTML pages into dist/ and syncs api/_template.html,
 * api/_seed-projects.json, and sitemap.xml.
 */
export async function prerenderSeoOutputs({ rootDir, distDir }) {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error(`Missing build entry HTML at ${indexHtmlPath}`);
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
  const seoRoutesPath = path.join(rootDir, 'src', 'lib', 'seoRoutes.json');
  const seoRoutesJson = JSON.parse(fs.readFileSync(seoRoutesPath, 'utf-8'));

  const gscToken = process.env.VITE_GOOGLE_SITE_VERIFICATION || '';
  const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || '';

  // Write template copy cleanly for Vercel dynamic /projects/:slug serverless function
  const apiDir = path.join(rootDir, 'api');
  fs.mkdirSync(apiDir, { recursive: true });
  fs.writeFileSync(path.join(apiDir, '_template.html'), baseHtml, 'utf-8');

  // Render static public pages AND noindex admin entry HTMLs so cleanUrls serves HTTP 200 everywhere
  const staticRoutesToPrerender = [
    '/',
    '/about',
    '/services',
    '/projects',
    '/gallery',
    '/news',
    '/contact',
    '/admin',
    '/admin/login',
  ];
  let renderedCount = 0;

  for (const routePath of staticRoutesToPrerender) {
    const routeMeta = seoRoutesJson.routes[routePath];
    if (!routeMeta) continue;
    const html = injectSeoIntoHtml(baseHtml, routeMeta, { gscToken });

    if (routePath === '/') {
      fs.writeFileSync(indexHtmlPath, html, 'utf-8');
    } else {
      const cleanName = routePath.replace(/^\/+/, '');
      const outPath = path.join(distDir, `${cleanName}.html`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf-8');
    }
    renderedCount++;
  }

  // Merge live published projects from Supabase (when env vars configured) with seed fallback
  const seedProjects = extractSeedProjectsFromSource(rootDir);
  const liveProjects = await fetchLivePublishedProjectsFromSupabase(supabaseUrl, supabaseAnonKey);
  const projectMap = new Map();
  for (const p of seedProjects) projectMap.set(p.slug, p);
  for (const p of liveProjects) projectMap.set(p.slug, p);
  const allProjects = Array.from(projectMap.values());

  fs.writeFileSync(
    path.join(apiDir, '_seed-projects.json'),
    JSON.stringify(allProjects, null, 2),
    'utf-8'
  );

  // Pre-render each project detail page to dist/projects/<slug>.html cleanly too
  const projectsDistDir = path.join(distDir, 'projects');
  fs.mkdirSync(projectsDistDir, { recursive: true });

  for (const project of allProjects) {
    const projectDesc =
      project.summary ||
      project.description ||
      `${project.title} — ${project.category || 'Mining & Infrastructure'} by ${SITE_NAME}.`;
    const projectHtml = injectSeoIntoHtml(
      baseHtml,
      {
        title: `${project.title} | Trimurti Mining and Infrastructure`,
        description: projectDesc,
        keywords: `${project.title}, ${project.category || 'Mining Services'}, ${SITE_NAME}`,
        path: `/projects/${project.slug}`,
        ogType: 'article',
        image: project.cover_url || DEFAULT_OG_IMAGE,
        imageAlt: `${project.title} — ${SITE_NAME}`,
        ssrHeading: `${project.title} | ${SITE_NAME}`,
        ssrSummary: projectDesc,
      },
      {
        gscToken,
        jsonLdExtra: {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: project.title,
          description: projectDesc,
          url: buildCanonicalUrl(`/projects/${project.slug}`),
          image: project.cover_url || DEFAULT_OG_IMAGE,
          creator: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_URL,
          },
        },
      }
    );
    fs.writeFileSync(path.join(projectsDistDir, `${project.slug}.html`), projectHtml, 'utf-8');
    renderedCount++;
  }

  // Keep public/sitemap.xml synchronized cleanly, and remove static dist/sitemap.xml so
  // Vercel routes /sitemap.xml through /api/sitemap dynamically for live Supabase projects.
  const sitemapXml = buildSitemapXml(allProjects);
  fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), sitemapXml, 'utf-8');
  const distSitemapPath = path.join(distDir, 'sitemap.xml');
  if (fs.existsSync(distSitemapPath)) {
    fs.unlinkSync(distSitemapPath);
  }

  console.log(
    `[seo-prerender] Generated ${renderedCount} static HTML pages (${allProjects.length} project pages) & updated public/sitemap.xml`
  );
}
