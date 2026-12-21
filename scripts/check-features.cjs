// Проверка функций: режим «как ноутбук» (буквы на клавишах, игра с клавиатуры, сдвиг октавы стрелками)
// и режимы падающих нот. Использование: node scripts/check-features.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
const shots = process.env.SHOTS || '.';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('.kb-frame');
  const out = {};
  await page.click('text=⌨ Как ноутбук');
  out.labels = await page.locator('.pckey').count();
  out.firstLabels = await page.locator('.pckey').allTextContents().then((a) => a.slice(0, 5).join(' '));
  await page.keyboard.down('KeyZ');
  out.pressedZ = await page.locator('.key.on').count();
  await page.keyboard.up('KeyZ');
  await page.screenshot({ path: `${shots}/laptop.png` });
  await page.keyboard.press('ArrowRight');
  out.toast = await page.locator('.toast').textContent();
  await page.click('text=🎓 Обучение');
  await page.click('text=⬇ Падающие ноты');
  for (const m of ['🔊 Показ', '✋ Ждать нажатия', '🎹 Играю сам']) {
    await page.click(`text=${m}`);
    out[m] = await page.locator('button.sel', { hasText: m }).count();
  }
  // тестовый MIDI: C4-E4-G4 по четверти + аккорд, темп 100
  const vlq = (n) => (n < 128 ? [n] : [0x80 | (n >> 7), n & 127]);
  const ev = [];
  for (const [i, m] of [60, 64, 67].entries()) ev.push(...vlq(i ? 0 : 0), 0x90, m, 90, ...vlq(480), 0x80, m, 0);
  ev.push(0, 0x90, 60, 80, 0, 0x90, 64, 80, ...vlq(960), 0x80, 60, 0, 0, 0x80, 64, 0);
  const trk = [0, 0xff, 0x51, 3, 0x09, 0x27, 0xc0, ...ev, 0, 0xff, 0x2f, 0];
  const mid = Buffer.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, trk.length, ...trk]);
  await page.setInputFiles('input[type=file]', { name: 'test-song.mid', mimeType: 'audio/midi', buffer: mid });
  await page.waitForFunction(() => { const e = document.querySelector('select[aria-label="Упражнение"]'); return e && e.options[e.selectedIndex].text === 'test-song'; }, null, { timeout: 5000 }).catch(() => {});
  out.midiLesson = await page.$eval('select[aria-label="Упражнение"]', (e) => e.options[e.selectedIndex].text);
  out.midiTempo = await page.locator('.seg .pg').filter({ hasText: /^\d+$/ }).first().textContent();
  await page.click('text=❓ Где взять MIDI');
  out.help = await page.locator('.midi-help a').count();
  await page.click('text=▶ Старт');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${shots}/self-mode.png` });
  await page.click('.app-version');
  out.version = await page.locator('.changelog h3').first().textContent();
  await page.screenshot({ path: `${shots}/changelog.png` });
  await page.click('.changelog .close');
  await page.reload();
  await page.waitForSelector('.kb-frame');
  await page.click('text=🎓 Обучение');
  await page.click('text=⬇ Падающие ноты');
  out.midiAfterReload = await page.$eval('select[aria-label="Упражнение"]', (e) => e.options[e.selectedIndex].text);
  await page.click('text=🔊 Показ');
  await page.selectOption('select[aria-label="Упражнение"]', '2h-c');
  await page.click('text=▶ Старт');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${shots}/two-hands.png` });
  out.twoHands = await page.locator('select[aria-label="Упражнение"] optgroup[label="Аккорды двумя руками"] option').count();
  out.errors = errors;
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  const ok = out.labels === 29 && out.pressedZ === 1 && /До4/.test(out.toast) && out['🎹 Играю сам'] === 1 && out.midiLesson === 'test-song' && out.midiAfterReload === 'test-song' && out.help === 5 && /1\.4\.0/.test(out.version) && out.twoHands === 6 && !errors.length;
  process.exit(ok ? 0 : 1);
})();
