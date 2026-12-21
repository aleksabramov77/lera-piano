import { usePcKeys } from '@/entities/pc-keys';
import { pxPerMm, useSettings } from '@/entities/settings';
import { currentKeyboard, patchLayout, useWorkspace } from '@/entities/workspace';
import { clamp } from '@/shared/lib';
import { spanInWhiteKeys, WHITE_COUNT, whiteIndex } from '@/shared/lib/music';
import { showToast } from '@/shared/ui';

/** Размер и положение клавиатуры меняются только со снятым замком. */
function unlockedOrToast(): boolean {
  if (!useWorkspace.getState().locked) return true;
  showToast('Клавиатура зафиксирована 🔒 — снимите замок в меню «Клавиатура», чтобы менять размер');
  return false;
}

const shownFor = (frameFrac: number, kz: number) => clamp(Math.floor(frameFrac / kz), 1, WHITE_COUNT);

/** Клавиши крупнее (+1) или мельче (−1). Клавиша в центре остаётся в центре. */
export function zoomKeys(direction: 1 | -1): void {
  if (!unlockedOrToast()) return;
  const { layout, view } = currentKeyboard();
  const min = layout.kb.w / WHITE_COUNT;
  const max = Math.max(0.01, layout.kb.w);
  const kz = clamp(Math.max(layout.kz, min) * (direction > 0 ? 1.12 : 1 / 1.12), min, max);
  const center = view.scroll + view.shown / 2;
  const shown = shownFor(layout.kb.w, kz);
  patchLayout({ kz, kscroll: clamp(Math.round(center - shown / 2), 0, WHITE_COUNT - shown) });
}

/** Клавиатура выше (+1) или ниже (−1). */
export function changeKeyboardHeight(direction: 1 | -1): void {
  if (!unlockedOrToast()) return;
  const { layout, view, area } = currentKeyboard();
  if (!area.h) return;
  const h = clamp(view.frameH / area.h + direction * 0.07, 0.12, 0.95);
  patchLayout({ kb: { ...layout.kb, h, y: Math.min(layout.kb.y, 1 - h) } });
}

/** «Вписать»: все 88 клавиш на всю ширину экрана. */
export function fitAllKeys(): void {
  if (!unlockedOrToast()) return;
  const { layout } = currentKeyboard();
  patchLayout({ kz: 0.99 / WHITE_COUNT, kscroll: 0, kb: { ...layout.kb, x: 0.005, w: 0.99 } });
}

function scrollToShow(midis: readonly number[], kz: number): number | undefined {
  if (!midis.length) return undefined;
  const { layout } = currentKeyboard();
  const whites = midis.map(whiteIndex);
  const shown = shownFor(layout.kb.w, kz);
  return clamp(Math.round((Math.min(...whites) + Math.max(...whites)) / 2 - shown / 2 + 0.5), 0, WHITE_COUNT - shown);
}

/**
 * «В одну руку»: размер клавиш подбирается так, чтобы ноты брались одной ладонью
 * (по диагонали экрана и охвату ладони из настроек). С замком размер не меняется — только показываются нужные клавиши.
 */
export function fitToHand(midis: readonly number[], announce = true): void {
  const { layout, area } = currentKeyboard();
  if (!midis.length || area.w === 0) return;
  const { locked } = useWorkspace.getState();
  const settings = useSettings.getState();
  const span = Math.max(3, spanInWhiteKeys(midis));
  let kz = layout.kz;
  if (locked) {
    if (announce) showToast('Клавиатура зафиксирована 🔒: размер не менялся, показал нужные клавиши. Снимите замок для подгонки.');
  } else {
    const handPx = settings.handCm * 10 * 0.9 * pxPerMm(settings.screenDiag);
    kz = clamp(handPx / span / area.w, 0.006, Math.max(0.01, layout.kb.w / (span + 2)));
  }
  patchLayout({ kz, kscroll: scrollToShow(midis, kz) ?? layout.kscroll });
}

/** Показать на экране зону мелодии клавиатуры компьютера. */
export function scrollToPcZone(): void {
  const { base, transpose } = usePcKeys.getState();
  patchLayout({ kscroll: whiteIndex(base + transpose) });
}

/** «Как ноутбук»: клавиши ≈ 19 мм, как на клавиатуре ноутбука, и буквы на клавишах. */
export function toggleLaptopMode(): void {
  const pc = usePcKeys.getState();
  const show = !pc.show;
  pc.set({ show });
  if (!show) {
    showToast('Буквы на клавишах скрыты');
    return;
  }
  const { area } = currentKeyboard();
  const { screenDiag } = useSettings.getState();
  // Диагональ не указана, а экран небольшой — скорее всего это ноутбук 14″.
  const guessLaptop = screenDiag === 65 && window.screen.width < 1700;
  const scale = guessLaptop ? Math.hypot(window.screen.width, window.screen.height) / (14 * 25.4) : pxPerMm(screenDiag);
  patchLayout({ kz: clamp((19 * scale) / Math.max(1, area.w), 0.006, 1), kscroll: whiteIndex(pc.base + pc.transpose) });
  showToast(
    `Клавиши ≈ 19 мм, как на ноутбуке${guessLaptop ? ' (считаю экран 14″; другой — укажите в настройках)' : ` (экран ${screenDiag}″ из настроек)`}. Играйте буквами, ← → — октава ниже/выше`,
  );
}
