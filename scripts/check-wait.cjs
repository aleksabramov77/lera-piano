// Проверка режима «Ждать нажатия» на «Для Элизы»: клавиши нажимаются по одной (как мышью),
// бас за краем видимой клавиатуры не останавливает ноты. Раньше ноты замирали на «ля» (A4 + бас A2).
// Использование: node scripts/check-wait.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('.kb-frame');
  await page.click('.mode-switch [data-value="songs"]');
  await page.click('[data-testid=song-button]');
  await page.click('[data-testid=library] [data-group="Классика целиком"]');
  await page.click('[data-testid=library] [data-lesson-id="midi-lib-beethoven-fur-elise"]');
  await page.click('.play-mode [data-value="wait"]');
  await page.click('[data-testid=start]');
  await page.waitForTimeout(3000);
  const seq = [];
  for (let i = 0; i < 16; i++) {
    const now = await page.locator('.key.ring').evaluateAll((els) => els.map((e) => Number(e.dataset.midi)));
    seq.push(now.join('+'));
    for (const midi of now) {
      const box = await page.locator(`.key[data-midi="${midi}"]`).boundingBox();
      if (!box || box.x < 0 || box.x + box.width > 1512) continue;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.85);
      await page.mouse.down();
      await page.waitForTimeout(60);
      await page.mouse.up();
    }
    await page.waitForTimeout(450);
  }
  // после «ля» (69) ноты должны пойти дальше: до (60), ми (64) и т. д.
  const afterA = seq.slice(seq.findIndex((s) => s.split('+').includes('69')));
  const moved = new Set(afterA).size >= 4;
  console.log(JSON.stringify({ seq: seq.join(' | '), moved, errors }, null, 1));
  await browser.close();
  process.exit(moved && errors.length === 0 ? 0 : 1);
})();
