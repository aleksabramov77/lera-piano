import {
  ChevronLeft,
  ChevronRight,
  Download,
  Ellipsis,
  Eraser,
  EyeOff,
  GripVertical,
  Highlighter,
  Maximize2,
  Minimize2,
  Pen,
  Plus,
  Redo2,
  StickyNote as StickyNoteIcon,
  Trash2,
  Undo2,
} from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef } from 'react';
import {
  BACKGROUND_TITLES,
  BOARD_BACKGROUNDS,
  BOARD_COLORS,
  BOARD_SIZES,
  type BoardTool,
  NOTE_COLORS,
  type Stroke,
  useBoard,
} from '@/entities/board';
import { useSettings } from '@/entities/settings';
import { type FracRect, type Size, useDragRect, useElementSize } from '@/shared/lib';
import { ConfirmButton, MenuButton, Segmented } from '@/shared/ui';
import { backgroundStyle, DARK_BOARD, drawStroke } from './draw';
import { Sticky } from './Sticky';

interface Props {
  rect: FracRect;
  /** область, в которой живёт доска */
  area: Size;
  /** отступ области сверху (панель режима) */
  offsetTop: number;
  z: number;
  full: boolean;
  onRect: (rect: FracRect) => void;
  onFront: () => void;
  onHide: () => void;
  onToggleFull: () => void;
}

const FULL_RECT: FracRect = { x: 0.005, y: 0.005, w: 0.99, h: 0.99 };

/** Доска для рисования: перо, маркер, ластик, страницы, фоны, заметки, сохранение в PNG. */
export function Board({ rect, area, offsetTop, z, full, onRect, onFront, onHide, onToggleFull }: Props) {
  const board = useBoard();
  const page = board.pages[board.page];
  const strokes = page?.strokes;
  const bg = page?.bg ?? 'white';
  const darkTheme = useSettings((st) => st.theme) === 'dark';
  // в тёмной теме любая страница тёмная, чёрное перо рисует белым
  const dark = bg === 'dark' || darkTheme;
  const [areaRef, size] = useElementSize<HTMLDivElement>();
  const inkRef = useRef<HTMLCanvasElement | null>(null);
  const liveRef = useRef<HTMLCanvasElement | null>(null);
  const active = useRef(new Map<number, Stroke>());
  const shown = full ? FULL_RECT : rect;
  const noop = useCallback(() => undefined, []);
  const drag = useDragRect(shown, area, full ? noop : onRect, onFront, 0.25, 0.2);

  const redraw = useCallback(() => {
    const canvas = inkRef.current;
    if (!canvas || size.w === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    for (const stroke of strokes ?? []) drawStroke(ctx, stroke, size.w);
    const live = liveRef.current;
    if (live) {
      live.width = canvas.width;
      live.height = canvas.height;
    }
  }, [size, strokes]);
  useEffect(redraw, [redraw]);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - r.left) / size.w, (event.clientY - r.top) / size.w];
  };
  /** линии, которые рисуются прямо сейчас (может быть несколько пальцев) */
  const drawLive = () => {
    const canvas = liveRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    for (const stroke of active.current.values()) if (stroke.t !== 'eraser') drawStroke(ctx, stroke, size.w);
  };
  /** ластик стирает сразу с основного слоя */
  const eraseLive = (stroke: Stroke) => {
    const ctx = inkRef.current?.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = stroke.p.length;
    drawStroke(ctx, { ...stroke, p: n >= 4 ? stroke.p.slice(n - 4) : stroke.p }, size.w);
  };

  const savePng = () => {
    const canvas = inkRef.current;
    if (!canvas) return;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = dark ? DARK_BOARD : '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    out.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `доска-${board.page + 1}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    });
  };

  const stop = (e: ReactPointerEvent) => e.stopPropagation();

  return (
    <div
      className="panel board"
      style={{ left: shown.x * area.w, top: offsetTop + shown.y * area.h, width: shown.w * area.w, height: shown.h * area.h, zIndex: z }}
      onPointerDown={onFront}
    >
      <div className="panel-head" onPointerDown={drag('move')}>
        <GripVertical className="grab" />
        <strong>Доска</strong>
        <div className="seg pager" onPointerDown={stop}>
          <button type="button" aria-label="Предыдущая страница" onClick={() => board.setPage(board.page - 1)} disabled={board.page === 0}>
            <ChevronLeft />
          </button>
          <span className="pg">
            {board.page + 1}/{board.pages.length}
          </span>
          <button
            type="button"
            aria-label="Следующая страница"
            onClick={() => board.setPage(board.page + 1)}
            disabled={board.page === board.pages.length - 1}
          >
            <ChevronRight />
          </button>
          <button type="button" aria-label="Новая страница" title="Новая страница" onClick={board.addPage}>
            <Plus />
          </button>
        </div>
        <span className="spacer" />
        <button
          type="button"
          className="mini"
          data-testid="board-full"
          title={full ? 'Свернуть доску' : 'Доска на весь экран'}
          onPointerDown={stop}
          onClick={onToggleFull}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
          <span className="lbl">{full ? 'Свернуть' : 'На весь экран'}</span>
        </button>
        <button type="button" className="mini" data-testid="board-hide" title="Скрыть доску" onPointerDown={stop} onClick={onHide}>
          <EyeOff />
          <span className="lbl">Скрыть</span>
        </button>
      </div>
      <div className="board-tools">
        <Segmented<BoardTool>
          label="Инструмент"
          compact
          value={board.tool}
          onChange={(tool) => board.setTool({ tool })}
          options={[
            { value: 'pen', label: 'Перо', icon: <Pen /> },
            { value: 'marker', label: 'Маркер', icon: <Highlighter /> },
            { value: 'eraser', label: 'Ластик', icon: <Eraser /> },
          ]}
        />
        <div className="dots">
          {BOARD_COLORS.map((color) => (
            <button
              type="button"
              key={color}
              className={`dot ${board.color === color && board.tool !== 'eraser' ? 'sel' : ''}`}
              style={{ background: color }}
              aria-label={`Цвет ${color}`}
              onClick={() => board.setTool(board.tool === 'eraser' ? { color, tool: 'pen' } : { color })}
            />
          ))}
        </div>
        <div className="dots">
          {BOARD_SIZES.map((_, index) => (
            <button
              type="button"
              key={index}
              className={`dot size ${board.size === index ? 'sel' : ''}`}
              aria-label={`Толщина ${index + 1}`}
              onClick={() => board.setTool({ size: index })}
            >
              <i style={{ width: `${0.35 + index * 0.3}rem`, height: `${0.35 + index * 0.3}rem` }} />
            </button>
          ))}
        </div>
        <div className="seg">
          <button type="button" aria-label="Отменить" title="Отменить" onClick={board.undo} disabled={!strokes?.length}>
            <Undo2 />
          </button>
          <button type="button" aria-label="Вернуть" title="Вернуть" onClick={board.redoStroke} disabled={!board.redo.length}>
            <Redo2 />
          </button>
        </div>
        <button
          type="button"
          data-testid="board-note"
          title="Добавить заметку"
          onClick={() =>
            board.addNote({
              id: crypto.randomUUID(),
              x: 0.05 + Math.random() * 0.2,
              y: 0.03 + Math.random() * 0.1,
              text: '',
              color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)] ?? NOTE_COLORS[0],
            })
          }
        >
          <StickyNoteIcon />
          <span className="lbl">Заметка</span>
        </button>
        <MenuButton icon={<Ellipsis />} title="Ещё: фон, сохранить, очистить" testId="board-more">
          <div className="menu">
            <div className="menu-title">Фон страницы</div>
            <div className="choice-grid">
              {BOARD_BACKGROUNDS.filter((name) => !(darkTheme && name === 'dark')).map((name) => (
                <button type="button" key={name} data-bg={name} className={bg === name ? 'sel' : ''} onClick={() => board.setBg(name)}>
                  <b>{darkTheme && name === 'white' ? 'Чистая' : BACKGROUND_TITLES[name]}</b>
                </button>
              ))}
            </div>
            <button type="button" className="wide" onClick={savePng}>
              <Download /> Сохранить картинкой (PNG)
            </button>
            <ConfirmButton className="wide" onConfirm={board.clear}>
              <Trash2 /> Очистить страницу
            </ConfirmButton>
            <ConfirmButton className="wide" ask="Удалить страницу? Нажмите ещё раз" onConfirm={board.deletePage}>
              <Trash2 /> Удалить страницу
            </ConfirmButton>
          </div>
        </MenuButton>
      </div>
      <div className="board-area" ref={areaRef} style={backgroundStyle(bg, size.w, darkTheme)}>
        <canvas ref={inkRef} className="ink" style={{ width: size.w, height: size.h }} />
        <canvas
          ref={liveRef}
          className="ink live"
          style={{ width: size.w, height: size.h, touchAction: 'none' }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const eraser = board.tool === 'eraser';
            // чёрное перо на тёмной доске не видно — рисуем белым
            const color = eraser ? '#000' : board.tool === 'pen' && dark && board.color === BOARD_COLORS[0] ? '#ffffff' : board.color;
            const stroke: Stroke = { t: board.tool, c: color, s: BOARD_SIZES[board.size] ?? 0.005, p: point(e) };
            active.current.set(e.pointerId, stroke);
            if (eraser) eraseLive(stroke);
            else drawLive();
          }}
          onPointerMove={(e) => {
            const stroke = active.current.get(e.pointerId);
            if (!stroke) return;
            stroke.p.push(...point(e));
            if (stroke.t === 'eraser') eraseLive(stroke);
            else drawLive();
          }}
          onPointerUp={(e) => {
            const stroke = active.current.get(e.pointerId);
            if (!stroke) return;
            active.current.delete(e.pointerId);
            board.addStroke(stroke);
            drawLive();
          }}
          onPointerCancel={(e) => {
            active.current.delete(e.pointerId);
            drawLive();
          }}
        />
        {page?.notes.map((note) => (
          <Sticky key={note.id} note={note} width={size.w} height={size.h} />
        ))}
      </div>
      {!full && <div className="grip" onPointerDown={drag('resize')} title="Изменить размер" />}
    </div>
  );
}
