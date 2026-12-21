import { Eraser, FolderOpen, Highlighter, Piano, Plus, RotateCcw, Rows3, Save, Tag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_STICKERS, HINT_COLORS, type HintTool, useHints } from '@/entities/hint';
import { useSettings } from '@/entities/settings';
import { FIRST_MIDI, LAST_MIDI, pitchClass, pitchName } from '@/shared/lib/music';
import { ConfirmButton, MenuButton, Segmented, showToast } from '@/shared/ui';

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];

/** Панель режима «Подсказки»: что ставить на клавиши, цвета, наклейки, гаммы и сохранённые наборы. */
export function HintsBar() {
  const h = useHints();
  const names = useSettings((s) => s.names);
  const [custom, setCustom] = useState('');
  const [setName, setSetName] = useState('');
  const style = names === 'off' ? 'ru' : names;

  const addSticker = () => {
    const text = custom.trim().slice(0, 4);
    if (!text) return;
    if (!h.stickers.includes(text)) h.setStickers([...h.stickers, text]);
    h.set({ sticker: text, tool: 'sticker' });
    setCustom('');
  };
  const paintScale = (minor: boolean) => {
    const classes = new Set((minor ? MINOR_STEPS : MAJOR_STEPS).map((step) => pitchClass(h.scaleRoot + step)));
    const hints = { ...h.hints };
    for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
      if (classes.has(pitchClass(midi))) hints[midi] = { ...hints[midi], color: pitchClass(midi) === h.scaleRoot ? '#ff8787' : h.color };
    }
    h.setHints(hints);
  };

  return (
    <>
      <Segmented<HintTool>
        label="Что делать с клавишей"
        compact
        value={h.tool}
        onChange={(tool) => h.set({ tool })}
        options={[
          { value: 'highlight', label: 'Подсветка', icon: <Highlighter />, title: 'Нажатие на клавишу красит её выбранным цветом' },
          { value: 'sticker', label: 'Наклейка', icon: <Tag />, title: 'Нажатие на клавишу ставит наклейку' },
          { value: 'erase', label: 'Стереть', icon: <Eraser />, title: 'Нажатие на клавишу убирает подсказку' },
          { value: 'play', label: 'Только играть', icon: <Piano />, title: 'Только играть: подсказки не меняются' },
        ]}
      />
      <div className="dots" role="group" aria-label="Цвет подсветки">
        {HINT_COLORS.map((color) => (
          <button
            type="button"
            key={color}
            className={`dot ${h.color === color ? 'sel' : ''}`}
            style={{ background: color }}
            aria-label={`Цвет ${color}`}
            onClick={() => h.set({ color, tool: h.tool === 'sticker' ? 'sticker' : 'highlight' })}
          />
        ))}
      </div>
      {h.tool === 'sticker' && (
        <div className="chips sticker-chips">
          {h.stickers.map((sticker) => (
            <button
              type="button"
              key={sticker}
              data-sticker={sticker}
              className={`chip ${h.sticker === sticker ? 'sel' : ''}`}
              onClick={() => h.set({ sticker, tool: 'sticker' })}
            >
              {sticker}
            </button>
          ))}
          <MenuButton icon={<Plus />} title="Свои наклейки" testId="stickers-menu">
            <div className="menu">
              <div className="menu-row">
                <input
                  className="txt"
                  value={custom}
                  maxLength={4}
                  placeholder="Своя, до 4 знаков"
                  aria-label="Своя наклейка"
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSticker()}
                />
                <button type="button" onClick={addSticker}>
                  <Plus /> Добавить
                </button>
              </div>
              <div className="menu-title">Убрать наклейку из набора</div>
              <div className="chips">
                {h.stickers.map((sticker) => (
                  <button
                    type="button"
                    key={sticker}
                    className="chip"
                    aria-label={`Удалить наклейку ${sticker}`}
                    onClick={() => h.setStickers(h.stickers.filter((x) => x !== sticker))}
                  >
                    {sticker} <X className="chip-x" />
                  </button>
                ))}
              </div>
              <button type="button" className="wide" onClick={() => h.setStickers(DEFAULT_STICKERS)}>
                <RotateCcw /> Вернуть стандартные
              </button>
            </div>
          </MenuButton>
        </div>
      )}
      <span className="bar-spacer" />
      <MenuButton icon={<Rows3 />} label="Гамма" title="Подсветить гамму" testId="scale-menu" collapseLabel>
        <div className="menu">
          <div className="menu-title">Тоника</div>
          <div className="chips">
            {Array.from({ length: 12 }, (_, pc) => (
              <button
                type="button"
                // biome-ignore lint/suspicious/noArrayIndexKey: двенадцать нот по порядку
                key={pc}
                data-root={pc}
                className={`chip ${h.scaleRoot === pc ? 'sel' : ''}`}
                onClick={() => h.set({ scaleRoot: pc })}
              >
                {pitchName(pc, style)}
              </button>
            ))}
          </div>
          <div className="menu-row">
            <button type="button" className="grow" onClick={() => paintScale(false)}>
              Гамма мажор
            </button>
            <button type="button" className="grow" onClick={() => paintScale(true)}>
              Гамма минор
            </button>
          </div>
          <p className="hint">Ноты гаммы красятся выбранным цветом, тоника — красным.</p>
        </div>
      </MenuButton>
      <MenuButton icon={<FolderOpen />} label="Наборы" title="Сохранённые наборы подсказок" testId="sets-menu" collapseLabel>
        <div className="menu">
          <div className="menu-row">
            <input
              className="txt"
              value={setName}
              placeholder="Название набора"
              aria-label="Название набора"
              onChange={(e) => setSetName(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                const name = setName.trim();
                if (!name) return showToast('Введите название набора');
                h.saveSet(name);
                setSetName('');
                showToast(`Набор «${name}» сохранён`);
              }}
            >
              <Save /> Сохранить
            </button>
          </div>
          {h.savedSets.length === 0 && <p className="hint">Сохраните расставленные подсказки, чтобы вернуть их на следующем уроке.</p>}
          {h.savedSets.map((set) => (
            <div className="menu-row" key={set.name}>
              <button type="button" className="grow left" data-set={set.name} onClick={() => h.setHints(set.hints)}>
                <FolderOpen /> {set.name}
              </button>
              <ConfirmButton
                className="icon-btn"
                ask="Удалить?"
                aria-label={`Удалить набор ${set.name}`}
                onConfirm={() => h.deleteSet(set.name)}
              >
                <Trash2 />
              </ConfirmButton>
            </div>
          ))}
        </div>
      </MenuButton>
      <ConfirmButton onConfirm={() => h.setHints({})} ask="Стереть все?" aria-label="Очистить все подсказки">
        <Trash2 />
        <span className="lbl">Очистить</span>
      </ConfirmButton>
    </>
  );
}
