import { useEffect, useMemo, useRef } from 'react';
import { useLearning, withFingering } from '@/entities/lesson';
import { useSettings } from '@/entities/settings';
import type { KeyboardView } from '@/entities/workspace';
import { piano, usePressedKeys } from '@/shared/audio';
import { KEY_BY_MIDI, noteName } from '@/shared/lib/music';

/** Сколько долей видно на экране от верха до клавиатуры. */
const BEATS_ON_SCREEN = 6;
/** Отсчёт перед началом, в долях. */
const LEAD_IN = -3;

/**
 * Падающие ноты. Три режима: «Показ» — мелодия играет сама; «Ждать нажатия» — ноты стоят,
 * пока не нажаты нужные клавиши; «Играю сам» — ноты идут без звука и без ожидания.
 */
export function FallingNotes({ view, height }: { view: KeyboardView; height: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resetKey = useLearning((s) => s.resetKey);
  const rawLesson = useLearning((s) => s.lesson);
  const lesson = useMemo(() => withFingering(rawLesson), [rawLesson]);
  const names = useSettings((s) => s.names);
  const viewRef = useRef(view);
  viewRef.current = view;
  const heightRef = useRef(height);
  heightRef.current = height;
  const namesRef = useRef(names);
  namesRef.current = names;
  useEffect(() => {
    const state = { t: LEAD_IN, group: 0, last: 0, sounding: new Set<number>(), signature: '\0' };
    // клавиши, нажатые после прохода прошлой группы: ноты аккорда можно нажимать по очереди (мышью или одним пальцем)
    const hits = new Set<number>();
    const unsubscribe = usePressedKeys.subscribe((next, prev) => {
      for (const midi of next.pressed) if (!prev.pressed.has(midi)) hits.add(midi);
    });
    // ноты, которые начинаются одновременно, — одна группа для режима «ждать нажатия»
    const groups: { start: number; midis: number[] }[] = [];
    for (const note of [...lesson.notes].sort((a, b) => a.start - b.start)) {
      const last = groups[groups.length - 1];
      if (last && Math.abs(last.start - note.start) < 1e-6) last.midis.push(note.midi);
      else groups.push({ start: note.start, midis: [note.midi] });
    }
    const chordMarks: { start: number; chord: string }[] = [];
    const seen = new Set<number>();
    for (const note of lesson.notes) {
      if (note.chord && !seen.has(note.start)) {
        seen.add(note.start);
        chordMarks.push({ start: note.start, chord: note.chord });
      }
    }

    // клавиша видна на экране: середина клавиши внутри окна октав
    const onScreen = (midi: number) => {
      const key = KEY_BY_MIDI.get(midi);
      const v = viewRef.current;
      if (!key) return false;
      const mid = key.x + key.w / 2;
      return mid >= v.scroll && mid <= v.scroll + v.shown;
    };

    const silence = () => {
      for (const midi of state.sounding) piano.noteOff(midi);
      state.sounding.clear();
    };

    const draw = (time: number) => {
      const canvas = canvasRef.current;
      const v = viewRef.current;
      const h = heightRef.current;
      if (!canvas || h < 10) return;
      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(v.vpW * dpr);
      const heightPx = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== heightPx) {
        canvas.width = width;
        canvas.height = heightPx;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, '#16213a');
      gradient.addColorStop(1, '#22304f');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, v.vpW, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= v.shown; i++) {
        ctx.beginPath();
        ctx.moveTo(i * v.keyW, 0);
        ctx.lineTo(i * v.keyW, h);
        ctx.stroke();
      }
      const pxPerBeat = h / BEATS_ON_SCREEN;
      const showFingers = useLearning.getState().fingers;
      const nameStyle = namesRef.current === 'off' ? 'ru' : namesRef.current;
      for (const note of lesson.notes) {
        const key = KEY_BY_MIDI.get(note.midi);
        if (!key) continue;
        const left = (key.x - v.scroll) * v.keyW;
        if (left + key.w * v.keyW < 0 || left > v.vpW) continue;
        const bottom = h - (note.start - time) * pxPerBeat;
        const top = bottom - note.dur * pxPerBeat;
        if (top > h || bottom < 0) continue;
        const playing = note.start - 0.02 <= time && time < note.start + note.dur;
        ctx.fillStyle = playing ? '#ff9f1c' : key.black ? '#9775fa' : '#4dabf7';
        const pad = Math.max(1, v.keyW * 0.06);
        const x = left + pad;
        const w = key.w * v.keyW - pad * 2;
        const y = Math.max(0, top);
        const barH = Math.min(h, bottom) - y;
        if (barH <= 0) continue;
        ctx.beginPath();
        ctx.roundRect(x, y, w, barH, Math.min(8, w / 3));
        ctx.fill();
        if (w >= 22 && barH >= 16) {
          ctx.fillStyle = '#0b1220';
          ctx.font = `600 ${Math.min(22, Math.max(10, w * 0.38))}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const label = note.finger && showFingers ? `${note.hand}${note.finger}` : noteName(note.midi, nameStyle, false);
          ctx.fillText(label, x + w / 2, Math.min(h - 12, bottom - 12));
        }
      }
      if (chordMarks.length) {
        // бледные названия аккордов на падающих нотах
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.font = `700 ${Math.max(16, Math.min(34, h * 0.06))}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (const mark of chordMarks) {
          const y = h - (mark.start - time) * pxPerBeat;
          if (y < -10 || y > h + 40) continue;
          ctx.fillText(mark.chord, 8, Math.min(h - 6, y - 4));
        }
        // строка «было / сейчас / дальше»
        const past = chordMarks.filter((m) => m.start <= time + 0.02);
        const now = past.pop();
        const next = chordMarks.find((m) => m.start > time + 0.02);
        const line = [
          past.length
            ? `было: ${past
                .slice(-3)
                .map((m) => m.chord)
                .join(' → ')}`
            : '',
          now ? `сейчас: ${now.chord}` : '',
          next ? `дальше: ${next.chord}` : '',
        ]
          .filter(Boolean)
          .join('   ·   ');
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.font = `600 ${Math.max(14, Math.min(24, h * 0.045))}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillText(line, v.vpW - 10, 8);
      }
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(0, h - 3, v.vpW, 3);
    };

    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = state.last ? Math.min(0.1, (now - state.last) / 1000) : 0;
      state.last = now;
      const s = useLearning.getState();
      const wait = s.playMode === 'wait';
      if (s.playing) {
        let t = state.t + (dt * s.bpm) / 60;
        const pressed = usePressedKeys.getState().pressed;
        while (state.group < groups.length) {
          const group = groups[state.group];
          if (!group || group.start > t + 1e-6) break;
          if (wait && !group.midis.every((m) => !onScreen(m) || hits.has(m) || pressed.has(m))) {
            t = Math.max(state.t, Math.min(t, group.start));
            break;
          }
          state.group++;
          if (wait) hits.clear();
        }
        state.t = t;
        if (state.t > lesson.beats + 1) {
          if (s.loop) {
            state.t = LEAD_IN;
            state.group = 0;
            hits.clear();
          } else useLearning.setState({ playing: false });
        }
      }
      const nowNotes = new Set<number>();
      const nextNotes = new Set<number>();
      const fingerOf: Record<number, string> = {};
      for (const note of lesson.notes) {
        if (note.start - 0.02 <= state.t && state.t < note.start + note.dur) {
          nowNotes.add(note.midi);
          if (note.finger) fingerOf[note.midi] = `${note.hand}${note.finger}`;
        } else if (note.start > state.t && note.start < state.t + 1.5) {
          nextNotes.add(note.midi);
          if (note.finger && !(note.midi in fingerOf)) fingerOf[note.midi] = `${note.hand}${note.finger}`;
        }
      }
      // «Показ» играет всё сам; в «Ждать нажатия» сам играет только ноты за краем видимой клавиатуры
      const auto =
        s.playing && s.playMode === 'demo' ? nowNotes : s.playing && wait ? new Set([...nowNotes].filter((m) => !onScreen(m))) : null;
      if (auto) {
        for (const midi of auto) {
          if (!state.sounding.has(midi)) {
            piano.noteOn(midi, 0.6);
            state.sounding.add(midi);
          }
        }
        for (const midi of [...state.sounding]) {
          if (!auto.has(midi)) {
            piano.noteOff(midi);
            state.sounding.delete(midi);
          }
        }
      } else if (state.sounding.size) silence();

      const lit: Record<number, string> = {};
      const suffix = (midi: number) => (s.fingers && fingerOf[midi] ? `:${fingerOf[midi]}` : '');
      for (const midi of nextNotes) lit[midi] = `next${suffix(midi)}`;
      for (const midi of nowNotes) lit[midi] = `now${suffix(midi)}`;
      const signature = Object.entries(lit)
        .map(([midi, v]) => `${midi}${v}`)
        .join(',');
      if (signature !== state.signature) {
        state.signature = signature;
        useLearning.setState({ lit });
      }
      draw(state.t);
    };

    useLearning.setState({ lit: {} });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      silence();
      useLearning.setState({ lit: {} });
    };
  }, [lesson, resetKey]);

  return <canvas ref={canvasRef} className="lane" style={{ width: view.vpW, height }} />;
}
