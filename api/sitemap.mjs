import fs from 'node:fs';
import path from 'node:path';
import {
  buildSitemapXml,
  extractSeedProjectsFromSource,
  fetchLivePublishedProjectsFromSupabase,
} from '../scripts/seoHtmlBuilder.mjs';

export default async function handler(_req, res) {
  try {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();

    let seedProjects = [];
    const seedJsonPath = path.join(process.cwd(), 'api', '_seed-projects.json');
    if (fs.existsSync(seedJsonPath)) {
      seedProjects = JSON.parse(fs.readFileSync(seedJsonPath, 'utf-8'));
    } else {
      seedProjects = extractSeedProjectsFromSource(process.cwd());
    }

    const liveProjects = await fetchLivePublishedProjectsFromSupabase(supabaseUrl, supabaseAnonKey);
    const mergedMap = new Map();
    for (const p of seedProjects) mergedMap.set(p.slug, p);
    for (const p of liveProjects) mergedMap.set(p.slug, p);

    const xml = buildSitemapXml(Array.from(mergedMap.values()));

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('[api/sitemap] Error:', err);
    const fallbackXml = buildSitemapXml([]);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(fallbackXml);
  }
}
