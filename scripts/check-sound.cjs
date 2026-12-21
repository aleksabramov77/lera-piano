// Проверка звука: нажатие клавиши с включённым залом не даёт ошибок в консоли, первая нота звучит сразу,
// зал добавляет «хвост» после отпускания, бас слышен левее, верх — правее, а громкие аккорды с педалью
// не выходят за пределы громкости (не хрипят). Звук снимается перед самым выходом на колонки.
// Использование: node scripts/check-sound.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  // «Щуп»: всё, что приложение подаёт на выход, параллельно идёт в два анализатора (левый и правый канал).
  await page.addInitScript(() => {
    const tap = { ready: false, peak: 0, l: 0, r: 0, first: 0, down: 0, levels: [] };
    window.__tap = tap;
    window.addEventListener('keydown', () => { if (!tap.down) tap.down = performance.now(); }, true);
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...rest) {
      const out = connect.call(this, dest, ...rest);
      if (dest instanceof AudioDestinationNode && !tap.ready) {
        tap.ready = true;
        const ctx = this.context;
        const split = ctx.createChannelSplitter(2);
        connect.call(this, split);
        const analysers = [0, 1].map((channel) => {
          const a = ctx.createAnalyser();
          a.fftSize = 1024;
          connect.call(split, a, channel);
          return a;
        });
        const buf = new Float32Array(1024);
        setInterval(() => {
          let level = 0;
          analysers.forEach((a, channel) => {
            a.getFloatTimeDomainData(buf);
            let energy = 0;
            for (const v of buf) {
              tap.peak = Math.max(tap.peak, Math.abs(v));
              energy += v * v;
            }
            tap[channel ? 'r' : 'l'] += energy;
            level += energy;
          });
          tap.level = Math.sqrt(level / 2048);
          if (!tap.first && tap.level > 1e-4) tap.first = performance.now();
        }, 10);
      }
      return out;
    };
  });
  // ждём, пока скачаются записи рояля: на живом сайте через интернет это дольше 1 с
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('.kb-frame');
  await page.waitForTimeout(1200); // и раскодируются
  const reset = () => page.evaluate(() => Object.assign(window.__tap, { peak: 0, l: 0, r: 0 }));
  const read = () => page.evaluate(() => ({ peak: window.__tap.peak, l: window.__tap.l, r: window.__tap.r, level: window.__tap.level }));
  const setHall = async (hall) => {
    await page.click('[data-testid=volume]');
    await page.click(`[data-testid=volume-panel] .hall-seg [data-value="${hall}"]`);
    await page.keyboard.press('Escape');
  };
  const silence = () => page.waitForFunction(() => window.__tap.level < 1e-4, null, { timeout: 15000 }).catch(() => {});
  const out = {};

  // --- первая нота: зал «малый» по умолчанию, звук появляется сразу ---
  out.hallDefault = await page.evaluate(() => JSON.parse(localStorage.getItem('lera-piano:settings') ?? '{}').state?.hall ?? 'small');
  await page.keyboard.down('KeyQ');
  await page.waitForFunction(() => window.__tap.first > 0, null, { timeout: 5000 }).catch(() => {});
  out.firstNoteMs = await page.evaluate(() => Math.round(window.__tap.first - window.__tap.down));
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyQ');
  out.single = await read();
  await silence();

  // --- хвост зала: через 0,9 с после короткой ноты с залом слышно, без зала — тишина ---
  const tail = async (hall) => {
    await setHall(hall);
    await silence();
    await page.keyboard.down('KeyT');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyT');
    await page.waitForTimeout(900);
    return (await read()).level;
  };
  out.tailOff = await tail('off');
  out.tailLarge = await tail('large');
  await silence();

  // --- стерео: бас левее, верх правее (зал выключен, чтобы мерить прямой звук) ---
  await setHall('off');
  const balance = async (times, key) => {
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
    await page.waitForTimeout(300);
    await silence();
    await reset();
    await page.keyboard.down('KeyQ');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyQ');
    const t = await read();
    await silence();
    return t.l / (t.l + t.r);
  };
  out.leftShareBass = await balance(3, 'ArrowLeft'); // До1
  out.leftShareTreble = await balance(6, 'ArrowRight'); // До7
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft'); // обратно к До4

  // --- громкие аккорды с педалью и большим залом: звук не выходит за пределы ---
  await setHall('large');
  await page.click('[data-testid=settings-open]');
  await page.locator('[data-testid=velocity]').focus();
  await page.keyboard.press('End');
  await page.click('[data-testid=settings] .dialog-close');
  await page.click('[data-testid=volume]');
  await page.locator('[data-testid=volume-panel] input').focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Escape');
  await page.click('.pedal-seg [data-value="full"]');
  await reset();
  const chord = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];
  for (let round = 0; round < 4; round++) {
    for (const key of chord) await page.keyboard.down(key);
    await page.waitForTimeout(350);
    for (const key of chord) await page.keyboard.up(key);
    await page.keyboard.press(round % 2 ? 'ArrowRight' : 'ArrowLeft');
  }
  await page.waitForTimeout(500);
  out.loud = await read();
  await page.click('.pedal-seg [data-value="off"]');

  out.errors = errors;
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  const checks = {
    hallDefault: out.hallDefault === 'small',
    // первая нота включает звук в браузере: в headless без звуковой карты на нагруженной машине это до ~0,5 с,
    // в обычном браузере быстрее; следующие ноты — 13–16 мс
    firstNote: out.firstNoteMs >= 0 && out.firstNoteMs < 800,
    audible: out.single.peak > 0.02,
    hallTail: out.tailLarge > 0.0005 && out.tailLarge > out.tailOff * 5,
    stereo: out.leftShareBass > 0.53 && out.leftShareTreble < 0.47,
    noClipping: out.loud.peak > 0.2 && out.loud.peak < 0.999,
    errors: errors.length === 0,
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
  console.log(failed.length ? `FAILED: ${failed.join(', ')}` : 'OK');
  process.exit(failed.length ? 1 : 0);
})();
