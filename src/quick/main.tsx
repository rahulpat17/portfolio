import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '../styles/index.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { QuickView } from '../ui/QuickView';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <QuickView />
  </StrictMode>
);
// The production build prerenders Quick View to static HTML; hydrate it when present.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
