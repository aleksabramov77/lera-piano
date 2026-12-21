// Полоса октав: перетаскивание идёт вместе с мышью, при отпускании нет скачка; ◀ ▶ — на одну клавишу.
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.argv[2]);
  await page.waitForSelector('.kb-frame');
  await page.click('[data-testid=kb-menu]');
  await page.click('.lock');
  for (let i = 0; i < 10; i++) await page.click('button[aria-label="Клавиши больше"]');
  await page.keyboard.press('Escape'); // закрыть меню «Клавиатура»
  const scroll = () => page.evaluate(() => Math.round(parseFloat(document.querySelector('.mm-window').style.left) / (100 / 52)));
  const out = { start: await scroll() };
  await page.click('button[aria-label="Клавиша правее"]');
  out.afterRight = await scroll();
  await page.click('button[aria-label="Клавиша левее"]');
  out.afterLeft = await scroll();
  const mm = await page.locator('.minimap').boundingBox();
  const win = await page.locator('.mm-window').boundingBox();
  const step = mm.width / 52;
  const x0 = win.x + win.width / 2, y = win.y + win.height / 2;
  await page.mouse.move(x0, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x0 + (step * 3 * i) / 10, y);
  out.duringDrag = await scroll();
  await page.mouse.up();
  await page.waitForTimeout(150);
  out.afterRelease = await scroll();
  await page.mouse.click(mm.x + 5, y);
  out.afterTapLeftEdge = await scroll();
  out.errors = errors;
  console.log(JSON.stringify(out));
  await browser.close();
  const ok = out.afterRight === out.start + 1 && out.afterLeft === out.start && out.duringDrag === out.start + 3 && out.afterRelease === out.duringDrag && out.afterTapLeftEdge === 0 && !errors.length;
  process.exit(ok ? 0 : 1);
})();
