/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

// BASE_PATH lets the GitHub Pages workflow serve the site from /<repo>/.
const base = process.env.BASE_PATH ?? '/';

/** Absolute canonical / Open Graph URLs, only when VITE_SITE_URL is configured. */
function seoUrls(siteUrl: string): Plugin {
  return {
    name: 'seo-urls',
    transformIndexHtml(html, ctx) {
      if (!siteUrl) return html.replace('<!--seo:urls-->', '');
      const page = ctx.path.includes('quick') ? '/quick/' : '/';
      const url = `${siteUrl}${page}`;
      const img = `${siteUrl}/og-image.jpg`;
      const tags = [
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:image" content="${img}" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta name="twitter:image" content="${img}" />`,
      ].join('\n    ');
      return html.replace('<!--seo:urls-->', tags);
    },
  };
}

export default defineConfig(({ mode }) => ({
  base,
  plugins: [react(), tailwindcss(), seoUrls((loadEnv(mode, process.cwd(), '').VITE_SITE_URL ?? '').replace(/\/$/, ''))],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        quick: resolve(import.meta.dirname, 'quick/index.html'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
}));
