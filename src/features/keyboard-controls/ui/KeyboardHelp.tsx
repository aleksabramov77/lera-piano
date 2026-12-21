import { DIGIT_ROW, keyLabel, LETTER_ROW, MELODY_OFFSET, SILENT_CODES, usePcKeys } from '@/entities/pc-keys';

/** Справка «Как играть с клавиатуры»: схема двух рядов и главные клавиши. */
export function KeyboardHelp() {
  const labels = usePcKeys((s) => s.labels);
  const cell = (code: string, row: 'digits' | 'letters') => {
    const silent = SILENT_CODES.includes(code);
    const plays = MELODY_OFFSET.has(code);
    const kind = silent ? 'silent' : !plays ? 'unused' : row === 'digits' ? 'black' : 'white';
    return (
      <span key={code} className={`kbd kbd-${kind}`} title={silent ? 'здесь у пианино нет чёрной клавиши' : undefined}>
        {keyLabel(code, labels)}
      </span>
    );
  };
  return (
    <div className="kbd-help" data-testid="kbd-help">
      <div className="kbd-rows" aria-hidden="true">
        <div className="kbd-row">{DIGIT_ROW.map((c) => cell(c, 'digits'))}</div>
        <div className="kbd-row kbd-row-shift">{LETTER_ROW.map((c) => cell(c, 'letters'))}</div>
      </div>
      <ul className="kbd-legend">
        <li>
          <span className="kbd kbd-white">Q</span> буквы — белые клавиши, Q — «до»
        </li>
        <li>
          <span className="kbd kbd-black">2</span> цифры над ними — чёрные клавиши
        </li>
        <li>
          <span className="kbd kbd-silent">4</span> серые — здесь у пианино нет чёрной клавиши
        </li>
      </ul>
      <p>Между Ми–Фа и Си–До чёрной клавиши нет, поэтому 4, 8 и − молчат.</p>
      <p>← → — октава, пробел — педаль, Z…M — аккорды (если включён аккомпанемент).</p>
    </div>
  );
}
