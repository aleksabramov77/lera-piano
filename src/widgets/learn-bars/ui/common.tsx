import { Ellipsis, Hand } from 'lucide-react';
import { useLearning } from '@/entities/lesson';
import { useWorkspace } from '@/entities/workspace';
import { fitToHand } from '@/features/keyboard-controls';
import { MenuButton, Switch } from '@/shared/ui';

export const FINGER_LEGEND = 'L — левая, R — правая рука · 1 большой · 2 указательный · 3 средний · 4 безымянный · 5 мизинец';

/** Кнопка «Пальцы»: показывать, каким пальцем нажимать. */
export function FingersToggle() {
  const fingers = useLearning((s) => s.fingers);
  const set = useLearning((s) => s.set);
  return (
    <button
      type="button"
      className={`toggle ${fingers ? 'sel' : ''}`}
      aria-pressed={fingers}
      data-testid="fingers-toggle"
      title={`Показывать, каким пальцем нажимать. ${FINGER_LEGEND}`}
      onClick={() => set({ fingers: !fingers })}
    >
      <Hand />
      <span className="lbl">Пальцы</span>
    </button>
  );
}

/** Меню «Ещё»: подгонка размера клавиш под руку. */
export function MoreMenu({ notes }: { notes: () => number[] }) {
  const autoFit = useLearning((s) => s.autoFit);
  const set = useLearning((s) => s.set);
  const locked = useWorkspace((s) => s.locked);
  return (
    <MenuButton icon={<Ellipsis />} title="Ещё" testId="learn-more">
      <div className="menu">
        <button type="button" className="wide" data-testid="fit-hand" onClick={() => fitToHand(notes())}>
          <Hand /> В одну руку{locked ? ' 🔒' : ''}
        </button>
        <p className="hint">
          Подбирает размер клавиш так, чтобы ноты брались одной ладонью (диагональ экрана и охват ладони — в настройках). С замком размер не
          меняется.
        </p>
        <Switch
          checked={autoFit}
          onChange={(v) => set({ autoFit: v })}
          testId="autofit"
          hint="Клавиатура сама меняет размер при смене аккорда или мелодии"
        >
          Подгонять размер
        </Switch>
        <p className="hint">Пальцы: {FINGER_LEGEND}.</p>
      </div>
    </MenuButton>
  );
}
