// Рисует PNG-иконки из site/icon.svg (headless Chromium, без окон).
const path = require('node:path');
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const site = path.resolve(__dirname, '..', 'site');
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_EXEC || undefined });
  const page = await browser.newPage();
  for (const size of [192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.goto(`file://${site}/icon.svg`);
    await page.screenshot({ path: `${site}/icon-${size}.png`, omitBackground: true });
  }
  await browser.close();
})();
