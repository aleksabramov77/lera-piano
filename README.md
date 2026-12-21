# Пианино для доски

Экранное пианино для интерактивной доски (PWA).

## Где открыть
https://aleksabramov77.github.io/lera-piano/ — открывается в Edge или Chrome. Чтобы поставить как приложение, нажмите в адресной строке значок «Установить». После первого открытия пианино работает и без интернета.

## Как выложить новую версию
`scripts/deploy-pages.sh` копирует папку `site/` в ветку `gh-pages`. GitHub Actions не нужны.
Проверка перед выкладкой: `node scripts/check-site.cjs <адрес>` и `node scripts/check-features.cjs <адрес>`, `node scripts/check-fill.cjs <адрес>`, `node scripts/check-scroll.cjs <адрес>` (полоса октав и ◀ ▶; клавиши без пустых полос; режим «как ноутбук», режимы падающих нот, открытие MIDI, история версий). Скрипт открывает страницу в headless Chromium (горизонтальный и вертикальный экран, телефон) и проверяет, что она открывается без сети. Нужен `playwright-core`: путь задаётся в `PW_CORE`, браузер — в `PW_EXEC`.

`site/index.html` пока собран из артефакта «Пианино для доски»: исходники на React будут добавлены отдельно.

История изменений — `site/changelog.js`: новую версию добавляйте в начало списка, номер версии в углу экрана берётся оттуда.

Звук — записи рояля Yamaha C5 из [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) (Alexander Holm, CC-BY 3.0), в `site/samples/`.
