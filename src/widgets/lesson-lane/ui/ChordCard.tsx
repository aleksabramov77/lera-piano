import { useMemo } from 'react';
import { useLearning } from '@/entities/lesson';
import { useSettings } from '@/entities/settings';
import { usePressedKeys } from '@/shared/audio';
import { chordFingers, chordNotes, chordSymbol, chordTitleRu, noteName } from '@/shared/lib/music';

/** Карточка аккорда над клавиатурой: название, ноты, пальцы и отметка «получилось». */
export function ChordCard({ height }: { height: number }) {
  const chord = useLearning((s) => s.chord);
  const inversion = useLearning((s) => s.inversion);
  const fingersOn = useLearning((s) => s.fingers);
  const names = useSettings((s) => s.names);
  const pressed = usePressedKeys((s) => s.pressed);
  const notes = useMemo(() => chordNotes(chord, inversion), [chord, inversion]);
  const done = notes.length > 0 && notes.every((n) => pressed.has(n));
  const fingers = chordFingers(notes.length);
  const style = names === 'off' ? 'ru' : names;
  return (
    <div className={`chord-card ${done ? 'ok' : ''}`} style={{ height }}>
      <div className="cc-sym">{chordSymbol(chord)}</div>
      <div className="cc-title">{chordTitleRu(chord)}</div>
      <div className="cc-notes">
        {notes.map((midi, i) => (
          <span className="cc-note" key={midi}>
            <small>
              {fingersOn ? 'R' : ''}
              {fingers[i]}
            </small>
            {noteName(midi, style, false)}
          </span>
        ))}
      </div>
      <div className="cc-state">
        {done
          ? '✓ Получилось!'
          : 'Нажмите подсвеченные клавиши. R1–R5 — пальцы правой руки: 1 большой, 2 указательный, 3 средний, 4 безымянный, 5 мизинец.'}
      </div>
    </div>
  );
}
