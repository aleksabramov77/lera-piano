import {
  ArrowDownToLine,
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
import { useSettings } from '@/entities/settings';
import { type Mode, orientationOf, patchLayout, useWorkspace } from '@/entities/workspace';
import { KeyboardMenu } from '@/features/keyboard-controls';
import type { PedalLevel } from '@/shared/audio';
import { MenuButton, Segmented, type SegmentedOption } from '@/shared/ui';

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

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => undefined);
}

/** Верхняя панель: режимы слева, главное для игры посередине, редкое — в меню. */
export function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const mode = useWorkspace((s) => s.mode);
  const setMode = useWorkspace((s) => s.setMode);
  const locked = useWorkspace((s) => s.locked);
  const boardOpen = useWorkspace((s) => s.layouts[orientationOf(s.area)].boardOpen);
  const pedal = usePedal(effectivePedal);
  const setPedal = usePedal((s) => s.setPedal);
  const volume = useSettings((s) => s.volume);
  const setSettings = useSettings((s) => s.setSettings);
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const boardAvailable = mode === 'play' || mode === 'hints';

  return (
    <header className="topbar" data-mode={mode}>
      <Segmented className="mode-switch" label="Режим" options={MODES} value={mode} onChange={setMode} />

      <div className="topbar-tools">
        <div className="pedal" title="Педаль: ноты звучат дольше. Пробел — держать педаль, пока зажат">
          <span className="pedal-label">
            <Footprints />
            <span className="lbl">Педаль</span>
          </span>
          <Segmented className="pedal-seg" label="Педаль" options={PEDAL} value={pedal} onChange={setPedal} />
          <button
            type="button"
            className="hold"
            title="Держать педаль, пока нажата кнопка (то же — пробел)"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              holdPedal('button', true);
            }}
            onPointerUp={() => holdPedal('button', false)}
            onPointerCancel={() => holdPedal('button', false)}
            onLostPointerCapture={() => holdPedal('button', false)}
          >
            <ArrowDownToLine />
            <span className="lbl">Держать</span>
          </button>
        </div>

        <MenuButton icon={<VolumeIcon />} label={`${Math.round(volume * 100)}%`} title="Громкость" testId="volume" collapseLabel>
          <div className="menu">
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
          </div>
        </MenuButton>

        <MenuButton
          icon={<KeyboardIcon />}
          label={<>Клавиатура {locked ? <Lock className="badge-icon" /> : <LockOpen className="badge-icon" />}</>}
          title="Клавиатура"
          className={locked ? '' : 'attention'}
          popoverClassName="popover-wide"
          testId="kb-menu"
          collapseLabel
        >
          <KeyboardMenu />
        </MenuButton>

        {boardAvailable && (
          <button
            type="button"
            className={`toggle ${boardOpen ? 'sel' : ''}`}
            aria-pressed={boardOpen}
            data-testid="board-toggle"
            title="Доска для рисования"
            onClick={() => patchLayout({ boardOpen: !boardOpen })}
          >
            <PenLine />
            <span className="lbl">Доска</span>
          </button>
        )}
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
