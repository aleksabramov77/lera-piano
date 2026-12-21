// Проверка сайта в headless Chromium: страница грузится без ошибок, клавиши нажимаются,
// после первого открытия страница открывается без сети (service worker).
// Использование: node scripts/check-site.cjs <url>
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const url = process.argv[2];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const shots = process.env.SHOTS || '.';
  const results = [];
  for (const [name, vp, touch] of [['landscape', { width: 1920, height: 1080 }, true], ['portrait', { width: 1080, height: 1920 }, true], ['phone', { width: 390, height: 844 }, true]]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const samples = new Set();
    page.on('response', (r) => r.url().includes('/samples/') && r.ok() && samples.add(r.url()));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForSelector('.kb-frame');
    const box = await page.locator('.kb-keys').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.9);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${shots}/${name}.png` });
    let offline = 'skip';
    if (name === 'landscape') {
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload();
      await ctx.setOffline(true);
      await page.reload();
      offline = (await page.locator('.kb-frame').count()) > 0 ? 'ok' : 'FAIL';
      await ctx.setOffline(false);
    }
    results.push({ name, errors, offline, samples: samples.size });
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 1));
  if (results.some((r) => r.errors.length || r.offline === 'FAIL' || r.samples < 30)) process.exit(1);
})();
