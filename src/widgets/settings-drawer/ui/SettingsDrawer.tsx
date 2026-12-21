import { History, Maximize, Minus, Moon, Plus, RotateCcw, Sun, TriangleAlert } from 'lucide-react';
import { useMidiLibrary } from '@/entities/lesson';
import { usePcKeys } from '@/entities/pc-keys';
import { type HallSize, type Theme, useSettings } from '@/entities/settings';
import { orientationOf, useWorkspace } from '@/entities/workspace';
import { KeyboardHelp } from '@/features/keyboard-controls';
import { clearAppStorage } from '@/shared/lib';
import { ConfirmButton, Dialog, Segmented, type SegmentedOption, Switch, showToast } from '@/shared/ui';

interface Props {
  open: boolean;
  onClose: () => void;
  onFullscreen: () => void;
}

const THEMES: SegmentedOption<Theme>[] = [
  { value: 'light', label: 'Светлая', icon: <Sun /> },
  { value: 'dark', label: 'Тёмная', icon: <Moon /> },
];

const HALLS: SegmentedOption<HallSize>[] = [
  { value: 'off', label: 'Выкл', title: 'Без эха' },
  { value: 'small', label: 'Малый', title: 'Небольшой зал: лёгкое эхо' },
  { value: 'large', label: 'Большой', title: 'Концертный зал: долгое эхо' },
];

/** Настройки: всё редкое и сложное собрано здесь, по разделам. */
export function SettingsDrawer({ open, onClose, onFullscreen }: Props) {
  const s = useSettings();
  const transpose = usePcKeys((p) => p.transpose);
  const setPc = usePcKeys((p) => p.set);
  const orientation = useWorkspace((w) => orientationOf(w.area));
  const resetLayout = useWorkspace((w) => w.resetLayout);
  const pieces = useMidiLibrary((l) => l.pieces);
  const setTranspose = (value: number) => setPc({ transpose: Math.max(-6, Math.min(6, value)) });

  return (
    <Dialog open={open} onClose={onClose} title="Настройки" variant="drawer" testId="settings">
      <details open>
        <summary>Звук</summary>
        <label className="field">
          <span>
            Громкость нажатия: <b>{Math.round(s.velocity * 100)}%</b>
          </span>
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.05}
            value={s.velocity}
            data-testid="velocity"
            onChange={(e) => s.setSettings({ velocity: Number(e.target.value) })}
          />
        </label>
        <Switch checked={s.pressureAuto} onChange={(v) => s.setSettings({ pressureAuto: v })} hint="Если экран передаёт силу нажатия">
          Сила нажатия по касанию
        </Switch>
        <Switch checked={s.midi} onChange={(v) => s.setSettings({ midi: v })} hint="Настоящая клавиатура через USB">
          Подключать MIDI-клавиатуру
        </Switch>
        <div className="menu-row">
          <span className="menu-label">Зал</span>
          <Segmented label="Зал" className="hall-seg" options={HALLS} value={s.hall} onChange={(hall) => s.setSettings({ hall })} />
        </div>
        <p className="hint">Зал добавляет к роялю эхо, как в концертном зале. «Выкл» — сухой звук, как раньше.</p>
      </details>

      <details open>
        <summary>Оформление</summary>
        <div className="menu-row">
          <span className="menu-label">Тема</span>
          <Segmented label="Тема" className="theme-seg" options={THEMES} value={s.theme} onChange={(theme) => s.setSettings({ theme })} />
        </div>
        <p className="hint">Тёмная — как студийный пульт, меньше слепит в затемнённом классе. Светлая — прежний вид.</p>
      </details>

      <details open>
        <summary>Транспонирование</summary>
        <div className="menu-row">
          <span className="menu-label">Сдвиг, полутоны</span>
          <div className="stepper">
            <button type="button" aria-label="Транспонировать ниже" onClick={() => setTranspose(transpose - 1)} disabled={transpose <= -6}>
              <Minus />
            </button>
            <span className="stepper-value" data-testid="transpose">
              {transpose > 0 ? `+${transpose}` : transpose}
            </span>
            <button type="button" aria-label="Транспонировать выше" onClick={() => setTranspose(transpose + 1)} disabled={transpose >= 6}>
              <Plus />
            </button>
          </div>
        </div>
        <p className="hint">
          Сдвигает клавиатуру компьютера и MIDI-клавиатуру на несколько полутонов, чтобы любую песню можно было сыграть на белых клавишах.
          На экране загораются те клавиши, которые на самом деле звучат.
        </p>
      </details>

      <details>
        <summary>Размер для руки</summary>
        <p className="hint">Чтобы аккорд брался одной рукой, приложению нужно знать настоящий размер экрана.</p>
        <label className="field">
          <span>Диагональ экрана, дюймы</span>
          <input
            className="txt"
            type="number"
            min={7}
            max={150}
            value={s.screenDiag}
            data-testid="screen-diag"
            onChange={(e) => s.setSettings({ screenDiag: Math.max(7, Number(e.target.value) || 65) })}
          />
        </label>
        <label className="field">
          <span>Комфортный охват ладони, см</span>
          <input
            className="txt"
            type="number"
            min={8}
            max={30}
            value={s.handCm}
            onChange={(e) => s.setSettings({ handCm: Math.max(8, Number(e.target.value) || 18) })}
          />
        </label>
      </details>

      <details>
        <summary>Как играть с клавиатуры</summary>
        <KeyboardHelp />
      </details>

      <details>
        <summary>Экран и сброс</summary>
        <button type="button" className="wide" onClick={onFullscreen}>
          <Maximize /> Полный экран
        </button>
        <button
          type="button"
          className="wide"
          onClick={() => {
            resetLayout(orientation);
            showToast('Положение и размеры сброшены');
          }}
        >
          <RotateCcw /> Вернуть расположение ({orientation === 'landscape' ? 'горизонтальный экран' : 'вертикальный экран'})
        </button>
        <ConfirmButton
          className="wide"
          ask="Удалить всё? Нажмите ещё раз"
          onConfirm={() => {
            clearAppStorage();
            location.reload();
          }}
        >
          <TriangleAlert /> Сбросить все настройки и рисунки
        </ConfirmButton>
      </details>

      <details data-testid="about">
        <summary>О программе</summary>
        <button type="button" className="wide" onClick={() => document.querySelector<HTMLButtonElement>('.app-version')?.click()}>
          <History /> Что нового в этой версии
        </button>
        <p>
          Звук — записи рояля Yamaha C5 из{' '}
          <a href="https://archive.org/details/SalamanderGrandPianoV3" target="_blank" rel="noopener noreferrer">
            Salamander Grand Piano
          </a>{' '}
          (Alexander Holm, CC BY 3.0). Приложение работает без интернета.
        </p>
        <p>
          Пьесы раздела «Классика целиком» — MIDI-файлы{' '}
          <a href="https://www.mutopiaproject.org/" target="_blank" rel="noopener noreferrer">
            проекта Mutopia
          </a>
          . Музыка в общественном достоянии; наборщики нот и лицензии:
        </p>
        <ul className="credits">
          {pieces.map((p) => (
            <li key={p.id}>
              <a href={p.source} target="_blank" rel="noopener noreferrer">
                {p.title}
              </a>{' '}
              — {p.composer}
              {p.opus ? `, ${p.opus}` : ''}. Набор нот: {p.typesetter}. Лицензия:{' '}
              {p.licenceUrl ? (
                <a href={p.licenceUrl} target="_blank" rel="noopener noreferrer">
                  {p.licence}
                </a>
              ) : (
                p.licence
              )}
              .
            </li>
          ))}
        </ul>
      </details>
    </Dialog>
  );
}
