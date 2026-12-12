import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Public origin, used for absolute URLs in link previews (prerendered pages have no live request origin).
  site: 'https://go-course-from-scratch.vercel.app',
  output: 'server',
  adapter: vercel({ isr: false, maxDuration: 30 }),
  security: {
    allowedDomains: [
      { hostname: '**.vercel.app', protocol: 'https' },
      { hostname: 'localhost' },
      { hostname: '127.0.0.1' },
    ],
  },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
