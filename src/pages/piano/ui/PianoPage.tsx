import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type HintMap, useHints } from '@/entities/hint';
import { loadLibraryIndex, restoreLesson, useLearning } from '@/entities/lesson';
import { usePcKeys } from '@/entities/pc-keys';
import { useSettings } from '@/entities/settings';
import { computeKeyboardView, type Layout, orientationOf, useWorkspace } from '@/entities/workspace';
import { ChordStrip } from '@/features/accompaniment';
import { fitToHand } from '@/features/keyboard-controls';
import { useMidiInput } from '@/features/midi-input';
import { usePcKeyboard } from '@/features/pc-keyboard';
import { piano, usePressedKeys } from '@/shared/audio';
import { type FracRect, useDragRect, useElementSize, useRootFontSize } from '@/shared/lib';
import { chordFingers, chordNotes, chordSymbol, detectChord } from '@/shared/lib/music';
import { useToast } from '@/shared/ui';
import { Board } from '@/widgets/board';
import { HintsBar } from '@/widgets/hints-bar';
import { Keyboard, type KeyMark } from '@/widgets/keyboard';
import { ChordsBar, SongsBar } from '@/widgets/learn-bars';
import { ChordCard, FallingNotes } from '@/widgets/lesson-lane';
import { SettingsDrawer } from '@/widgets/settings-drawer';
import { TopBar, toggleFullscreen } from '@/widgets/top-bar';

/** Единственный экран приложения: панель сверху, доска / падающие ноты и клавиатура в рабочей области. */
export function PianoPage() {
  const [workspaceRef, area] = useElementSize<HTMLDivElement>();
  const rem = useRootFontSize();
  const barRef = useRef<HTMLDivElement | null>(null);
  const [barH, setBarH] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const mode = useWorkspace((s) => s.mode);
  const front = useWorkspace((s) => s.front);
  const locked = useWorkspace((s) => s.locked);
  const layouts = useWorkspace((s) => s.layouts);
  const setLayout = useWorkspace((s) => s.setLayout);
  const setFront = useWorkspace((s) => s.setFront);
  const setMetrics = useWorkspace((s) => s.setMetrics);
  const orientation = orientationOf(area);
  const layout = layouts[orientation];

  const volume = useSettings((s) => s.volume);
  const hall = useSettings((s) => s.hall);
  const midiEnabled = useSettings((s) => s.midi);
  const hints = useHints((s) => s.hints);
  const learning = useLearning();
  const pressed = usePressedKeys((s) => s.pressed);
  const accomp = usePcKeys((s) => s.accomp);
  const accompChord = usePcKeys((s) => s.activeChord);
  const toast = useToast((s) => s.text);

  usePcKeyboard();
  useMidiInput(midiEnabled);
  useEffect(() => piano.setVolume(volume), [volume]);
  useEffect(() => piano.setHall(hall), [hall]);
  useEffect(() => {
    piano.preload();
    void loadLibraryIndex();
    void restoreLesson();
  }, []);

  // Размеры экрана нужны действиям «крупнее / мельче / вписать», которые живут вне этого компонента.
  useLayoutEffect(() => setMetrics({ area, rem }), [area, rem, setMetrics]);

  // Панель режима лежит поверх рабочей области, поэтому клавиатура не сдвигается при смене режима.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) {
      setBarH(0);
      return;
    }
    const read = () => setBarH(bar.offsetHeight);
    const observer = new ResizeObserver(read);
    observer.observe(bar);
    read();
    return () => observer.disconnect();
  }, [mode]);
  useLayoutEffect(() => setMetrics({ barH }), [barH, setMetrics]);

  const view = useMemo(() => computeKeyboardView(layout, area, rem), [layout, area, rem]);
  const patch = useCallback((p: Partial<Layout>) => setLayout(orientation, p), [orientation, setLayout]);
  const kbToFront = useCallback(() => setFront('kb'), [setFront]);
  const boardToFront = useCallback(() => setFront('board'), [setFront]);
  const setKbRect = useCallback((kb: FracRect) => patch({ kb }), [patch]);
  const setBoardRect = useCallback((board: FracRect) => patch({ board }), [patch]);
  const kbDrag = useDragRect(layout.kb, area, setKbRect, kbToFront, 0.2, 0.1);

  const chord = useMemo(() => chordNotes(learning.chord, learning.inversion), [learning.chord, learning.inversion]);

  // «Подгонять размер» (выключено по умолчанию): клавиатура сама подстраивается под аккорд или мелодию.
  const ready = area.w > 0;
  useEffect(() => {
    if (!ready || !learning.autoFit) return;
    if (mode === 'chords') fitToHand(chord, false);
    else if (mode === 'songs')
      fitToHand(
        learning.lesson.notes.map((n) => n.midi),
        false,
      );
  }, [mode, learning.autoFit, chord, learning.lesson, ready]);

  const onKeyTap = (midi: number) => {
    if (mode !== 'hints') return;
    const h = useHints.getState();
    const current = h.hints[midi];
    if (h.tool === 'highlight') h.setHint(midi, { ...current, color: current?.color === h.color ? undefined : h.color });
    else if (h.tool === 'sticker') h.setHint(midi, { ...current, label: current?.label === h.sticker ? undefined : h.sticker });
    else if (h.tool === 'erase') h.setHint(midi, null);
  };

  const marks = useMemo(
    () => buildMarks(hints, mode, chord, learning.fingers, learning.lit),
    [hints, mode, chord, learning.fingers, learning.lit],
  );

  const detected = useMemo(() => {
    if (accompChord) return accompChord;
    if (mode === 'chords' || mode === 'songs') return null;
    const found = detectChord([...pressed]);
    return found ? chordSymbol(found) : null;
  }, [pressed, mode, accompChord]);

  const boardVisible = layout.boardOpen && (mode === 'play' || mode === 'hints');
  const boardArea = useMemo(() => ({ w: area.w, h: Math.max(0, area.h - barH) }), [area, barH]);
  const laneH = view.frameY - barH;
  const stripH = 3.6 * rem;

  return (
    <div className={`app ${orientation} mode-${mode}`}>
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />
      <div className="workspace" ref={workspaceRef}>
        {mode !== 'play' && (
          <div className={`modebar modebar-${mode}`} ref={barRef}>
            {mode === 'hints' && <HintsBar />}
            {mode === 'chords' && <ChordsBar />}
            {mode === 'songs' && <SongsBar />}
          </div>
        )}
        {ready && (
          <>
            {boardVisible && (
              <Board
                rect={layout.board}
                area={boardArea}
                offsetTop={barH}
                z={front === 'board' ? 30 : 10}
                full={layout.boardFull}
                onRect={setBoardRect}
                onFront={boardToFront}
                onHide={() => patch({ boardOpen: false })}
                onToggleFull={() => patch({ boardFull: !layout.boardFull })}
              />
            )}
            {(mode === 'chords' || mode === 'songs') && laneH > 70 && (
              <div className="lane-wrap" style={{ left: view.frameX + view.vpLeft, top: barH, width: view.vpW, height: laneH }}>
                {mode === 'songs' ? <FallingNotes view={view} height={laneH} /> : <ChordCard height={laneH} />}
              </div>
            )}
            {detected && (
              <div className="detect" style={{ top: Math.max(barH + 0.4 * rem, view.frameY - 3.2 * rem) }}>
                Вы играете: <b>{detected}</b>
              </div>
            )}
            {accomp && (
              <div
                className="chord-strip-wrap"
                style={{ left: view.frameX, width: view.frameW, top: Math.max(barH, view.frameY - stripH - 0.4 * rem), height: stripH }}
              >
                <ChordStrip />
              </div>
            )}
            <Keyboard
              view={view}
              marks={marks}
              locked={locked}
              front={front === 'kb'}
              onScroll={(kscroll) => patch({ kscroll })}
              onKeyTap={onKeyTap}
              onMoveStart={kbDrag('move')}
              onResizeStart={kbDrag('resize')}
              onFront={kbToFront}
            />
          </>
        )}
        {toast && (
          <div className="toast" style={{ top: barH + rem }}>
            {toast}
          </div>
        )}
      </div>
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} onFullscreen={toggleFullscreen} />
    </div>
  );
}

/** Что нарисовать на клавишах: подсказки учителя, аккорд или падающие ноты. */
function buildMarks(hints: HintMap, mode: string, chord: number[], fingers: boolean, lit: Record<number, string>): Record<number, KeyMark> {
  const marks: Record<number, KeyMark> = {};
  for (const [midi, hint] of Object.entries(hints)) marks[Number(midi)] = { fill: hint.color, label: hint.label };
  if (mode === 'chords') {
    const numbers = chordFingers(chord.length);
    chord.forEach((midi, i) => {
      marks[midi] = { fill: '#ffa94d', label: `${fingers ? 'R' : ''}${numbers[i] ?? ''}`, ring: true };
    });
  } else if (mode === 'songs') {
    for (const [midi, value] of Object.entries(lit)) {
      const [state, finger] = value.split(':');
      const key = Number(midi);
      marks[key] = { fill: state === 'now' ? '#ff9f1c' : '#ffe3b0', ring: state === 'now', label: finger ?? marks[key]?.label };
    }
  }
  return marks;
}
