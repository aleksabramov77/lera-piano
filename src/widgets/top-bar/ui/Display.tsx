import { Volume1, Volume2, VolumeX } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useLearning } from '@/entities/lesson';
import { useSettings } from '@/entities/settings';
import { type Mode, useWorkspace } from '@/entities/workspace';
import { chordSymbol, chordTitleRu } from '@/shared/lib/music';

const MODE_NAMES: Record<Mode, string> = { play: 'Играть', hints: 'Подсказки', chords: 'Аккорды', songs: 'Мелодии' };

/** «Экранчик» как у синтезатора: режим, выбранный аккорд или мелодия и громкость. Рядом — вертикальный ползунок громкости. */
export function Display() {
  const mode = useWorkspace((s) => s.mode);
  const volume = useSettings((s) => s.volume);
  const setSettings = useSettings((s) => s.setSettings);
  const chord = useLearning((s) => s.chord);
  const lessonTitle = useLearning((s) => s.lesson.title);
  const lessonStatus = useLearning((s) => s.lessonStatus);
  const percent = Math.round(volume * 100);
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  let main = 'Рояль';
  if (mode === 'hints') main = 'Подсветка клавиш';
  else if (mode === 'chords') main = `${chordSymbol(chord)} · ${chordTitleRu(chord)}`;
  else if (mode === 'songs') main = lessonStatus === 'loading' ? 'Загрузка…' : lessonStatus === 'error' ? 'Не загрузилась' : lessonTitle;

  return (
    <div className="console">
      <div className="fader" title="Громкость" style={{ '--v': volume } as CSSProperties}>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={volume}
          aria-label="Громкость (ползунок)"
          aria-orientation="vertical"
          data-testid="volume-fader"
          onChange={(e) => setSettings({ volume: Number(e.target.value) })}
        />
      </div>
      <div className="lcd" data-testid="lcd">
        <div className="lcd-top">
          <span className="lcd-mode">{MODE_NAMES[mode]}</span>
          <span className="lcd-vol">
            <VolumeIcon />
            {percent}%
          </span>
        </div>
        <div className="lcd-main">{main}</div>
      </div>
    </div>
  );
}
