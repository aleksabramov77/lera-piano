#!/usr/bin/env bash
# Выкладывает папку site/ на GitHub Pages: ветка gh-pages, без GitHub Actions.
# Запуск из корня репозитория: scripts/deploy-pages.sh
set -euo pipefail
root=$(git rev-parse --show-toplevel)
remote=$(git -C "$root" remote get-url origin)
version="$(date -u +%Y%m%d-%H%M%S)-$(git -C "$root" rev-parse --short HEAD)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

cp -R "$root/site/." "$tmp/"
# Новая версия кэша → service worker заберёт обновление при следующем открытии с интернетом.
sed -i.bak "s/__VERSION__/$version/" "$tmp/sw.js" && rm "$tmp/sw.js.bak"

git -C "$tmp" init -q -b gh-pages
git -C "$tmp" add -A
git -C "$tmp" -c user.name="$(git -C "$root" config user.name)" -c user.email="$(git -C "$root" config user.email)" \
  commit -qm "Выкладка $version"
git -C "$tmp" push -q --force "$remote" gh-pages:gh-pages
echo "Выложено: версия $version"
