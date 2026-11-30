// Injects the server-rendered Quick View into dist/quick/index.html so crawlers and no-JS
// visitors get the full content, then removes the temporary SSR bundle.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const target = resolve(root, 'dist/quick/index.html');
const { render } = await import(pathToFileURL(resolve(root, '.ssr/server.js')).href);
const html = readFileSync(target, 'utf8');
if (!html.includes('<!--app-->')) throw new Error('Placeholder <!--app--> not found in dist/quick/index.html');
writeFileSync(target, html.replace('<!--app-->', render()));
rmSync(resolve(root, '.ssr'), { recursive: true, force: true });
console.log('✓ Prerendered Quick View into dist/quick/index.html');
