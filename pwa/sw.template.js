// Работа без интернета: при открытии кладём файлы приложения в кэш.
// Страница берётся из сети, если она доступна (чтобы приходили обновления), иначе из кэша.
// Этот файл собирается командой `pnpm build` из pwa/sw.template.js — правьте шаблон, а не site/sw.js.
const VERSION = '__VERSION__';
const CACHE = `piano-${VERSION}`;
const FILES = /*__FILES__*/[];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // Файлы кладём по одному: если один не скачался, остальные всё равно попадут в кэш.
      .then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('piano-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
