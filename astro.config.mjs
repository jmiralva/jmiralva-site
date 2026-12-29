// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://jmiralva.me',
  integrations: [sitemap()],
  // Keeps the spaces between inline elements. Astro 7's default ('jsx') removes them,
  // which can run words together
  compressHTML: true,
});
