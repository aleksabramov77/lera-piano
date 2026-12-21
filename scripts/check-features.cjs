// Проверка функций: режим «как ноутбук» (буквы на клавишах, игра с клавиатуры, сдвиг октавы стрелками),
// пробел-педаль, аккомпанемент, транспонирование, справка по клавиатуре, режимы падающих нот,
// открытие MIDI, встроенная библиотека MIDI, история версий.
// Использование: node scripts/check-features.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
const shots = process.env.SHOTS || '.';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const external = [];
  page.on('request', (r) => !r.url().startsWith(new URL(url).origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && external.push(r.url()));
  await page.goto(url);
  await page.waitForSelector('.kb-frame');
  const out = {};
  const mode = (m) => page.click(`.mode-switch [data-value="${m}"]`);
  const lit = () => page.locator('.key.on').evaluateAll((els) => els.map((e) => Number(e.dataset.midi)).sort((a, b) => a - b).join(','));
  const closeMenus = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(50); };

  // --- «Как ноутбук»: буквы только в зоне мелодии ---
  await page.click('[data-testid=kb-menu]');
  await page.click('[data-testid=laptop-toggle]');
  out.labels = await page.locator('.pckey').count();
  out.firstLabels = await page.locator('.pckey').allTextContents().then((a) => a.slice(0, 5).join(' '));
  out.zone = await page.locator('.pc-zone').count();
  await closeMenus();

  // --- пробел — педаль, пока зажат ---
  const pedalSel = () => page.locator('.pedal-seg button.sel').textContent();
  await page.click('.pedal-seg [data-value="off"]');
  await page.keyboard.down('Space');
  await page.waitForTimeout(100);
  out.pedalHeld = await pedalSel();
  await page.keyboard.down('KeyW');
  await page.keyboard.up('KeyW');
  out.pedalStillHeld = await pedalSel();
  await page.keyboard.up('Space');
  await page.waitForTimeout(100);
  out.pedalReleased = await pedalSel();

  // --- верхний ряд: Q = до, Backspace и \ — последние клавиши зоны, 4 молчит ---
  await page.keyboard.down('KeyQ');
  out.litQ = await lit();
  await page.keyboard.up('KeyQ');
  await page.keyboard.down('Backspace');
  out.litBackspace = await lit();
  await page.keyboard.up('Backspace');
  await page.keyboard.down('Backslash');
  out.litBackslash = await lit();
  await page.keyboard.up('Backslash');
  await page.keyboard.down('Digit4');
  out.litDigit4 = await lit();
  await page.keyboard.up('Digit4');
  // с Ctrl ноты не играют
  await page.keyboard.down('Control');
  await page.keyboard.down('KeyQ');
  out.litCtrlQ = await lit();
  await page.keyboard.up('KeyQ');
  await page.keyboard.up('Control');

  // --- аккомпанемент: выключен — Z молчит; включён — Z = до-мажорное трезвучие октавой ниже ---
  await page.keyboard.down('KeyZ');
  out.litZoff = await lit();
  await page.keyboard.up('KeyZ');
  await page.click('[data-testid=kb-menu]');
  await page.click('[data-testid=accomp-toggle]');
  await closeMenus();
  out.chordButtons = (await page.locator('.chord-key').allTextContents()).join(' | ');
  await page.keyboard.down('KeyZ');
  out.litZon = await lit();
  out.badge = await page.locator('.detect b').textContent();
  await page.keyboard.up('KeyZ');
  out.litZreleased = await lit();
  await page.keyboard.down('KeyM');
  out.litM = await lit();
  await page.keyboard.up('KeyM');
  await page.keyboard.down('KeyA');
  await page.keyboard.down('Comma');
  out.litUnused = await lit();
  await page.keyboard.up('KeyA');
  await page.keyboard.up('Comma');
  // кнопка аккорда на экране
  const cb = await page.locator('.chord-key[data-chord="Am"]').boundingBox();
  await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
  await page.mouse.down();
  out.litTapAm = await lit();
  await page.mouse.up();
  // тональность ля минор: Z = Am
  await page.click('[data-testid=accomp-key]');
  await page.click('[data-testid=accomp-key-panel] [data-key="Am"]');
  out.minorButtons = (await page.locator('.chord-key').allTextContents()).join(' | ');
  await page.click('[data-testid=accomp-key]');
  await page.click('[data-testid=accomp-key-panel] [data-key="C"]');
  await page.screenshot({ path: `${shots}/laptop.png` });
  // потеря фокуса окном отпускает всё
  await page.keyboard.down('KeyZ');
  await page.keyboard.down('KeyQ');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  out.litAfterBlur = await lit();
  await page.keyboard.up('KeyZ');
  await page.keyboard.up('KeyQ');

  // --- справка «Как играть с клавиатуры» ---
  await page.click('[data-testid=kb-menu]');
  await page.click('[data-testid=kbd-help-open]');
  out.helpSilent = (await page.locator('.dialog-help .kbd-rows .kbd-silent').allTextContents()).join(' ');
  out.helpText = await page.locator('.dialog-help .kbd-help').textContent();
  await page.screenshot({ path: `${shots}/kbd-help.png` });
  await page.click('.dialog-help .dialog-close');
  await closeMenus();

  // --- транспонирование: +2 → Q звучит как «ре», загорается клавиша «ре» ---
  await page.click('[data-testid=settings-open]');
  await page.click('button[aria-label="Транспонировать выше"]');
  await page.click('button[aria-label="Транспонировать выше"]');
  out.transpose = await page.locator('[data-testid=transpose]').textContent();
  await page.click('[data-testid=settings] .dialog-close');
  await page.keyboard.down('KeyQ');
  out.litQTransposed = await lit();
  await page.keyboard.up('KeyQ');
  await page.click('[data-testid=settings-open]');
  await page.click('button[aria-label="Транспонировать ниже"]');
  await page.click('button[aria-label="Транспонировать ниже"]');
  await page.click('[data-testid=settings] .dialog-close');

  // --- ← → сдвигают зону на октаву ---
  await page.keyboard.press('ArrowRight');
  out.toast = await page.locator('.toast').textContent();
  await page.keyboard.press('ArrowLeft');
  await page.click('[data-testid=kb-menu]');
  await page.click('[data-testid=accomp-toggle]');
  await closeMenus();

  // --- клавиатура не меняет размер и место при смене режима ---
  const kbRect = () => page.evaluate(() => { const r = document.querySelector('.kb-keys').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), Math.round(r.width)].join(','); });
  await mode('play');
  const rects = [await kbRect()];
  for (const m of ['hints', 'chords', 'songs', 'play', 'songs']) { await mode(m); await page.waitForTimeout(150); rects.push(await kbRect()); }
  out.kbRects = rects.join(' ');
  out.kbStable = new Set(rects).size === 1;
  const kbState = () => page.evaluate(() => [document.querySelector('.key.white').style.width, document.querySelector('.mm-window').style.left].join('|'));
  const kbBefore = await kbState();
  for (const m of ['hints', 'chords', 'songs', 'chords', 'songs']) await mode(m);
  out.kbSame = kbBefore === (await kbState());

  // --- три режима падающих нот ---
  for (const m of ['demo', 'wait', 'self']) {
    await page.click(`.play-mode [data-value="${m}"]`);
    out[m] = await page.locator(`.play-mode button.sel[data-value="${m}"]`).count();
  }

  // --- свой MIDI: C4-E4-G4 по четверти + аккорд, темп 100 ---
  const vlq = (n) => (n < 128 ? [n] : [0x80 | (n >> 7), n & 127]);
  const ev = [];
  for (const [i, m] of [60, 64, 67].entries()) ev.push(...vlq(i ? 0 : 0), 0x90, m, 90, ...vlq(480), 0x80, m, 0);
  ev.push(0, 0x90, 60, 80, 0, 0x90, 64, 80, ...vlq(960), 0x80, 60, 0, 0, 0x80, 64, 0);
  const trk = [0, 0xff, 0x51, 3, 0x09, 0x27, 0xc0, ...ev, 0, 0xff, 0x2f, 0];
  const mid = Buffer.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, trk.length, ...trk]);
  const songTitle = () => page.locator('[data-testid=song-title]').textContent();
  await page.setInputFiles('input[type=file]', { name: 'test-song.mid', mimeType: 'audio/midi', buffer: mid });
  await page.waitForFunction(() => document.querySelector('[data-testid=song-title]')?.textContent === 'test-song', null, { timeout: 5000 }).catch(() => {});
  out.midiLesson = await songTitle();
  out.midiTempo = await page.locator('[data-testid=tempo]').textContent();

  // --- окно «Мелодии»: справка «Где взять MIDI», разделы ---
  await page.click('[data-testid=song-button]');
  await page.click('[data-testid=library] [data-value="help"]');
  out.help = await page.locator('.midi-help a').count();
  await page.click('[data-testid=library] [data-value="list"]');
  await page.click('[data-testid=library] [data-group="Аккорды двумя руками"]');
  out.twoHands = await page.locator('.library-list .library-item').count();
  await page.click('[data-testid=library] [data-group="Классика целиком"]');
  out.libraryPieces = await page.locator('.library-list .library-item').count();
  await page.screenshot({ path: `${shots}/library.png` });
  await page.click('[data-testid=library] .dialog-close');
  await page.click('[data-testid=start]');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${shots}/self-mode.png` });

  // --- версия и история изменений ---
  await page.click('.app-version');
  out.version = await page.locator('.changelog h3').first().textContent();
  await page.screenshot({ path: `${shots}/changelog.png` });
  await page.click('.changelog .close');

  // --- после перезагрузки выбранная мелодия и режим на месте ---
  await page.reload();
  await page.waitForSelector('.kb-frame');
  await page.waitForSelector('[data-testid=song-title]');
  out.midiAfterReload = await songTitle();

  const pick = async (group, id) => {
    await page.click('[data-testid=song-button]');
    await page.click(`[data-testid=library] [data-group="${group}"]`);
    await page.click(`[data-testid=library] [data-lesson-id="${id}"]`);
  };
  await page.click('.play-mode [data-value="demo"]');
  await pick('Аккорды двумя руками', '2h-c');
  await page.click('[data-testid=start]');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${shots}/two-hands.png` });
  out.twoHandLabels = (await page.locator('.key .sticker').allTextContents()).join(' ');
  await page.click('.play-mode [data-value="wait"]');
  await pick('Классика', 'ode');
  await page.click('[data-testid=start]');
  await page.waitForTimeout(2500);
  out.odeLabels = (await page.locator('.key .sticker').allTextContents()).join(' ');
  await page.screenshot({ path: `${shots}/fingers.png` });

  // --- встроенная библиотека MIDI: пьеса загружается и играет двумя руками ---
  await page.click('.play-mode [data-value="demo"]');
  await pick('Классика целиком', 'midi-lib-satie-gymnopedie-1');
  await page.waitForFunction(() => /Гимнопедия/.test(document.querySelector('[data-testid=song-title]')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {});
  out.libraryLesson = await songTitle();
  await page.click('[data-testid=start]');
  await page.waitForTimeout(5500);
  out.libraryLabels = (await page.locator('.key .sticker').allTextContents()).join(' ');
  await page.screenshot({ path: `${shots}/midi-library.png` });
  await page.click('[data-testid=start]');

  // --- авторы и лицензии в «О программе» ---
  await page.click('[data-testid=settings-open]');
  await page.click('[data-testid=about] summary');
  out.credits = await page.locator('.credits li').count();
  await page.screenshot({ path: `${shots}/settings.png` });

  out.external = external;
  out.errors = errors;
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  const checks = {
    pedal: out.pedalHeld === 'Макс' && out.pedalStillHeld === 'Макс' && out.pedalReleased === 'Выкл',
    kb: out.kbSame && out.kbStable,
    labels: out.labels === 22 && out.zone === 1 && /^Q 2 W 3 E$/.test(out.firstLabels),
    melody: out.litQ === '60' && out.litBackspace === '80' && out.litBackslash === '81' && out.litDigit4 === '' && out.litCtrlQ === '',
    accompOff: out.litZoff === '',
    accompOn: out.litZon === '48,52,55' && out.badge === 'C' && out.litZreleased === '' && out.litM === '43,47,50,53' && out.litUnused === '',
    accompStrip: /Z\s*I\s*C/.test(out.chordButtons) && /M\s*V7\s*G7/.test(out.chordButtons) && out.litTapAm === '45,48,52' && /Z\s*i\s*Am/.test(out.minorButtons) && /V7\s*E7/.test(out.minorButtons),
    blur: out.litAfterBlur === '',
    help: out.helpSilent === '4 8 −' && /4, 8 и − молчат/.test(out.helpText) && /Z…M — аккорды/.test(out.helpText),
    transpose: out.transpose === '+2' && out.litQTransposed === '62',
    octave: /До5/.test(out.toast),
    modes: out.demo === 1 && out.wait === 1 && out.self === 1,
    midi: out.midiLesson === 'test-song' && out.midiTempo === '100' && out.midiAfterReload === 'test-song' && out.help === 5,
    lessons: out.twoHands === 6 && /R3/.test(out.odeLabels) && /L5/.test(out.twoHandLabels),
    library: out.libraryPieces >= 8 && /Гимнопедия/.test(out.libraryLesson) && /L\d/.test(out.libraryLabels) && out.credits === out.libraryPieces,
    version: /1\.7\.0/.test(out.version),
    offline: external.length === 0,
    errors: !errors.length,
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
  console.log(failed.length ? `FAILED: ${failed.join(', ')}` : 'OK');
  process.exit(failed.length ? 1 : 0);
})();
