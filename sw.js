// Работа без интернета: при открытии кладём файлы приложения в кэш.
// Страница берётся из сети, если она доступна (чтобы приходили обновления), иначе из кэша.
// Этот файл собирается командой `pnpm build` из pwa/sw.template.js — правьте шаблон, а не site/sw.js.
const VERSION = '20261221-202747-2de086a';
const CACHE = `piano-${VERSION}`;
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./changelog.js",
  "./assets/index-CDO9HXsO.css",
  "./assets/index-McWiMxuY.js",
  "./midi/bach-prelude-c-major-bwv-846.mid",
  "./midi/beethoven-fur-elise.mid",
  "./midi/beethoven-moonlight-sonata-1.mid",
  "./midi/chopin-nocturne-op-9-no-2.mid",
  "./midi/debussy-clair-de-lune.mid",
  "./midi/grieg-hall-of-the-mountain-king.mid",
  "./midi/index.json",
  "./midi/joplin-the-entertainer.mid",
  "./midi/mozart-rondo-alla-turca.mid",
  "./midi/satie-gnossienne-1.mid",
  "./midi/satie-gymnopedie-1.mid",
  "./midi/schumann-traumerei.mid",
  "./midi/tchaikovsky-march-of-the-wooden-soldiers.mid",
  "./samples/A0.mp3",
  "./samples/A1.mp3",
  "./samples/A2.mp3",
  "./samples/A3.mp3",
  "./samples/A4.mp3",
  "./samples/A5.mp3",
  "./samples/A6.mp3",
  "./samples/A7.mp3",
  "./samples/C1.mp3",
  "./samples/C2.mp3",
  "./samples/C3.mp3",
  "./samples/C4.mp3",
  "./samples/C5.mp3",
  "./samples/C6.mp3",
  "./samples/C7.mp3",
  "./samples/C8.mp3",
  "./samples/Ds1.mp3",
  "./samples/Ds2.mp3",
  "./samples/Ds3.mp3",
  "./samples/Ds4.mp3",
  "./samples/Ds5.mp3",
  "./samples/Ds6.mp3",
  "./samples/Ds7.mp3",
  "./samples/Fs1.mp3",
  "./samples/Fs2.mp3",
  "./samples/Fs3.mp3",
  "./samples/Fs4.mp3",
  "./samples/Fs5.mp3",
  "./samples/Fs6.mp3",
  "./samples/Fs7.mp3"
];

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
