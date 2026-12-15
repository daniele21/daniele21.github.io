// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { insightsMedia } from './scripts/satteri-insights-media.mjs';

const base = process.env.ASTRO_BASE || '/';
const basePrefix = (process.env.ASTRO_BASE || '').replace(/\/$/, '');

// https://astro.build/config
export default defineConfig({
  site: 'https://daniele21.github.io',
  base,
  markdown: {processor:satteri({mdastPlugins:[insightsMedia(basePrefix)]})},
  integrations: [sitemap({ filter: (page) => !new URL(page).pathname.includes('/insights-preview') })],
  redirects: {
    '/android-local-llm-harness': `${basePrefix}/harnex`,
    '/local-llm-server': `${basePrefix}/korgis`,
  },
  build: {
    assets: 'assets',
  },
});
