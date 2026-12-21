// Все настройки переживают перезагрузку страницы: меняем многое, перезагружаем, сравниваем.
// Использование: node scripts/check-persist.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
const shots = process.env.SHOTS || '.';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('.kb-frame');
  const mode = (m) => page.click(`.mode-switch [data-value="${m}"]`);
  const esc = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(60); };
  const text = (sel) => page.locator(sel).first().textContent();
  const attr = (sel, name) => page.locator(sel).first().getAttribute(name);

  /** Читает с экрана всё, что учитель мог настроить. Возвращает экран в исходный режим. */
  const snapshot = async () => {
    const s = {};
    s.mode = await attr('.mode-switch button.sel', 'data-value');
    s.pedal = await text('.pedal-seg button.sel');
    s.volume = (await text('[data-testid=volume]')).trim();
    s.keyboard = await page.evaluate(() => {
      const f = document.querySelector('.kb-frame').getBoundingClientRect();
      return {
        frame: [f.left, f.top, f.width, f.height].map(Math.round).join(','),
        keyWidth: document.querySelector('.key.white').style.width,
        scroll: document.querySelector('.mm-window').style.left,
        unlocked: document.querySelector('.kb-frame').classList.contains('unlocked'),
        firstName: document.querySelector('.key.white .kname')?.textContent ?? '',
        pcLabels: [...document.querySelectorAll('.pckey')].slice(0, 3).map((e) => e.textContent).join(' '),
        zoneLeft: document.querySelector('.pc-zone')?.style.left ?? '',
        hinted: [...document.querySelectorAll('.key .sticker')].map((e) => e.closest('.key').dataset.midi + ':' + e.textContent).join(' '),
        accompKey: document.querySelector('.chord-strip-key')?.textContent ?? 'нет',
        firstChord: document.querySelector('.chord-key')?.textContent ?? 'нет',
      };
    });

    await mode('hints');
    s.hints = {
      tool: await attr('.modebar .seg button.sel', 'data-value'),
      color: await attr('.modebar .dot.sel', 'aria-label'),
      sticker: await attr('.sticker-chips .chip.sel', 'data-sticker').catch(() => null),
      stickers: await page.locator('.sticker-chips .chip[data-sticker]').count(),
    };
    await page.click('[data-testid=scale-menu]');
    s.hints.scaleRoot = await attr('[data-testid=scale-menu-panel] .chip.sel', 'data-root');
    await esc();
    await page.click('[data-testid=sets-menu]');
    s.hints.sets = (await page.locator('[data-testid=sets-menu-panel] [data-set]').allTextContents()).join('|');
    await esc();
    // доска: скрыта? во весь экран? инструменты, страницы, фон
    s.boardOpen = (await page.locator('.board').count()) > 0;
    if (!s.boardOpen) await page.click('[data-testid=board-toggle]');
    s.board = await page.evaluate(() => {
      const b = document.querySelector('.board').getBoundingClientRect();
      const area = document.querySelector('.board-area');
      return {
        rect: [b.left, b.top, b.width, b.height].map(Math.round).join(','),
        tool: document.querySelector('.board-tools .seg button.sel')?.dataset.value,
        color: document.querySelector('.board-tools .dots .dot.sel:not(.size)')?.getAttribute('aria-label'),
        size: document.querySelector('.board-tools .dot.size.sel')?.getAttribute('aria-label'),
        pages: document.querySelector('.pager .pg').textContent,
        grid: getComputedStyle(area).backgroundImage !== 'none',
        notes: [...document.querySelectorAll('.sticky textarea')].map((t) => t.value).join('|'),
      };
    });
    if (!s.boardOpen) await page.click('[data-testid=board-toggle]');

    await mode('chords');
    s.chord = (await text('[data-testid=chord-menu]')).trim();
    await page.click('[data-testid=chord-menu]');
    s.inversion = await attr('[data-testid=chord-menu-panel] .seg button.sel', 'data-value');
    await esc();
    s.fingers = await attr('[data-testid=fingers-toggle]', 'aria-pressed');
    await page.click('[data-testid=learn-more]');
    s.autoFit = await page.locator('[data-testid=autofit] input').isChecked();
    await esc();

    await mode('songs');
    await page.waitForFunction(() => !/Загрузка/.test(document.querySelector('[data-testid=song-title]')?.textContent ?? 'Загрузка'), null, { timeout: 5000 }).catch(() => {});
    s.song = await text('[data-testid=song-title]');
    s.tempo = await text('[data-testid=tempo]');
    s.playMode = await attr('.play-mode button.sel', 'data-value');
    s.loop = await attr('[data-testid=loop-toggle]', 'aria-pressed');
    await page.click('[data-testid=song-button]');
    s.libraryGroup = await attr('[data-testid=library] .library-groups button.sel', 'data-group');
    s.mine = (await page.locator('[data-testid=library] [data-group="Мои мелодии"] small').textContent()) ?? '';
    await page.click('[data-testid=library] [data-value="custom"]');
    s.draft = await page.locator('.custom-form textarea').inputValue();
    await page.click('[data-testid=library] .dialog-close');

    await page.click('[data-testid=settings-open]');
    s.settings = {
      velocity: await page.locator('[data-testid=velocity]').inputValue(),
      transpose: await text('[data-testid=transpose]'),
      midi: await page.locator('[data-testid=settings] .switch input').nth(1).isChecked(),
      hall: await attr('[data-testid=settings] .hall-seg button.sel', 'data-value'),
      theme: await attr('[data-testid=settings] .theme-seg button.sel', 'data-value'),
      // тема не только выбрана в настройках, но и применена к странице
      themeApplied: await page.evaluate(() => `${document.documentElement.dataset.theme} ${getComputedStyle(document.body).backgroundColor}`),
    };
    await page.click('[data-testid=settings] summary:has-text("Размер для руки")');
    s.settings.diag = await page.locator('[data-testid=screen-diag]').inputValue();
    await page.click('[data-testid=settings] summary:has-text("Размер для руки")');
    await page.click('[data-testid=settings] .dialog-close');

    await mode(s.mode);
    return s;
  };

  const defaults = await snapshot();

  // ---------- меняем настройки ----------
  // педаль и громкость
  await page.click('.pedal-seg [data-value="half"]');
  await page.click('[data-testid=volume]');
  await page.locator('[data-testid=volume-panel] input').focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
  await esc();
  // клавиатура: замок снят, крупнее, выше, сдвиг, подписи C D E + октава, ноутбук, аккомпанемент, Й Ц У
  await page.click('[data-testid=kb-menu]');
  await page.click('.lock');
  for (let i = 0; i < 3; i++) await page.click('button[aria-label="Клавиши больше"]');
  await page.click('button[aria-label="Клавиатура выше"]');
  await page.click('[data-testid=kb-menu-panel] .seg [data-value="en"]');
  await page.click('[data-testid=kb-menu-panel] .switch:has-text("Номер октавы")');
  await page.click('[data-testid=laptop-toggle]');
  await page.click('[data-testid=accomp-toggle]');
  await page.click('[data-testid=kb-menu-panel] .seg [data-value="cyr"]');
  await esc();
  await page.keyboard.press('ArrowLeft'); // зона мелодии на октаву ниже
  await page.click('button[aria-label="Клавиша правее"]');
  await page.click('button[aria-label="Клавиша правее"]');
  await page.click('[data-testid=accomp-key]');
  await page.click('[data-testid=accomp-key-panel] [data-key="G"]');
  // подсказки: наклейка ★ зелёным, своя наклейка, гамма от соль, набор
  await mode('hints');
  await page.click('.modebar .seg [data-value="sticker"]');
  await page.click('.modebar .dot[aria-label="Цвет #69db7c"]');
  await page.click('[data-testid=stickers-menu]');
  await page.fill('[data-testid=stickers-menu-panel] input', 'до');
  await page.keyboard.press('Enter');
  await esc();
  await page.click('.sticker-chips [data-sticker="★"]');
  const keys = await page.locator('.kb-keys').boundingBox();
  await page.mouse.click(keys.x + keys.width * 0.5, keys.y + keys.height * 0.9);
  await page.click('[data-testid=scale-menu]');
  await page.click('[data-testid=scale-menu-panel] [data-root="7"]');
  await esc();
  await page.click('[data-testid=sets-menu]');
  await page.fill('[data-testid=sets-menu-panel] input', 'Урок 1');
  await page.click('[data-testid=sets-menu-panel] button:has-text("Сохранить")');
  await esc();
  // доска: маркер, красный, толстый, клетка, вторая страница, заметка, во весь экран, потом скрыта
  await page.click('.board-tools .seg [data-value="marker"]');
  await page.click('.board-tools .dot[aria-label="Цвет #e03131"]');
  await page.click('.board-tools .dot[aria-label="Толщина 3"]');
  await page.click('button[aria-label="Новая страница"]');
  await page.click('[data-testid=board-more]');
  await page.click('[data-testid=board-more-panel] [data-bg="grid"]');
  await esc();
  await page.click('[data-testid=board-note]');
  await page.fill('.sticky textarea', 'Домашнее задание');
  await page.click('[data-testid=board-full]');
  await page.click('[data-testid=board-hide]');
  // аккорды: ми минор, первое обращение, пальцы выключены
  await mode('chords');
  await page.click('[data-testid=chord-menu]');
  await page.click('[data-testid=chord-menu-panel] [data-root="4"]');
  await page.click('[data-testid=chord-menu-panel] [data-type="min"]');
  await page.click('[data-testid=chord-menu-panel] .seg [data-value="1"]');
  await esc();
  await page.click('[data-testid=fingers-toggle]');
  // мелодии: пьеса из библиотеки MIDI, темп, режим «играю сам», повтор, черновик своей мелодии
  await mode('songs');
  await page.click('[data-testid=song-button]');
  await page.click('[data-testid=library] [data-value="custom"]');
  await page.fill('.custom-form textarea', 'C4:1 D4:1');
  await page.click('.custom-form button.primary');
  await page.click('[data-testid=song-button]');
  await page.click('[data-testid=library] [data-value="custom"]');
  await page.fill('.custom-form textarea', 'E4:1 F4:1 G4:2');
  await page.click('[data-testid=library] [data-value="list"]');
  await page.click('[data-testid=library] [data-group="Классика целиком"]');
  await page.click('[data-testid=library] [data-lesson-id="midi-lib-debussy-clair-de-lune"]');
  await page.waitForFunction(() => /Лунный свет/.test(document.querySelector('[data-testid=song-title]')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {});
  await page.click('button[aria-label="Медленнее"]');
  await page.click('button[aria-label="Медленнее"]');
  await page.click('.play-mode [data-value="self"]');
  await page.click('[data-testid=loop-toggle]');
  // настройки: громкость нажатия, MIDI-клавиатура выкл, зал большой, светлая тема, транспонирование, диагональ
  await page.click('[data-testid=settings-open]');
  await page.locator('[data-testid=velocity]').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await page.click('[data-testid=settings] .switch:has-text("MIDI-клавиатуру")');
  await page.click('[data-testid=settings] .hall-seg [data-value="large"]');
  await page.click('[data-testid=settings] .theme-seg [data-value="light"]');
  await page.click('button[aria-label="Транспонировать ниже"]');
  await page.click('[data-testid=settings] summary:has-text("Размер для руки")');
  await page.fill('[data-testid=screen-diag]', '75');
  await page.click('[data-testid=settings] summary:has-text("Размер для руки")');
  await page.click('[data-testid=settings] .dialog-close');
  // «Подгонять размер» — в самом конце: он сам меняет размер клавиш
  await page.click('[data-testid=learn-more]');
  await page.click('[data-testid=autofit]');
  await esc();
  await page.waitForTimeout(200);

  const before = await snapshot();
  await page.screenshot({ path: `${shots}/persist-before.png` });
  await page.reload();
  await page.waitForSelector('.kb-frame');
  await page.waitForTimeout(300);
  const after = await snapshot();
  await page.screenshot({ path: `${shots}/persist-after.png` });

  // какие настройки не изменились относительно умолчаний (значит, тест их не проверил) и какие потерялись
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
  const d = Object.fromEntries(flat(defaults));
  const b = Object.fromEntries(flat(before));
  const a = Object.fromEntries(flat(after));
  const unchanged = Object.keys(b).filter((k) => b[k] === d[k]);
  const lost = Object.keys(b).filter((k) => b[k] !== a[k]).map((k) => `${k}: «${b[k]}» → «${a[k]}»`);
  console.log(JSON.stringify({ before, changedSettings: Object.keys(b).length - unchanged.length, notChanged: unchanged, lost, errors }, null, 1));
  await browser.close();
  // board.rect в умолчаниях и до перезагрузки разный (во весь экран); notChanged допустим только для того, что и не должно меняться
  const allowedSame = new Set(['hints.stickers']);
  const untested = unchanged.filter((k) => !allowedSame.has(k));
  const ok = lost.length === 0 && untested.length === 0 && !errors.length;
  console.log(ok ? 'OK' : `FAILED: lost=${lost.length} untested=${untested.join(',')}`);
  process.exit(ok ? 0 : 1);
})();
