import { CircleHelp, FolderOpen, ListMusic, Music, PencilLine, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  GROUP_LIBRARY,
  GROUP_MINE,
  LESSON_GROUPS,
  libraryLessonId,
  listLocalLessons,
  selectLesson,
  selectLibraryPiece,
  useLearning,
  useMelodies,
  useMidiLibrary,
} from '@/entities/lesson';
import { ConfirmButton, Dialog, Segmented } from '@/shared/ui';
import { importMidiFile } from '../model/import-midi';
import { CustomMelodyForm } from './CustomMelodyForm';
import { MidiHelp } from './MidiHelp';

type View = 'list' | 'custom' | 'help';

interface Row {
  id: string;
  title: string;
  subtitle: string;
  select: () => void;
  removable: boolean;
}

/** Кнопка с названием мелодии и окно «Мелодии»: разделы, встроенная классика (MIDI), свои мелодии и файлы. */
export function SongLibrary() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('list');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement | null>(null);

  const lesson = useLearning((s) => s.lesson);
  const lessonId = useLearning((s) => s.lessonId);
  const status = useLearning((s) => s.lessonStatus);
  const group = useLearning((s) => s.libraryGroup);
  const setLearning = useLearning((s) => s.set);
  const custom = useMelodies((s) => s.custom);
  const imported = useMelodies((s) => s.imported);
  const pieces = useMidiLibrary((s) => s.pieces);

  const close = () => setOpen(false);

  const groups = useMemo(() => {
    const local = listLocalLessons(custom, imported);
    return LESSON_GROUPS.map((name) => {
      const rows: Row[] =
        name === GROUP_LIBRARY
          ? pieces.map((piece) => ({
              id: libraryLessonId(piece.id),
              title: piece.title,
              subtitle: piece.composer,
              select: () => void selectLibraryPiece(piece),
              removable: false,
            }))
          : local
              .filter((l) => l.group === name)
              .map((l) => ({
                id: l.id,
                title: l.title,
                subtitle: name === GROUP_MINE ? (l.id.startsWith('midi-') ? 'MIDI-файл' : 'Записана нотами') : `темп ${l.bpm}`,
                select: () => selectLesson(l),
                removable: name === GROUP_MINE,
              }));
      return { name, rows };
    }).filter((g) => g.rows.length > 0 || g.name === GROUP_MINE);
  }, [custom, imported, pieces]);

  const current = groups.find((g) => g.name === group) ?? groups[0];

  const remove = (id: string) => {
    useMelodies.getState().remove(id);
    if (lessonId === id) {
      const first = listLocalLessons([], [])[0];
      if (first) selectLesson(first);
    }
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    importMidiFile(file)
      .then(() => {
        setError('');
        setLearning({ libraryGroup: GROUP_MINE });
        close();
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Не удалось прочитать файл');
        setView('list');
        setOpen(true);
      });
  };

  const title = status === 'loading' ? 'Загрузка…' : status === 'error' ? 'Не удалось загрузить' : lesson.title;

  return (
    <>
      <button type="button" className="song-btn" data-testid="song-button" title="Выбрать мелодию" onClick={() => setOpen(true)}>
        <Music />
        <span className="song-btn-text">
          <b data-testid="song-title">{title}</b>
          <small>{lesson.subtitle ?? lesson.group}</small>
        </span>
        <span className="caret" aria-hidden="true" />
      </button>
      <input
        ref={fileInput}
        type="file"
        accept=".mid,.midi,audio/midi,audio/x-midi"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          onFile(file);
        }}
      />
      <Dialog open={open} onClose={close} title="Мелодии" className="dialog-library" testId="library">
        <div className="library-top">
          <Segmented<View>
            label="Раздел окна"
            compact
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'Выбрать', icon: <ListMusic /> },
              { value: 'custom', label: 'Своя мелодия', icon: <PencilLine /> },
              { value: 'help', label: 'Где взять MIDI', icon: <CircleHelp /> },
            ]}
          />
          <button
            type="button"
            data-testid="open-midi"
            title="Открыть .mid файл с компьютера или флешки"
            onClick={() => fileInput.current?.click()}
          >
            <FolderOpen /> Открыть MIDI-файл
          </button>
        </div>
        {error && <p className="err">{error}</p>}
        {view === 'help' && <MidiHelp />}
        {view === 'custom' && (
          <CustomMelodyForm
            onSaved={() => {
              setLearning({ libraryGroup: GROUP_MINE });
              setView('list');
              close();
            }}
          />
        )}
        {view === 'list' && current && (
          <div className="library">
            <nav className="library-groups" aria-label="Разделы">
              {groups.map((g) => (
                <button
                  type="button"
                  key={g.name}
                  data-group={g.name}
                  className={g.name === current.name ? 'sel' : ''}
                  onClick={() => setLearning({ libraryGroup: g.name })}
                >
                  <span>{g.name}</span>
                  <small>{g.rows.length}</small>
                </button>
              ))}
            </nav>
            <div className="library-list" data-group={current.name}>
              {current.name === GROUP_LIBRARY && (
                <p className="hint">
                  Полные пьесы для двух рук из проекта Mutopia (ноты в общественном достоянии). Работают без интернета.
                </p>
              )}
              {current.rows.length === 0 && (
                <p className="hint">
                  Здесь появятся ваши мелодии: откройте MIDI-файл кнопкой вверху или запишите ноты во вкладке «Своя мелодия».
                </p>
              )}
              {current.rows.map((row) => (
                <div className={`library-row ${row.id === lessonId ? 'sel' : ''}`} key={row.id}>
                  <button
                    type="button"
                    className="library-item"
                    data-lesson-id={row.id}
                    onClick={() => {
                      row.select();
                      close();
                    }}
                  >
                    <b>{row.title}</b>
                    <small>{row.subtitle}</small>
                  </button>
                  {row.removable && (
                    <ConfirmButton
                      className="icon-btn"
                      ask="Удалить?"
                      aria-label={`Удалить «${row.title}»`}
                      onConfirm={() => remove(row.id)}
                    >
                      <Trash2 />
                    </ConfirmButton>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
