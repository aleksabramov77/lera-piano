import { CircleHelp, Guitar, Laptop, Lock, LockOpen, Minus, MoveHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { usePcKeys } from '@/entities/pc-keys';
import { pxPerMm, useSettings } from '@/entities/settings';
import { computeKeyboardView, orientationOf, useWorkspace } from '@/entities/workspace';
import { Dialog, Segmented, Switch } from '@/shared/ui';
import { changeKeyboardHeight, fitAllKeys, scrollToPcZone, toggleLaptopMode, zoomKeys } from '../model/actions';
import { KeyboardHelp } from './KeyboardHelp';

/** Содержимое меню «Клавиатура»: замок, размер, подписи, клавиатура компьютера. */
export function KeyboardMenu() {
  const locked = useWorkspace((s) => s.locked);
  const setLocked = useWorkspace((s) => s.setLocked);
  const area = useWorkspace((s) => s.area);
  const rem = useWorkspace((s) => s.rem);
  const layout = useWorkspace((s) => s.layouts[orientationOf(s.area)]);
  const names = useSettings((s) => s.names);
  const showOctave = useSettings((s) => s.showOctave);
  const screenDiag = useSettings((s) => s.screenDiag);
  const setSettings = useSettings((s) => s.setSettings);
  const pc = usePcKeys();
  const [help, setHelp] = useState(false);

  const keyMm = area.w ? computeKeyboardView(layout, area, rem).keyW / pxPerMm(screenDiag) : null;

  return (
    <div className="menu">
      <button
        type="button"
        className={`lock ${locked ? '' : 'open'}`}
        onClick={() => setLocked(!locked)}
        title="Замок: пока клавиатура зафиксирована, её нельзя случайно сдвинуть или изменить"
      >
        {locked ? <Lock /> : <LockOpen />}
        <span>
          <b>{locked ? 'Зафиксирована' : 'Настройка'}</b>
          <small>{locked ? 'Нажмите, чтобы двигать и менять размер' : 'Тяните за ручку и уголок. Нажмите, чтобы зафиксировать'}</small>
        </span>
      </button>

      <div className={`menu-group ${locked ? 'dim' : ''}`}>
        <div className="menu-row">
          <span className="menu-label">Размер клавиш</span>
          <div className="stepper">
            <button type="button" aria-label="Клавиши меньше" onClick={() => zoomKeys(-1)}>
              <Minus />
            </button>
            <span className="stepper-value">{keyMm ? `${Math.round(keyMm)} мм` : '—'}</span>
            <button type="button" aria-label="Клавиши больше" onClick={() => zoomKeys(1)}>
              <Plus />
            </button>
          </div>
        </div>
        <div className="menu-row">
          <span className="menu-label">Высота</span>
          <div className="stepper">
            <button type="button" aria-label="Клавиатура ниже" onClick={() => changeKeyboardHeight(-1)}>
              <Minus />
            </button>
            <span className="stepper-value">↕</span>
            <button type="button" aria-label="Клавиатура выше" onClick={() => changeKeyboardHeight(1)}>
              <Plus />
            </button>
          </div>
        </div>
        <button type="button" className="wide" data-testid="fit-all" onClick={fitAllKeys}>
          <MoveHorizontal /> Вписать все 88 клавиш
        </button>
      </div>

      <div className="menu-group">
        <div className="menu-row">
          <span className="menu-label">Подписи нот</span>
          <Segmented
            label="Подписи нот"
            value={names}
            onChange={(value) => setSettings({ names: value })}
            options={[
              { value: 'ru', label: 'До Ре Ми' },
              { value: 'en', label: 'C D E' },
              { value: 'off', label: 'Нет' },
            ]}
          />
        </div>
        <Switch checked={showOctave} onChange={(v) => setSettings({ showOctave: v })}>
          Номер октавы
        </Switch>
      </div>

      <div className="menu-group">
        <div className="menu-title">Клавиатура компьютера</div>
        <Switch checked={pc.show} onChange={toggleLaptopMode} testId="laptop-toggle" hint="Клавиши ≈ 19 мм и буквы на клавишах">
          <Laptop /> Как ноутбук
        </Switch>
        <Switch
          checked={pc.accomp}
          onChange={(accomp) => {
            pc.set({ accomp });
            if (accomp) scrollToPcZone();
          }}
          testId="accomp-toggle"
          hint="Нижний ряд Z X C V B N M играет аккорды одной клавишей"
        >
          <Guitar /> Аккомпанемент
        </Switch>
        <div className="menu-row">
          <span className="menu-label">Буквы</span>
          <Segmented
            label="Буквы на клавишах"
            value={pc.labels}
            onChange={(labels) => pc.set({ labels })}
            options={[
              { value: 'latin', label: 'Q W E' },
              { value: 'cyr', label: 'Й Ц У' },
            ]}
          />
        </div>
        <button type="button" className="wide" data-testid="kbd-help-open" onClick={() => setHelp(true)}>
          <CircleHelp /> Как играть с клавиатуры
        </button>
      </div>

      <Dialog open={help} onClose={() => setHelp(false)} title="Как играть с клавиатуры" className="dialog-help">
        <KeyboardHelp />
      </Dialog>
    </div>
  );
}
