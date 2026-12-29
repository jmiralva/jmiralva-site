// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // The footer uses the main site's icon file. Without this, reading it also loads the main
  // site's tsconfig, which needs packages Netlify doesn't install for this site
  vite: {
    tsconfig: './tsconfig.json',
    // Writes the phone layout's rules so iPhones older than iOS 16.4 understand them too
    build: { cssTarget: 'safari14' },
  },
  site: 'https://shows.jmiralva.me',
  trailingSlash: 'always',
  integrations: [sitemap()],
  // Keeps the spaces between inline elements. Astro 7's default ('jsx') removes them,
  // which can run words together
  compressHTML: true,
});
