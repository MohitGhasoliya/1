const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', error => { throw error; });
  await page.route('https://**/*', route => route.abort());
  await page.goto('http://127.0.0.1:8765/remote.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.mpOpenAIChat === 'function');
  await page.evaluate(() => document.querySelector('#localBoardOpen').click());
  await page.locator('#boardChoiceNew').click();
  await page.waitForFunction(() => document.querySelector('#sharedBoard').classList.contains('open'));
  await page.locator('#boardToolbox').click();
  await page.locator('.tw button').filter({ hasText: 'Pahade / Table' }).click();
  const widget = page.locator('.tw:has([data-list])');
  await widget.locator('[data-from]').fill('7');
  await widget.locator('[data-to]').fill('7');
  await widget.locator('[data-upto]').fill('3');

  await page.evaluate(() => { document.documentElement.dataset.uiTheme = 'dark'; });
  assert.equal(await widget.locator('[data-prev] > div').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(27, 36, 48)');
  assert.equal(await widget.locator('[data-prev] b').evaluate(el => getComputedStyle(el).color), 'rgb(169, 197, 255)');
  await widget.locator('[data-add]').click();
  await page.waitForFunction(() => [...document.querySelectorAll('#boardImageLayer img')].some(img => img.alt === 'Pahade'));
  const imageColors = async locator => locator.evaluate(async img => {
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3);
    const titlePixels = g.getImageData(20, 20, 185, 34).data;
    let brightTitlePixel = false;
    for (let i = 0; i < titlePixels.length; i += 4) if (titlePixels[i] > 155 && titlePixels[i + 1] > 175 && titlePixels[i + 2] > 205) { brightTitlePixel = true; break; }
    return { page: px(2, 2), card: px(12, 12), brightTitlePixel };
  });
  const darkPahade = await imageColors(page.locator('#boardImageLayer img[alt="Pahade"]').last());
  assert.ok(darkPahade.page[0] < 70 && darkPahade.page[1] < 70, 'dark Pahade image uses a dark page background');
  assert.ok(darkPahade.card[0] < 80 && darkPahade.card[1] < 80, 'dark Pahade cards use a dark fill');
  assert.ok(darkPahade.brightTitlePixel, 'dark Pahade image keeps the title readable against the card');

  await widget.locator('[data-tab="t"]').click();
  await widget.locator('[data-addt]').click();
  await page.waitForFunction(() => [...document.querySelectorAll('#boardImageLayer img')].some(img => img.alt === 'Table'));
  const darkBlankTable = await imageColors(page.locator('#boardImageLayer img[alt="Table"]'));
  assert.ok(darkBlankTable.page[0] < 70 && darkBlankTable.page[1] < 70, 'blank tables also use dark-mode colors');
  console.log('PASS dark Pahade preview, exported multiplication table, and blank table colors');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });