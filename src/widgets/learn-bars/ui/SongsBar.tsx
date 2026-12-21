import { Eye, Hourglass, Pause, Piano, Play, Rabbit, Repeat, SkipBack, Turtle } from 'lucide-react';
import { type PlayMode, useLearning } from '@/entities/lesson';
import { SongLibrary } from '@/features/song-library';
import { Segmented } from '@/shared/ui';
import { FingersToggle, MoreMenu } from './common';

/** Панель режима «Мелодии»: выбор мелодии, старт, темп и то, как идут падающие ноты. */
export function SongsBar() {
  const s = useLearning();
  return (
    <>
      <SongLibrary />
      <button
        type="button"
        className="primary start-btn"
        data-testid="start"
        disabled={s.lessonStatus !== 'ready'}
        onClick={() => s.set({ playing: !s.playing })}
      >
        {s.playing ? <Pause /> : <Play />}
        <span className="lbl-keep">{s.playing ? 'Пауза' : 'Старт'}</span>
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label="Сначала"
        title="Сначала"
        data-testid="restart"
        onClick={() => s.set({ playing: false, resetKey: s.resetKey + 1 })}
      >
        <SkipBack />
      </button>
      <div className="stepper tempo" title="Темп, ударов в минуту">
        <button type="button" aria-label="Медленнее" onClick={() => s.set({ bpm: Math.max(30, s.bpm - 10) })}>
          <Turtle />
        </button>
        <span className="stepper-value" data-testid="tempo">
          {s.bpm}
        </span>
        <button type="button" aria-label="Быстрее" onClick={() => s.set({ bpm: Math.min(220, s.bpm + 10) })}>
          <Rabbit />
        </button>
      </div>
      <Segmented<PlayMode>
        className="play-mode"
        label="Как идут падающие ноты"
        compact
        value={s.playMode}
        onChange={(playMode) => s.set({ playMode })}
        options={[
          { value: 'demo', label: 'Показ', icon: <Eye />, title: 'Мелодия играет сама' },
          { value: 'wait', label: 'Ждать нажатия', icon: <Hourglass />, title: 'Ноты останавливаются, пока не нажмёшь нужные клавиши' },
          { value: 'self', label: 'Играю сам', icon: <Piano />, title: 'Ноты идут не останавливаясь, звучит только то, что нажимаешь' },
        ]}
      />
      <FingersToggle />
      <button
        type="button"
        className={`toggle ${s.loop ? 'sel' : ''}`}
        aria-pressed={s.loop}
        data-testid="loop-toggle"
        title="Повторять мелодию по кругу"
        onClick={() => s.set({ loop: !s.loop })}
      >
        <Repeat />
        <span className="lbl">Повтор</span>
      </button>
      <span className="bar-spacer" />
      <MoreMenu notes={() => s.lesson.notes.map((n) => n.midi)} />
    </>
  );
}
