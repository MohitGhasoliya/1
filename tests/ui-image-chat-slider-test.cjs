const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const out = '/tmp/mobipc-requested-ui';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
  for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://**/*', route => route.abort());

    await page.goto('http://127.0.0.1:8765/', { waitUntil: 'load' });
    const photo = page.locator('#campusImageOpen');
    const previewImage = page.locator('#campusPreviewImage');
    const lightbox = page.locator('#campusImageLightbox');
    const lightboxImage = page.locator('#campusLightboxImage');
    assert.equal(await previewImage.getAttribute('src'), 'assets/campus-front-2027.webp', 'front facade is the default photo');
    assert.equal(await page.locator('#campusGalleryCount').textContent(), '1 / 2');
    const arrowLayout = await page.evaluate(() => {
      const gallery = document.querySelector('#campusGallery').getBoundingClientRect();
      const boxes = ['#campusPreviewPrev', '#campusPreviewNext'].map(selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      });
      return { galleryLeft: gallery.left, galleryRight: gallery.right, boxes };
    });
    for (const arrow of arrowLayout.boxes) {
      assert.ok(arrow.left >= arrowLayout.galleryLeft - 1 && arrow.right <= arrowLayout.galleryRight + 1, 'carousel arrows stay inside the photo on every viewport');
      if (viewport.width <= 600) assert.equal(arrow.width, 38, 'mobile carousel arrows use a compact size');
    }
    assert.equal(await lightbox.evaluate(el => el.open), false);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(out, `home-${viewport.width}.png`) });
    await page.locator('#campusPreviewNext').click();
    assert.equal(await previewImage.getAttribute('src'), 'assets/campus-courtyard-2027.webp', 'preview arrow advances to second photo');
    assert.equal(await page.locator('#campusGalleryCount').textContent(), '2 / 2');
    await page.locator('#campusPreviewPrev').click();
    assert.equal(await previewImage.getAttribute('src'), 'assets/campus-front-2027.webp', 'preview arrow returns to facade');
    await photo.click();
    assert.equal(await lightbox.evaluate(el => el.open), true, 'campus photo opens in a dialog');
    const modal = await lightbox.boundingBox();
    assert.ok(modal && modal.x >= 0 && modal.x + modal.width <= viewport.width + 1, 'lightbox fits viewport width');
    assert.ok(modal.y >= 0 && modal.y + modal.height <= viewport.height + 1, 'lightbox fits viewport height');
    assert.equal(await lightboxImage.getAttribute('src'), 'assets/campus-front-2027.webp');
    assert.ok(await lightboxImage.evaluate(img => img.complete && img.naturalWidth > 1000), 'full-resolution front photo loads');
    await page.screenshot({ path: path.join(out, `home-lightbox-front-${viewport.width}.png`) });
    await page.locator('#campusLightboxNext').click();
    assert.equal(await lightboxImage.getAttribute('src'), 'assets/campus-courtyard-2027.webp', 'lightbox arrow advances to second photo');
    assert.equal(await page.locator('#campusLightboxCount').textContent(), '2 / 2');
    assert.ok(await lightboxImage.evaluate(img => img.complete && img.naturalWidth > 1500), 'second photo loads');
    await page.screenshot({ path: path.join(out, `home-lightbox-courtyard-${viewport.width}.png`) });
    await page.keyboard.press('ArrowLeft');
    assert.equal(await lightboxImage.getAttribute('src'), 'assets/campus-front-2027.webp', 'left arrow returns to front photo');
    await page.keyboard.press('ArrowRight');
    assert.equal(await lightboxImage.getAttribute('src'), 'assets/campus-courtyard-2027.webp', 'right arrow advances to courtyard photo');
    await page.keyboard.press('Escape');
    assert.equal(await lightbox.evaluate(el => el.open), false, 'Escape closes the photo viewer');

    await page.goto('http://127.0.0.1:8765/remote.html', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.mpOpenAIChat === 'function');
    await page.evaluate(() => document.querySelector('#localBoardOpen').click());
    await page.locator('#boardChoiceNew').click();
    await page.waitForFunction(() => document.querySelector('#sharedBoard').classList.contains('open'));
    await page.locator('#boardTextInput').fill('Slider range check');
    await page.locator('#boardAddText').click();
    const range = page.locator('#boardTextSizeSlider');
    assert.equal(await range.getAttribute('min'), '10');
    assert.equal(await range.getAttribute('max'), '200');
    assert.equal(await range.getAttribute('step'), '1');
    await range.evaluate(el => { el.value = '10'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForFunction(() => document.querySelector('.board-text.selected')?.style.fontSize === '10px');
    assert.equal(await page.locator('#boardTextSizeOutput').textContent(), '10 px');
    assert.equal(await page.locator('.board-text.selected').evaluate(el => getComputedStyle(el).fontSize), '10px');
    await page.locator('#boardTextSmaller').click();
    assert.equal(await page.locator('#boardTextSizeOutput').textContent(), '10 px', 'minus button respects the lower bound');
    if (viewport.width >= 901) await page.screenshot({ path: path.join(out, 'slider-min-1280.png') });
    await range.evaluate(el => { el.value = '200'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForFunction(() => document.querySelector('.board-text.selected')?.style.fontSize === '200px');
    assert.equal(await page.locator('#boardTextSizeOutput').textContent(), '200 px');
    assert.equal(await page.locator('.board-text.selected').evaluate(el => getComputedStyle(el).fontSize), '200px');
    if (viewport.width >= 901) await page.screenshot({ path: path.join(out, 'slider-max-1280.png') });
    await page.locator('#boardTextLarger').click();
    assert.equal(await page.locator('#boardTextSizeOutput').textContent(), '200 px', 'plus button respects the upper bound');
    await page.locator('#boardAIChat').click();
    assert.equal(await page.locator('#aiChatRoot').getAttribute('data-workspace'), 'board');
    assert.match(await page.locator('.ai-chat-brand small').textContent(), /^Board ·/);
    const dock = await page.evaluate(() => {
      const panel = document.querySelector('#aiChatPanel').getBoundingClientRect();
      const workspace = document.querySelector('#sharedBoard').getBoundingClientRect();
      return { panelRight: panel.right, workspaceLeft: workspace.left, workspaceWidth: workspace.width };
    });
    if (viewport.width >= 901) {
      assert.ok(dock.workspaceWidth > 300, 'board remains usable beside the chat panel');
      assert.ok(dock.panelRight <= dock.workspaceLeft + 1, 'chat drawer does not cover board');
    } else if (viewport.width > 700) {
      assert.ok(dock.workspaceLeft <= 1 && dock.workspaceWidth >= viewport.width - 1, 'tablet board keeps its full layout width');
      assert.ok(dock.panelRight <= 352, 'tablet chat floats inside the workspace edge');
    } else {
      assert.equal(await page.locator('#aiChatScrim').isVisible(), true, 'mobile chat dims and blocks the workspace behind it');
    }
    await page.screenshot({ path: path.join(out, `board-chat-${viewport.width}.png`) });
    if (viewport.width <= 700) {
      await page.locator('#aiChatScrim').click({ position: { x: 2, y: 2 } });
      assert.equal(await page.locator('#aiChatRoot').evaluate(el => el.classList.contains('is-open')), false, 'tapping the backdrop closes chat');
    } else {
      await page.locator('#aiChatClose').click();
    }
    await page.locator('#boardClose').click();
    await page.evaluate(() => document.querySelector('#localLabOpen').click());
    await page.waitForFunction(() => document.querySelector('#labWorkspace').classList.contains('open'));
    await page.locator('#labAIChat').click();
    assert.equal(await page.locator('#aiChatRoot').getAttribute('data-workspace'), 'lab');
    assert.match(await page.locator('.ai-chat-brand small').textContent(), /^3D Lab ·/);
    const labDock = await page.evaluate(() => {
      const panel = document.querySelector('#aiChatPanel').getBoundingClientRect();
      const workspace = document.querySelector('#labWorkspace').getBoundingClientRect();
      return { panelRight: panel.right, workspaceLeft: workspace.left, workspaceWidth: workspace.width };
    });
    if (viewport.width >= 901) {
      assert.ok(labDock.workspaceWidth > 300, 'lab remains usable beside the chat panel');
      assert.ok(labDock.panelRight <= labDock.workspaceLeft + 1, 'chat drawer does not cover the lab');
    } else if (viewport.width > 700) {
      assert.ok(labDock.workspaceLeft <= 1 && labDock.workspaceWidth >= viewport.width - 1, 'tablet lab keeps its full layout width');
      assert.ok(labDock.panelRight <= 352, 'tablet chat floats inside the workspace edge');
    }
    await page.screenshot({ path: path.join(out, `lab-chat-${viewport.width}.png`) });
    if (viewport.width <= 700) await page.locator('#aiChatScrim').click({ position: { x: 2, y: 2 } });
    else await page.locator('#aiChatClose').click();
    if (errors.length) throw new Error('page errors: ' + errors.join('; '));
    console.log('PASS', `${viewport.width}x${viewport.height}`, JSON.stringify({ dock, labDock }));
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
