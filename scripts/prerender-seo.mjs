import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prerenderSeoOutputs } from './seoHtmlBuilder.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

prerenderSeoOutputs({ rootDir, distDir }).catch((err) => {
  console.error('[seo-prerender] Failed:', err);
  process.exit(1);
});
