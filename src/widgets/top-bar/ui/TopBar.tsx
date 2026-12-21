import {
  Footprints,
  GraduationCap,
  Keyboard as KeyboardIcon,
  Lightbulb,
  Lock,
  LockOpen,
  Maximize,
  Music,
  PenLine,
  Piano,
  Settings as SettingsIcon,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { effectivePedal, holdPedal, usePedal } from '@/entities/pedal';
import { type HallSize, useSettings } from '@/entities/settings';
import { type Mode, orientationOf, patchLayout, useWorkspace } from '@/entities/workspace';
import { KeyboardMenu } from '@/features/keyboard-controls';
import type { PedalLevel } from '@/shared/audio';
import { MenuButton, Segmented, type SegmentedOption } from '@/shared/ui';
import { Display } from './Display';

const MODES: SegmentedOption<Mode>[] = [
  { value: 'play', label: 'Играть', icon: <Piano />, title: 'Просто играть на пианино' },
  { value: 'hints', label: 'Подсказки', icon: <Lightbulb />, title: 'Подсветить клавиши и поставить наклейки' },
  { value: 'chords', label: 'Аккорды', icon: <GraduationCap />, title: 'Показать аккорд на клавишах' },
  { value: 'songs', label: 'Мелодии', icon: <Music />, title: 'Разучивать мелодию по падающим нотам' },
];

const PEDAL: SegmentedOption<PedalLevel>[] = [
  { value: 'off', label: 'Выкл', title: 'Педаль отпущена' },
  { value: 'half', label: 'Полу', title: 'Полупедаль: ноты затихают медленнее' },
  { value: 'full', label: 'Макс', title: 'Педаль нажата: ноты звучат долго' },
];

const HALLS: SegmentedOption<HallSize>[] = [
  { value: 'off', label: 'Выкл', title: 'Без эха' },
  { value: 'small', label: 'Малый', title: 'Небольшой зал: лёгкое эхо' },
  { value: 'large', label: 'Большой', title: 'Концертный зал: долгое эхо' },
];

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => undefined);
}

/** Верхняя панель: кнопки-плитки режимов, экранчик с громкостью, главное для игры, редкое — в меню. */
export function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const mode = useWorkspace((s) => s.mode);
  const setMode = useWorkspace((s) => s.setMode);
  const locked = useWorkspace((s) => s.locked);
  const boardOpen = useWorkspace((s) => s.layouts[orientationOf(s.area)].boardOpen);
  const pedal = usePedal(effectivePedal);
  const setPedal = usePedal((s) => s.setPedal);
  const volume = useSettings((s) => s.volume);
  const hall = useSettings((s) => s.hall);
  const setSettings = useSettings((s) => s.setSettings);
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const boardAvailable = mode === 'play' || mode === 'hints';

  return (
    <header className="topbar" data-mode={mode}>
      <Segmented className="mode-switch" label="Режим" options={MODES} value={mode} onChange={setMode} />

      <Display />

      <div className="topbar-tools">
        <div className="pedal">
          <button
            type="button"
            className={`tile hold ${pedal === 'off' ? '' : 'sel'}`}
            title="Педаль: ноты звучат дольше. Держите кнопку нажатой (то же — пробел) или выберите рядом «Полу» / «Макс»"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              holdPedal('button', true);
            }}
            onPointerUp={() => holdPedal('button', false)}
            onPointerCancel={() => holdPedal('button', false)}
            onLostPointerCapture={() => holdPedal('button', false)}
          >
            <Footprints />
            <span className="lbl">Педаль</span>
          </button>
          <Segmented className="pedal-seg" label="Педаль" options={PEDAL} value={pedal} onChange={setPedal} />
        </div>

        <MenuButton
          icon={<VolumeIcon />}
          label={
            <>
              Звук <b>{Math.round(volume * 100)}%</b>
            </>
          }
          title="Звук"
          className="tile"
          testId="volume"
        >
          <div className="menu">
            <div className="menu-title">Громкость</div>
            <label className="slider-row">
              <VolumeX />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={volume}
                aria-label="Громкость"
                onChange={(e) => setSettings({ volume: Number(e.target.value) })}
              />
              <Volume2 />
            </label>
            <div className="menu-row">
              <span className="menu-label">Зал</span>
              <Segmented label="Зал" className="hall-seg" options={HALLS} value={hall} onChange={(value) => setSettings({ hall: value })} />
            </div>
            <p className="hint">Зал добавляет к роялю эхо, как в концертном зале.</p>
          </div>
        </MenuButton>

        <MenuButton
          icon={<KeyboardIcon />}
          label={<>Клавиатура {locked ? <Lock className="badge-icon" /> : <LockOpen className="badge-icon" />}</>}
          title="Клавиатура"
          className={`tile ${locked ? '' : 'attention'}`}
          popoverClassName="popover-wide"
          testId="kb-menu"
        >
          <KeyboardMenu />
        </MenuButton>

        <button
          type="button"
          className={`tile toggle ${boardOpen && boardAvailable ? 'sel' : ''}`}
          aria-pressed={boardOpen && boardAvailable}
          disabled={!boardAvailable}
          data-testid="board-toggle"
          title={boardAvailable ? 'Доска для рисования' : 'Доска есть в режимах «Играть» и «Подсказки»'}
          onClick={() => patchLayout({ boardOpen: !boardOpen })}
        >
          <PenLine />
          <span className="lbl">Доска</span>
        </button>
      </div>

      <div className="topbar-end">
        <button type="button" className="icon-btn fullscreen-btn" onClick={toggleFullscreen} aria-label="Полный экран" title="Полный экран">
          <Maximize />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="Настройки"
          title="Настройки"
          data-testid="settings-open"
        >
          <SettingsIcon />
        </button>
      </div>
    </header>
  );
}
