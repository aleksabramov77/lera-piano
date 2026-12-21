import { GripHorizontal, Palette, X } from 'lucide-react';
import { NOTE_COLORS, type StickyNote, useBoard } from '@/entities/board';

/** Заметка-стикер на доске: перетаскивается за шапку. */
export function Sticky({ note, width, height }: { note: StickyNote; width: number; height: number }) {
  const updateNote = useBoard((s) => s.updateNote);
  const removeNote = useBoard((s) => s.removeNote);
  return (
    <div className="sticky" style={{ left: note.x * width, top: note.y * width, background: note.color }}>
      <div
        className="sticky-head"
        onPointerDown={(event) => {
          event.stopPropagation();
          const target = event.currentTarget;
          target.setPointerCapture(event.pointerId);
          const startX = event.clientX;
          const startY = event.clientY;
          const { x, y } = note;
          const move = (e: PointerEvent) =>
            updateNote(note.id, {
              x: Math.max(0, Math.min(0.85, x + (e.clientX - startX) / width)),
              y: Math.max(0, Math.min(height / width - 0.1, y + (e.clientY - startY) / width)),
            });
          const stop = () => {
            target.removeEventListener('pointermove', move);
            target.removeEventListener('pointerup', stop);
            target.removeEventListener('pointercancel', stop);
          };
          target.addEventListener('pointermove', move);
          target.addEventListener('pointerup', stop);
          target.addEventListener('pointercancel', stop);
        }}
      >
        <GripHorizontal />
        <span className="spacer" />
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            const index = NOTE_COLORS.indexOf(note.color as (typeof NOTE_COLORS)[number]);
            updateNote(note.id, { color: NOTE_COLORS[(index + 1) % NOTE_COLORS.length] ?? note.color });
          }}
          aria-label="Цвет заметки"
        >
          <Palette />
        </button>
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => removeNote(note.id)} aria-label="Удалить заметку">
          <X />
        </button>
      </div>
      <textarea value={note.text} placeholder="Текст…" onChange={(e) => updateNote(note.id, { text: e.target.value })} />
    </div>
  );
}
