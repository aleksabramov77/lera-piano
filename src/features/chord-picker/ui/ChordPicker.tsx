import { useState } from 'react';
import { useLearning } from '@/entities/lesson';
import { useSettings } from '@/entities/settings';
import { CHORD_TYPES, chordSymbol, type Inversion, parseChord, pitchName } from '@/shared/lib/music';
import { Segmented } from '@/shared/ui';

const QUICK = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'A', 'D', 'E', 'Bm', 'G7', 'Bbmaj7'];
const INVERSIONS: { value: Inversion; label: string }[] = [
  { value: 'auto', label: 'Авто' },
  { value: 0, label: 'Основной' },
  { value: 1, label: '1-е обр.' },
  { value: 2, label: '2-е обр.' },
];
const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** чёрные клавиши: тоника и после какой по счёту белой клавиши стоит */
const BLACK: [pc: number, after: number][] = [
  [1, 1],
  [3, 2],
  [6, 4],
  [8, 5],
  [10, 6],
];

/** Выбор аккорда: тоника на маленькой клавиатуре, вид аккорда, обращение, частые аккорды и ввод текстом. */
export function ChordPicker() {
  const chord = useLearning((s) => s.chord);
  const inversion = useLearning((s) => s.inversion);
  const set = useLearning((s) => s.set);
  const names = useSettings((s) => s.names);
  const [text, setText] = useState('');
  const style = names === 'off' ? 'ru' : names;
  const apply = () => {
    const parsed = parseChord(text);
    if (parsed) {
      set({ chord: parsed });
      setText('');
    }
  };
  return (
    <div className="menu chord-picker">
      <div className="chord-picker-cols">
        <div>
          <div className="menu-title">Тоника</div>
          <div className="root-piano" role="group" aria-label="Тоника">
            {WHITE.map((pc) => (
              <button
                type="button"
                key={pc}
                data-root={pc}
                className={`root-white ${chord.root === pc ? 'sel' : ''}`}
                onClick={() => set({ chord: { ...chord, root: pc } })}
              >
                {pitchName(pc, style)}
              </button>
            ))}
            {BLACK.map(([pc, after]) => (
              <button
                type="button"
                key={pc}
                data-root={pc}
                className={`root-black ${chord.root === pc ? 'sel' : ''}`}
                style={{ left: `${(after / 7) * 100}%` }}
                onClick={() => set({ chord: { ...chord, root: pc } })}
              >
                {pitchName(pc, style)}
              </button>
            ))}
          </div>
          <div className="menu-title">Вид аккорда</div>
          <div className="chips">
            {CHORD_TYPES.map((type) => (
              <button
                type="button"
                key={type.id}
                data-type={type.id}
                className={`chip ${chord.type === type.id ? 'sel' : ''}`}
                title={type.ru}
                onClick={() => set({ chord: { ...chord, type: type.id } })}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="menu-title">Обращение</div>
          <Segmented label="Обращение" options={INVERSIONS} value={inversion} onChange={(value) => set({ inversion: value })} />
          <div className="menu-title">Частые аккорды</div>
          <div className="chips">
            {QUICK.map((name) => {
              const parsed = parseChord(name);
              const selected = parsed && chordSymbol(parsed) === chordSymbol(chord);
              return (
                <button
                  type="button"
                  key={name}
                  className={`chip ${selected ? 'sel' : ''}`}
                  onClick={() => parsed && set({ chord: parsed })}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className="menu-row">
            <input
              className="txt"
              value={text}
              placeholder="Или напишите: Em, A7, F#m…"
              aria-label="Аккорд текстом"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && apply()}
            />
            <button type="button" onClick={apply}>
              Показать
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
