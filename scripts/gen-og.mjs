// Generates public/og-image.jpg (the scene at dusk, 1200×630) and PNG favicons, using Playwright.
// Usage: start the dev server (npm run dev), then: npm run gen:og  [-- http://localhost:5173]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const url = process.argv[2] ?? 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });

// Favicons from the SVG
const svg = readFileSync(resolve(root, 'public/favicon.svg'), 'utf8');
for (const size of [32, 180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg', `<svg width="${size}" height="${size}"`)}</body></html>`);
  const name = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}.png`;
  await page.screenshot({ path: resolve(root, 'public', name), omitBackground: true });
  await page.close();
  console.log(`✓ ${name}`);
}

// Open Graph image: the lake at dusk, without the HUD
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => localStorage.setItem('gf.onboarded', '1'));
await page.goto(`${url}/?tod=dusk`);
await page.getByRole('progressbar').waitFor({ state: 'hidden', timeout: 240_000 });
await page.waitForTimeout(4000);
await page.addStyleTag({ content: 'body > #root > div:not(main), [role=region], nav { display: none !important; }' });
await page.waitForTimeout(500);
await page.screenshot({ path: resolve(root, 'public/og-image.jpg'), type: 'jpeg', quality: 85 });
console.log('✓ og-image.jpg');
await browser.close();
