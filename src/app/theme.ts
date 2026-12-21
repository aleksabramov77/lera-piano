import { type Theme, useSettings } from '@/entities/settings';

/** Цвет полоски браузера под каждую тему. */
const BROWSER_COLOR: Record<Theme, string> = { dark: '#14171c', light: '#2563eb' };

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLOR[theme]);
}

/** Ставит тему на <html data-theme> до первой отрисовки и следит за переключателем в настройках. */
export function watchTheme(): void {
  apply(useSettings.getState().theme);
  useSettings.subscribe((state, previous) => {
    if (state.theme !== previous.theme) apply(state.theme);
  });
}
