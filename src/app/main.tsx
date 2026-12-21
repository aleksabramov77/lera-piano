import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PianoPage } from '@/pages/piano';
import './styles/global.css';
import { watchScreenTier } from './screen-tier';
import { watchTheme } from './theme';

watchTheme();
watchScreenTier();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PianoPage />
    </StrictMode>,
  );
}

// Работа без интернета: service worker кладёт приложение, звуки и MIDI в кэш.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
