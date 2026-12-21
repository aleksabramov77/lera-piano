# Пианино для доски

Экранное пианино для интерактивной доски (PWA).

## Где открыть
https://aleksabramov77.github.io/lera-piano/ — открывается в Edge или Chrome. Чтобы поставить как приложение, нажмите в адресной строке значок «Установить». После первого открытия пианино работает и без интернета.

## Исходники
Приложение — Vite + React 19 + TypeScript (strict), состояние — zustand с сохранением в localStorage, значки — lucide-react.
Код лежит в `src/` по слоям Feature-Sliced Design: `app` → `pages` → `widgets` → `features` → `entities` → `shared`
(слой импортирует только нижние слои, слайсы одного слоя друг друга не импортируют, наружу — через `index.ts`).

- `pnpm install` — поставить зависимости.
- `pnpm dev` — сервер разработки на первом свободном порту от 5000 (браузер сам не открывается; адрес — в выводе).
- `pnpm build` — проверка типов и сборка в `site/`: `index.html`, `assets/` и `sw.js` (собирается из `pwa/sw.template.js`
  со списком всех файлов, чтобы приложение работало без интернета). Остальное в `site/` — постоянные файлы:
  `samples/` (звук рояля), `midi/` (встроенная библиотека), иконки, `manifest.webmanifest`, `changelog.js`.
- `pnpm lint` — Biome.

Собранный `site/` хранится в репозитории: именно его выкладывает скрипт ниже. После правки исходников выполните `pnpm build`.

## Как выложить новую версию
`scripts/deploy-pages.sh` копирует папку `site/` в ветку `gh-pages`. GitHub Actions не нужны.

Проверка перед выкладкой — `pnpm check`: раздаёт `site/` локально и запускает в headless Chromium (без окон)
`scripts/check-site.cjs` (горизонтальный и вертикальный экран, телефон, работа без сети), `check-features.cjs`
(режим «как ноутбук», пробел-педаль, аккомпанемент, транспонирование, падающие ноты, открытие MIDI, библиотека MIDI,
история версий), `check-fill.cjs` (клавиши без пустых полос), `check-scroll.cjs` (полоса октав и ◀ ▶),
`check-persist.cjs` (настройки переживают перезагрузку). Любой скрипт можно запустить отдельно: `node scripts/check-site.cjs <адрес>`.
Нужен `playwright-core`: путь задаётся в `PW_CORE`, браузер — в `PW_EXEC`, папка для скриншотов — в `SHOTS`.

История изменений — `site/changelog.js`: новую версию добавляйте в начало списка, номер версии в углу экрана берётся оттуда.

Звук — записи рояля Yamaha C5 из [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) (Alexander Holm, CC-BY 3.0), в `site/samples/`.

Встроенные пьесы «Классика целиком» — MIDI-файлы [Mutopia Project](https://www.mutopiaproject.org/) (Public Domain и CC BY-SA),
в `site/midi/`; список, наборщики нот и лицензии — в `site/midi/CREDITS.md` и в приложении («Настройки → О программе»).
Современные песни, защищённые авторским правом, в библиотеку не добавляются.
