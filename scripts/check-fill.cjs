// Клавиши заполняют рамку без пустых полос при любом масштабе; «Вписать» — вся ширина экрана.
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
  const gaps = [];
  const gap = () => page.evaluate(() => { const f = document.querySelector('.kb-frame').getBoundingClientRect(), k = document.querySelector('.kb-keys').getBoundingClientRect(); return Math.round(Math.abs(f.width - k.width)); });
  for (let i = 0; i < 6; i++) { await page.click('button[aria-label="Клавиши меньше"]'); gaps.push(await gap()); }
  for (let i = 0; i < 40; i++) { await page.click('button[aria-label="Клавиши больше"]'); gaps.push(await gap()); }
  const shown = await page.locator('.key.white').evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; }).length);
  const centerKey = () => page.evaluate(() => { const f = document.querySelector('.kb-keys').getBoundingClientRect(), cx = f.left + f.width / 2; return [...document.querySelectorAll('.key.white')].findIndex((k) => { const r = k.getBoundingClientRect(); return r.left <= cx && cx < r.right; }); });
  // сдвинуть окно от края, чтобы центр мог оставаться на месте
  for (let i = 0; i < 6; i++) await page.click('button[aria-label="Клавиши меньше"]');
  for (let i = 0; i < 8; i++) await page.click('button[aria-label="Клавиши больше"]');
  const centers = [await centerKey()];
  for (let i = 0; i < 6; i++) { await page.click('button[aria-label="Клавиши больше"]'); centers.push(await centerKey()); }
  for (let i = 0; i < 6; i++) { await page.click('button[aria-label="Клавиши меньше"]'); centers.push(await centerKey()); }
  const centerDrift = Math.max(...centers) - Math.min(...centers);
  await page.click('[data-testid=fit-all]');
  const fw = await page.evaluate(() => Math.round(document.querySelector('.kb-frame').getBoundingClientRect().width));
  console.log(JSON.stringify({ centers: centers.join(' '), centerDrift, maxGap: Math.max(...gaps), whiteVisibleAtMaxZoom: shown, frameWidthAfterFit: fw, errors }));
  await browser.close();
  process.exit(centerDrift <= 1 && Math.max(...gaps) <= 2 && fw >= 1580 && shown <= 3 && !errors.length ? 0 : 1);
})();
