import fs from 'node:fs';
import path from 'node:path';
import {
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  injectSeoIntoHtml,
  SITE_NAME,
  SITE_URL,
} from '../scripts/seoHtmlBuilder.mjs';

function readJsonSafe(filePath, fallback = []) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch {}
  return fallback;
}

async function loadHtmlTemplate(req) {
  const candidates = [
    path.join(process.cwd(), 'api', '_template.html'),
    path.join(process.cwd(), 'dist', 'index.html'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf-8');
    }
  }

  // Defensive fallback: fetch deployed static index.html over HTTPS
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'trimurtimininginfrastructure.in';
  const res = await fetch(`${proto}://${host}/index.html`);
  return await res.text();
}

async function fetchProjectFromSupabase(slug) {
  const supabaseUrl = (process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !supabaseAnonKey || !supabaseUrl.startsWith('https://')) {
    return null;
  }

  try {
    const endpoint =
      `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/projects` +
      `?slug=eq.${encodeURIComponent(slug)}&status=eq.published` +
      `&select=id,title,slug,category,location,summary,description,cover_url,updated_at&limit=1`;

    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0];
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  try {
    const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug || '';
    const slug = String(rawSlug).replace(/^\/+|\/+$/g, '').trim();

    const baseHtml = await loadHtmlTemplate(req);
    const gscToken = process.env.VITE_GOOGLE_SITE_VERIFICATION || '';

    let project = slug ? await fetchProjectFromSupabase(slug) : null;
    if (!project && slug) {
      const seedProjects = readJsonSafe(path.join(process.cwd(), 'api', '_seed-projects.json'), []);
      project = seedProjects.find((p) => p.slug === slug) || null;
    }

    if (!project) {
      const notFoundHtml = injectSeoIntoHtml(
        baseHtml,
        {
          title: 'Project Profile | TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
          description:
            'Explore surface mining, heavy earthwork, civil construction, and road engineering projects by TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.',
          keywords: 'TRIMURTI MINING AND INFRASTRUCTURE, Mining Projects',
          path: slug ? `/projects/${slug}` : '/projects',
          noIndex: Boolean(slug),
        },
        { gscToken }
      );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
      return res.status(200).send(notFoundHtml);
    }

    const description =
      project.summary ||
      project.description ||
      `${project.title} — ${project.category || 'Mining & Infrastructure'} execution by ${SITE_NAME}.`;

    const ogImage =
      project.cover_url && !String(project.cover_url).startsWith('data:')
        ? project.cover_url
        : DEFAULT_OG_IMAGE;

    const projectHtml = injectSeoIntoHtml(
      baseHtml,
      {
        title: `${project.title} | Trimurti Mining and Infrastructure`,
        description,
        keywords: `${project.title}, ${project.category || 'Mining Services'}, ${SITE_NAME}`,
        path: `/projects/${project.slug}`,
        ogType: 'article',
        image: ogImage,
        imageAlt: `${project.title} — ${SITE_NAME}`,
        ssrHeading: `${project.title} | ${SITE_NAME}`,
        ssrSummary: description,
      },
      {
        gscToken,
        jsonLdExtra: {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: project.title,
          description,
          url: buildCanonicalUrl(`/projects/${project.slug}`),
          image: ogImage,
          ...(project.location
            ? { contentLocation: { '@type': 'Place', name: project.location } }
            : {}),
          creator: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_URL,
          },
        },
      }
    );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).send(projectHtml);
  } catch (err) {
    console.error('[api/project-meta] Error:', err);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res
      .status(500)
      .send('<!doctype html><html><body><p>Temporary error loading project page.</p></body></html>');
  }
}
