import { Save } from 'lucide-react';
import { useState } from 'react';
import { customMelodyToLesson, selectLesson, useLearning, useMelodies } from '@/entities/lesson';

/** Своя мелодия текстом: «C4:1 D4:1 E4:2». Черновик сохраняется, пока мелодия не записана. */
export function CustomMelodyForm({ onSaved }: { onSaved: () => void }) {
  const draft = useLearning((s) => s.draft);
  const setDraft = useLearning((s) => s.setDraft);
  const [error, setError] = useState('');
  const save = () => {
    const melody = { id: `my-${Date.now()}`, title: draft.title.trim() || 'Моя мелодия', bpm: draft.bpm, src: draft.src };
    try {
      const lesson = customMelodyToLesson(melody);
      useMelodies.getState().addCustom(melody);
      selectLesson(lesson);
      setDraft({ title: '', src: '' });
      setError('');
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка в нотах');
    }
  };
  return (
    <div className="custom-form">
      <label>
        Название
        <input className="txt" value={draft.title} placeholder="Моя мелодия" onChange={(e) => setDraft({ title: e.target.value })} />
      </label>
      <label>
        Темп, ударов в минуту
        <input
          className="txt"
          type="number"
          min={30}
          max={220}
          value={draft.bpm}
          onChange={(e) => setDraft({ bpm: Math.max(30, Math.min(220, Number(e.target.value) || 100)) })}
        />
      </label>
      <label className="grow">
        Ноты
        <textarea
          className="txt"
          rows={5}
          value={draft.src}
          placeholder="C4:1 D4:1 E4:2 R:1 G4:1"
          onChange={(e) => setDraft({ src: e.target.value })}
        />
      </label>
      <p className="hint">
        Ноты через пробел: нота:длительность в долях. C D E F G A B — до ре ми фа соль ля си, цифра — октава (C4 — «до» первой октавы), # —
        диез, b — бемоль, R — пауза.
      </p>
      {error && <span className="err">{error}</span>}
      <button type="button" className="primary" onClick={save}>
        <Save /> Сохранить мелодию
      </button>
    </div>
  );
}
