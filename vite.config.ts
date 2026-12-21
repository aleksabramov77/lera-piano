import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;
const site = resolve(root, 'site');

/**
 * Сборка кладётся прямо в site/ (её и выкладывает scripts/deploy-pages.sh).
 * Статические файлы (samples/, midi/, иконки, manifest, changelog.js) лежат в site/ постоянно,
 * поэтому перед сборкой удаляется только site/assets, а после сборки из pwa/sw.template.js
 * собирается site/sw.js со списком всех файлов для работы без интернета.
 */
function siteOutput(): Plugin {
  return {
    name: 'lera-piano:site-output',
    apply: 'build',
    buildStart() {
      rmSync(resolve(site, 'assets'), { recursive: true, force: true });
    },
    closeBundle() {
      const list = (dir: string, filter: (name: string) => boolean) => {
        try {
          return readdirSync(resolve(site, dir))
            .filter(filter)
            .sort()
            .map((name) => `./${dir}/${name}`);
        } catch {
          return [];
        }
      };
      const files = [
        './',
        './index.html',
        './manifest.webmanifest',
        './icon.svg',
        './icon-192.png',
        './icon-512.png',
        './changelog.js',
        ...list('assets', () => true),
        ...list('midi', (n) => /\.(mid|json)$/.test(n)),
        ...list('samples', (n) => n.endsWith('.mp3')),
      ];
      const template = readFileSync(resolve(root, 'pwa/sw.template.js'), 'utf8');
      writeFileSync(resolve(site, 'sw.js'), template.replace('/*__FILES__*/[]', JSON.stringify(files, null, 2)));
    },
  };
}

export default defineConfig(({ command }) => ({
  base: './',
  // В разработке samples/, midi/ и changelog.js отдаются прямо из site/.
  publicDir: command === 'serve' ? 'site' : false,
  plugins: [react(), siteOutput()],
  resolve: { alias: { '@': resolve(root, 'src') } },
  build: { outDir: 'site', emptyOutDir: false, assetsDir: 'assets', target: 'es2022', chunkSizeWarningLimit: 800 },
  server: { open: false, host: '127.0.0.1' },
  preview: { open: false, host: '127.0.0.1' },
}));
