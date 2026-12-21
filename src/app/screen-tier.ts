/**
 * Ступени ширины экрана для стилей. Ширина меряется в rem: на большой доске 1rem крупнее,
 * поэтому обычные @media в пикселях не подходят. На <html> ставятся классы narrow-1 … narrow-5
 * (чем уже экран, тем больше классов), по ним global.css прячет подписи и перестраивает панели.
 * Класс topbar-rows ставится, когда плитки верхней панели не помещаются в одну строку.
 */
const TIERS = [109, 100, 86, 56, 45];
const TOPBAR_ROWS = 76;

function apply(): void {
  const html = document.documentElement;
  const rem = parseFloat(getComputedStyle(html).fontSize) || 16;
  const width = window.innerWidth / rem;
  TIERS.forEach((limit, index) => {
    html.classList.toggle(`narrow-${index + 1}`, width <= limit);
  });
  html.classList.toggle('topbar-rows', width <= TOPBAR_ROWS);
}

export function watchScreenTier(): void {
  apply();
  window.addEventListener('resize', apply);
}
