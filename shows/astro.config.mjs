// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // The footer uses the main site's icon file. Without this, reading it also loads the main
  // site's tsconfig, which needs packages Netlify doesn't install for this site
  vite: { esbuild: { tsconfigRaw: '{}' } },
  site: 'https://shows.jmiralva.me',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
