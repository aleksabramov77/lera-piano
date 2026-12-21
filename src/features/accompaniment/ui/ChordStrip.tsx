import { Guitar } from 'lucide-react';
import { ACCOMP_KEYS, accompChords, accompKey, keyLabel, pressAccompChord, releaseAccompChord, usePcKeys } from '@/entities/pc-keys';
import { useSettings } from '@/entities/settings';
import { MenuButton } from '@/shared/ui';

/**
 * Полоса аккордов аккомпанемента: семь кнопок «Z · I · C». Нажимаются пальцем на доске
 * или клавишами Z X C V B N M; аккорд звучит, пока кнопка нажата.
 */
export function ChordStrip() {
  const keyId = usePcKeys((s) => s.accompKey);
  const labels = usePcKeys((s) => s.labels);
  const active = usePcKeys((s) => s.activeChord);
  const set = usePcKeys((s) => s.set);
  const chords = accompChords(keyId);
  const key = accompKey(keyId);
  return (
    <div className="chord-strip" data-testid="chord-strip">
      <MenuButton icon={<Guitar />} label={key.id} title="Тональность аккомпанемента" className="chord-strip-key" testId="accomp-key" caret>
        {(close) => (
          <div className="menu">
            <div className="choice-grid">
              {ACCOMP_KEYS.map((k) => (
                <button
                  type="button"
                  key={k.id}
                  data-key={k.id}
                  className={k.id === keyId ? 'sel' : ''}
                  onClick={() => {
                    set({ accompKey: k.id });
                    close();
                  }}
                >
                  <b>{k.id}</b>
                  <small>{k.title}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </MenuButton>
      {chords.map((item, index) => (
        <button
          type="button"
          key={item.code}
          className={`chord-key ${active === item.name ? 'on' : ''}`}
          data-chord={item.name}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pressAccompChord(`pointer-${e.pointerId}`, index, useSettings.getState().velocity * 0.85);
          }}
          onPointerUp={(e) => releaseAccompChord(`pointer-${e.pointerId}`)}
          onPointerCancel={(e) => releaseAccompChord(`pointer-${e.pointerId}`)}
          onLostPointerCapture={(e) => releaseAccompChord(`pointer-${e.pointerId}`)}
        >
          <kbd>{keyLabel(item.code, labels)}</kbd>
          <i>{item.roman}</i>
          <b>{item.name}</b>
        </button>
      ))}
    </div>
  );
}
