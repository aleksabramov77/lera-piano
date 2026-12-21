import { GripVertical } from 'lucide-react';
import { memo, type PointerEvent as ReactPointerEvent, useRef } from 'react';
import { labelForOffset, melodyZone, usePcKeys } from '@/entities/pc-keys';
import { useSettings } from '@/entities/settings';
import type { KeyboardView } from '@/entities/workspace';
import { pressKey, releaseKey, usePressedKeys } from '@/shared/audio';
import { clamp } from '@/shared/lib';
import { KEY_BY_MIDI, KEYS, keyAtPoint, type NoteNameStyle, noteName, octaveOf, WHITE_COUNT, WHITE_KEYS } from '@/shared/lib/music';

/** Чем отмечена клавиша: цвет, обводка, наклейка. */
export interface KeyMark {
  fill?: string;
  ring?: boolean;
  label?: string;
}

interface Props {
  view: KeyboardView;
  marks: Record<number, KeyMark>;
  locked: boolean;
  front: boolean;
  onScroll: (scroll: number) => void;
  onKeyTap: (midi: number) => void;
  onMoveStart: (event: ReactPointerEvent<HTMLElement>) => void;
  onResizeStart: (event: ReactPointerEvent<HTMLElement>) => void;
  onFront: () => void;
}

/** Клавиатура пианино: рамка, полоса октав и 88 клавиш. Мультитач и глиссандо. */
export function Keyboard({ view, marks, locked, front, onScroll, onKeyTap, onMoveStart, onResizeStart, onFront }: Props) {
  const names = useSettings((s) => s.names);
  const showOctave = useSettings((s) => s.showOctave);
  const pressed = usePressedKeys((s) => s.pressed);
  const pc = usePcKeys();
  const pointers = useRef(new Map<number, number>());
  const { keyW, scroll } = view;

  const keyUnder = (event: ReactPointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return keyAtPoint((event.clientX - rect.left) / keyW + scroll, (event.clientY - rect.top) / rect.height);
  };
  const velocityOf = (event: ReactPointerEvent<HTMLElement>) => {
    const s = useSettings.getState();
    return s.pressureAuto && event.pointerType !== 'mouse' && event.pressure > 0 && event.pressure !== 0.5
      ? clamp(0.25 + event.pressure * 0.75, 0.2, 1)
      : s.velocity;
  };
  const start = (event: ReactPointerEvent<HTMLElement>, midi: number) => {
    pointers.current.set(event.pointerId, midi);
    pressKey(midi, velocityOf(event));
    onKeyTap(midi);
  };
  const stop = (pointerId: number) => {
    const midi = pointers.current.get(pointerId);
    if (midi === undefined) return;
    pointers.current.delete(pointerId);
    releaseKey(midi);
  };

  const shownNames: NoteNameStyle = names !== 'off' && keyW >= 20 ? names : 'off';
  const zone = pc.show ? melodyZone(pc.base, pc.transpose) : null;
  const zoneFrom = zone ? KEY_BY_MIDI.get(zone.from) : undefined;
  const zoneTo = zone ? KEY_BY_MIDI.get(zone.to) : undefined;

  return (
    <div
      className={`kb-frame ${locked ? '' : 'unlocked'}`}
      style={{ left: view.frameX, top: view.frameY, width: view.frameW, height: view.frameH, zIndex: front ? 30 : 20 }}
      onPointerDown={onFront}
    >
      <div className="kb-strip" style={{ height: view.stripH }}>
        {!locked && (
          <div className="kb-handle" onPointerDown={onMoveStart} title="Перетащить клавиатуру">
            <GripVertical />
          </div>
        )}
        <button
          type="button"
          className="nav"
          onClick={() => onScroll(clamp(scroll - 1, 0, view.maxScroll))}
          aria-label="Клавиша левее"
          disabled={view.maxScroll === 0}
        >
          ◀
        </button>
        <Minimap view={view} onScroll={onScroll} zone={zoneFrom && zoneTo ? [zoneFrom.x, zoneTo.x + zoneTo.w] : null} />
        <button
          type="button"
          className="nav"
          onClick={() => onScroll(clamp(scroll + 1, 0, view.maxScroll))}
          aria-label="Клавиша правее"
          disabled={view.maxScroll === 0}
        >
          ▶
        </button>
      </div>
      <div
        className="kb-keys"
        style={{ left: view.vpLeft, top: view.stripH, width: view.vpW, height: view.keysH }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const midi = keyUnder(e);
          if (midi !== null) start(e, midi);
        }}
        onPointerMove={(e) => {
          const current = pointers.current.get(e.pointerId);
          if (current === undefined) return;
          const midi = keyUnder(e);
          if (midi !== null && midi !== current) {
            stop(e.pointerId);
            start(e, midi);
          }
        }}
        onPointerUp={(e) => stop(e.pointerId)}
        onPointerCancel={(e) => stop(e.pointerId)}
        onLostPointerCapture={(e) => stop(e.pointerId)}
      >
        <div className="kb-inner" style={{ transform: `translateX(${-scroll * keyW}px)` }}>
          {KEYS.map((key) => (
            <Key
              key={key.midi}
              midi={key.midi}
              keyW={keyW}
              on={pressed.has(key.midi)}
              mark={marks[key.midi]}
              names={shownNames}
              octave={showOctave}
              pcLabel={pc.show ? labelForOffset(key.midi - pc.base - pc.transpose, pc.labels) : undefined}
            />
          ))}
          {zoneFrom && zoneTo && (
            <div className="pc-zone" style={{ left: zoneFrom.x * keyW, width: (zoneTo.x + zoneTo.w - zoneFrom.x) * keyW }}>
              <span>клавиатура компьютера · ← → октава</span>
            </div>
          )}
        </div>
      </div>
      {!locked && <div className="grip" onPointerDown={onResizeStart} title="Изменить размер" />}
    </div>
  );
}

interface KeyProps {
  midi: number;
  keyW: number;
  on: boolean;
  mark: KeyMark | undefined;
  names: NoteNameStyle;
  octave: boolean;
  pcLabel: string | undefined;
}

const Key = memo(function Key({ midi, keyW, on, mark, names, octave, pcLabel }: KeyProps) {
  const key = KEY_BY_MIDI.get(midi);
  if (!key) return null;
  const style: Record<string, string | number> = { left: key.x * keyW, width: key.w * keyW };
  if (mark?.fill) style['--mark'] = mark.fill;
  const stickerSize = Math.min(keyW * (key.black ? 0.52 : 0.78), 90) * (pcLabel ? 0.6 : 1);
  const nameSize = Math.max(9, keyW * 0.27);
  return (
    <div
      className={`key ${key.black ? 'black' : 'white'} ${on ? 'on' : ''} ${mark?.fill ? 'marked' : ''} ${mark?.ring ? 'ring' : ''}`}
      data-midi={midi}
      style={style}
    >
      {pcLabel && (
        <span className="pckey" style={{ fontSize: Math.max(10, keyW * (key.black ? 0.34 : 0.3)) }}>
          {pcLabel}
        </span>
      )}
      {mark?.label && (
        <span
          className="sticker"
          style={{ width: stickerSize, height: stickerSize, fontSize: stickerSize * (mark.label.length > 1 ? 0.44 : 0.62) }}
        >
          {mark.label}
        </span>
      )}
      {!key.black && names !== 'off' && (
        <span className="kname" style={{ fontSize: nameSize }}>
          {noteName(midi, names, octave)}
        </span>
      )}
      {!key.black && names === 'off' && octave && midi % 12 === 0 && (
        <span className="kname" style={{ fontSize: nameSize }}>
          C{octaveOf(midi)}
        </span>
      )}
    </div>
  );
});

/**
 * Полоса октав: вся клавиатура в миниатюре и окно видимой части.
 * Окно тянется вместе с пальцем; нажатие мимо окна переносит его в это место.
 */
function Minimap({ view, onScroll, zone }: { view: KeyboardView; onScroll: (scroll: number) => void; zone: [number, number] | null }) {
  const drag = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
  const latest = useRef(view);
  latest.current = view;
  return (
    <div
      className="minimap"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, scroll: latest.current.scroll, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) < 6) return;
        d.moved = true;
        const v = latest.current;
        const next = clamp(Math.round(d.scroll + (dx / e.currentTarget.getBoundingClientRect().width) * WHITE_COUNT), 0, v.maxScroll);
        if (next !== v.scroll) onScroll(next);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const v = latest.current;
        const at = ((e.clientX - rect.left) / rect.width) * WHITE_COUNT;
        if (at >= v.scroll && at <= v.scroll + v.shown) return;
        onScroll(clamp(Math.round(at - v.shown / 2), 0, v.maxScroll));
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      {WHITE_KEYS.map((key) => (
        <i
          key={key.midi}
          className={key.midi % 12 === 0 ? 'c' : ''}
          style={{ left: `${(key.x / WHITE_COUNT) * 100}%`, width: `${100 / WHITE_COUNT}%` }}
        >
          {key.midi % 12 === 0 ? <b>C{octaveOf(key.midi)}</b> : null}
        </i>
      ))}
      {zone && (
        <div
          className="mm-zone"
          style={{ left: `${(zone[0] / WHITE_COUNT) * 100}%`, width: `${((zone[1] - zone[0]) / WHITE_COUNT) * 100}%` }}
        />
      )}
      <div className="mm-window" style={{ left: `${(view.scroll / WHITE_COUNT) * 100}%`, width: `${(view.shown / WHITE_COUNT) * 100}%` }} />
    </div>
  );
}
