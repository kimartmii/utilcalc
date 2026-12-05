import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// После покупки домена .ru поменяй site на свой реальный домен (например https://autoutil2027.ru)
export default defineConfig({
  site: 'https://utilcalc.ru',
  trailingSlash: 'always',
  compressHTML: true,
  integrations: [
    sitemap({
      changefreq: 'daily',
      priority: 0.7,
      lastmod: new Date(),
    }),
  ],
});
