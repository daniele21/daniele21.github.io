// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { remarkInsightsMedia } from './scripts/remark-insights-media.mjs';

const base = process.env.ASTRO_BASE || '/';
const basePrefix = (process.env.ASTRO_BASE || '').replace(/\/$/, '');

// https://astro.build/config
export default defineConfig({
  site: 'https://daniele21.github.io',
  base,
  markdown: {remarkPlugins: [[remarkInsightsMedia,{base:basePrefix}]]},
  integrations: [sitemap({ filter: (page) => !new URL(page).pathname.includes('/insights-preview') })],
  redirects: {
    '/android-local-llm-harness': `${basePrefix}/harnex`,
    '/local-llm-server': `${basePrefix}/korgis`,
  },
  build: {
    assets: 'assets',
  },
});
