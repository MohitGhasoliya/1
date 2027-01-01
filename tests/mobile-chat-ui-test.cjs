const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const previewDir = process.env.MOBIPC_SCREENSHOT_DIR || '/tmp/mobipc-ui-previews';
fs.mkdirSync(previewDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
  for (const viewport of [{ width: 320, height: 740 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://**/*', route => route.abort());
    await page.goto('http://127.0.0.1:8765/remote.html', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.mpOpenAIChat === 'function', { timeout: 15000 });
    await page.evaluate(() => document.querySelector('#localBoardOpen').click());
    await page.locator('#boardChoiceNew').click();
    await page.waitForFunction(() => document.querySelector('#sharedBoard').classList.contains('open'));
    await page.waitForTimeout(350);
    await page.screenshot({ path: viewport.width <= 700 ? path.join(previewDir, 'board-mobile.png') : path.join(previewDir, 'board-desktop.png'), fullPage: false });

    assert.ok(await page.locator('#boardAIChat').evaluate(el => el.parentElement.classList.contains('board-head-actions')), 'board AI chat button belongs in the header');
    assert.equal((await page.locator('#boardAIChat').innerText()).trim(), '', 'launcher is icon-only');
    assert.match(await page.locator('#boardAIChat').getAttribute('aria-label'), /chat/i);
    assert.equal(await page.locator('#boardToolbar #boardAIChat').count(), 0, 'chat button must not obstruct the tool strip');
    const boardRects = await page.evaluate(() => {
      const rect = id => { const r = document.getElementById(id).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; };
      return { head: rect('sharedBoard').top, headerHeight: document.querySelector('#sharedBoard .board-head').getBoundingClientRect().height, footer: rect('boardFooter'), canvas: rect('boardWorkspace'), tools: rect('boardToolbar'), scrollWidth: document.documentElement.scrollWidth };
    });
    if (viewport.width <= 700) {
      assert.ok(boardRects.footer.top < boardRects.canvas.top, 'mobile board composer should be above canvas');
      assert.ok(boardRects.tools.top >= boardRects.canvas.bottom - 1, 'mobile board tool strip should be below canvas');
      assert.ok(boardRects.tools.height >= 50, 'mobile board strip should remain touchable');
      assert.ok(boardRects.scrollWidth <= viewport.width + 1, 'mobile board should not create page horizontal scrolling');
      assert.equal(await page.locator('#boardAIChat').isVisible(), true, 'mobile chat remains in the board header');
      assert.equal(await page.locator('#aiChatFloating').isVisible(), false, 'mobile has no floating bottom-corner chat');
      await page.locator('#boardSelectionTools').evaluate(el => { el.hidden = false; });
      const selectionBounds = await page.locator('#boardSelectionTools').boundingBox();
      const sliderBounds = await page.locator('#boardTextSizeSlider').boundingBox();
      assert.ok(selectionBounds && sliderBounds && sliderBounds.x >= selectionBounds.x && sliderBounds.x + sliderBounds.width <= selectionBounds.x + selectionBounds.width + 1, 'selected-text size slider stays inside its mobile panel');
      await page.locator('#boardSelectionTools').evaluate(el => { el.hidden = true; });
      if (viewport.width <= 380) assert.ok(boardRects.headerHeight <= 55, 'narrow phone board header should stay on one compact row');
    } else {
      assert.ok(boardRects.footer.bottom < boardRects.canvas.top, 'desktop board composer should sit above the canvas');
      assert.ok(boardRects.tools.top >= boardRects.canvas.bottom - 1, 'desktop drawing tools should sit below the canvas');
      assert.ok(boardRects.headerHeight <= 60, 'desktop board header should stay compact at 100% app zoom');
      assert.ok(boardRects.footer.height <= 90, 'desktop composer should leave more room for the board canvas');

      await page.locator('#boardZoomIn').click();
      await page.locator('#boardZoomIn').click();
      const verticalScroll = page.locator('#boardScrollY');
      await page.waitForFunction(() => !document.querySelector('#boardScrollY').hidden);
      const sliderBox = await verticalScroll.boundingBox();
      await verticalScroll.click({ position: { x: sliderBox.width / 2, y: 8 } });
      await page.waitForTimeout(80);
      const upperPosition = await page.locator('#boardLayer').evaluate(el => Number(el.style.transform.match(/translate\([^,]+,\s*(-?[\d.]+)px\)/)[1]));
      await verticalScroll.click({ position: { x: sliderBox.width / 2, y: sliderBox.height - 8 } });
      await page.waitForTimeout(80);
      const lowerPosition = await page.locator('#boardLayer').evaluate(el => Number(el.style.transform.match(/translate\([^,]+,\s*(-?[\d.]+)px\)/)[1]));
      assert.ok(upperPosition < lowerPosition, 'dragging the vertical board slider up moves the page up, and down moves it down');
    }

    const imagesBeforeShapePicker = await page.locator('#boardImageLayer img').count();
    await page.locator('#boardToolbox').click();
    const toolboxBounds = await page.locator('#boardToolboxPanel').boundingBox();
    assert.ok(toolboxBounds && toolboxBounds.width <= viewport.width, 'toolbox fits the viewport width');
    if (viewport.width <= 700) assert.ok(toolboxBounds.height <= viewport.height * 0.45, 'mobile toolbox stays compact and scrollable');
    await page.locator('.tw button').filter({ hasText: 'Shapes' }).click();
    assert.equal(await page.locator('#boardToolboxPanel').evaluate(el => getComputedStyle(el).display), 'none', 'toolbox closes after an action is chosen');
    await page.waitForFunction(() => !document.querySelector('#boardShapePicker').hidden);
    await page.locator('#boardShapePicker [data-shape="triangle"]').click();
    assert.equal(await page.locator('#boardShape').inputValue(), 'triangle', 'toolbox Shapes opens the native shape picker');
    assert.equal(await page.locator('#boardShapePicker').isVisible(), false, 'choosing a shape closes only the picker');
    assert.equal(await page.locator('#boardImageLayer img').count(), imagesBeforeShapePicker, 'opening or choosing a shape does not create a background image');

    await page.locator('#boardToolbox').click();
    await page.locator('.tw button').filter({ hasText: 'Pahade / Table' }).click();
    const pahade = page.locator('.tw:has([data-list])');
    await pahade.locator('[data-list]').fill('7');
    await pahade.locator('[data-upto]').fill('4');
    await pahade.locator('[data-add]').click();
    await page.waitForFunction(() => [...document.querySelectorAll('#boardImageLayer img')].some(img => img.alt === 'Pahade'));

    await page.locator('#boardToolbox').click();
    await page.locator('.tw button').filter({ hasText: 'Random naam' }).click();
    const randomNames = page.locator('.tw:has([data-l])');
    await randomNames.locator('[data-l]').fill('Asha\nBharat\nChitra');
    await randomNames.locator('[data-r]').click();
    await randomNames.locator('[data-r]').click();
    await randomNames.locator('[data-r]').click();
    assert.notEqual(await randomNames.locator('[data-v]').textContent(), 'Sab ho gaye', 'random name draws do not force the final unused name');

    await page.locator('#boardToolbox').click();
    await page.locator('.tw button').filter({ hasText: 'Venn' }).click();
    const venn = page.locator('.tw:has([data-venn])');
    await venn.locator('[data-label-a]').fill('Animals');
    await venn.locator('[data-label-b]').fill('Birds');
    const vennBox = await venn.locator('[data-venn]').boundingBox();
    await page.mouse.click(vennBox.x + vennBox.width * (280 / 560), vennBox.y + vennBox.height * (185 / 360));
    assert.match(await venn.locator('[data-status]').textContent(), /overlap area filled/i);
    assert.deepEqual(await venn.locator('[data-venn]').evaluate(c => [...c.getContext('2d').getImageData(280, 185, 1, 1).data].slice(0, 3)), [96, 165, 250], 'selected color fills the tapped overlap region');
    await venn.locator('[data-add]').click();
    await page.waitForFunction(() => [...document.querySelectorAll('#boardImageLayer img')].some(img => img.alt === 'Venn diagram'));

    await page.locator('#boardAIChat').click();
    await page.waitForSelector('#aiChatRoot.is-open');
    assert.equal(await page.locator('#aiChatWelcome').isVisible(), true, 'chat panel should show both providers');
    await page.screenshot({ path: viewport.width <= 700 ? path.join(previewDir, 'ai-chat-mobile.png') : path.join(previewDir, 'ai-chat-desktop.png'), fullPage: false });
    await page.locator('#aiChatExpand').click();
    const expandedRect = await page.locator('#aiChatPanel').boundingBox();
    assert.equal(expandedRect.x, 0, 'expanded chat should fill the screen from the left edge');
    assert.equal(expandedRect.y, 0, 'expanded chat should fill the screen from the top edge');
    assert.ok(expandedRect.width >= viewport.width - 1 && expandedRect.height >= viewport.height - 1, 'expanded chat should fill the viewport');
    await page.screenshot({ path: viewport.width <= 700 ? path.join(previewDir, 'ai-chat-fullscreen-mobile.png') : path.join(previewDir, 'ai-chat-fullscreen-desktop.png'), fullPage: false });
    await page.locator('#aiChatExpand').click();
    await page.locator('#aiChatWelcome [data-provider="chatgpt"]').click();
    assert.equal(await page.locator('#aiChatFallback').isVisible(), true);
    await page.locator('#aiChatUrl').fill('example.com/some/path?x=1');
    assert.equal(await page.locator('#aiChatOpenExternal').getAttribute('href'), 'https://example.com/some/path?x=1', 'bare domains are normalized for the new-tab link');
    await page.locator('#aiChatUrlForm').press('Enter');
    assert.equal(await page.locator('#aiChatFrame').getAttribute('src'), 'https://example.com/some/path?x=1', 'any valid HTTP(S) URL can be opened in the panel');
    await page.locator('#aiChatPanel [role="tab"][data-provider="chatgpt"]').click();
    await page.locator('#aiChatUrl').fill('https://chatgpt.com/');
    await page.locator('#aiChatTryEmbed').click();
    assert.equal(await page.locator('#aiChatFrame').getAttribute('src'), 'https://chatgpt.com/');
    assert.equal(await page.locator('#aiChatOpenExternal').getAttribute('href'), 'https://chatgpt.com/');
    await page.locator('#aiChatExpand').click();
    assert.equal(await page.locator('#aiChatRoot').getAttribute('class'), 'ai-chat-root is-open is-expanded');
    await page.locator('#aiChatExpand').click();
    await page.locator('#aiChatClose').click();
    await page.waitForFunction(() => document.querySelector('#aiChatRoot').getAttribute('aria-hidden') === 'true');
    assert.equal(await page.locator('#aiChatRoot').getAttribute('aria-hidden'), 'true');

    if (viewport.width <= 700) {
      await page.locator('#boardToolbox').click();
      await page.locator('.tw button').filter({ hasText: 'ChatGPT & Gemini' }).click();
      await page.waitForSelector('#aiChatRoot.is-open');
      await page.locator('#aiChatClose').click();
    }

    await page.evaluate(() => document.querySelector('#localLabOpen').click());
    await page.waitForFunction(() => document.querySelector('#labWorkspace').classList.contains('open'));
    await page.waitForSelector('#labAIChat');
    assert.ok(await page.locator('#labAIChat').evaluate(el => el.parentElement.classList.contains('lab-head-actions')), 'lab AI chat button belongs in the header');
    assert.equal((await page.locator('#labAIChat').innerText()).trim(), '', 'lab launcher is icon-only');
    assert.equal(await page.locator('#labToolbar #labAIChat').count(), 0, 'chat button must not obstruct lab tools');
    await page.waitForTimeout(500);
    const labRects = await page.evaluate(() => {
      const rect = id => { const r = document.getElementById(id).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; };
      return { head: rect('labTitle'), main: rect('labWorkspace').top, scene: rect('labToolbar'), toolbar: rect('labToolbar'), labMain: rect('labWorkspace').top, scrollWidth: document.documentElement.scrollWidth };
    });
    await page.screenshot({ path: viewport.width <= 700 ? path.join(previewDir, 'lab-mobile.png') : path.join(previewDir, 'lab-desktop.png'), fullPage: false });
    if (viewport.width <= 700) {
      const y = await page.evaluate(() => ({ mainBottom: document.querySelector('.lab-main').getBoundingClientRect().bottom, barTop: document.querySelector('#labToolbar').getBoundingClientRect().top, barBottom: document.querySelector('#labToolbar').getBoundingClientRect().bottom }));
      assert.ok(y.barTop >= y.mainBottom - 1, 'mobile lab tool strip should sit below the scene');
      assert.ok(y.barBottom <= viewport.height + 1, 'mobile lab tools should stay inside viewport');
      assert.ok(labRects.scrollWidth <= viewport.width + 1, 'mobile lab should not create page horizontal scrolling');
      await page.locator('.u-dock button').filter({ hasText: 'Mixing Studio' }).click();
      await page.waitForFunction(() => document.querySelector('#labInspector').classList.contains('open'));
      await page.locator('#labRoom').selectOption('heating');
      await page.waitForFunction(() => !document.querySelector('#labInspector').classList.contains('open'));
      assert.equal(await page.locator('#labRoom').inputValue(), 'heating', 'choosing Heating room closes the mixer drawer');
      await page.locator('#labRoom').selectOption('bench');
      await page.locator('.u-lawbtn').click();
      await page.locator('.u-exp-menu [data-exp]').first().click();
      await page.waitForFunction(() => document.querySelector('.u-exp-menu').hidden);
      assert.equal(await page.locator('.u-exp').evaluate(el => !el.hidden), true, 'choosing a lab experiment closes the experiment menu');
      await page.locator('.u-exp [data-e="exit"]').click();
    }
    await page.locator('#labAIChat').click();
    await page.locator('#aiChatPanel [role="tab"][data-provider="gemini"]').click();
    assert.equal(await page.locator('#aiChatFallback').isVisible(), true);
    await page.locator('#aiChatTryEmbed').click();
    assert.equal(await page.locator('#aiChatFrame').getAttribute('src'), 'https://gemini.google.com/app');
    await page.locator('#aiChatClose').click();
    await page.locator('#labWorkspace .u-back').click();
    await page.waitForFunction(() => !document.querySelector('#labWorkspace').classList.contains('open'));
    if (await page.locator('#sharedBoard').evaluate(el => el.classList.contains('open'))) await page.locator('#boardClose').click();
    await page.locator('#uNavDown').click();
    await page.waitForSelector('#downloadOverlay.open');
    assert.ok(await page.locator('#downloadAndroidApp').isVisible(), 'mobile Downloads pane exposes the Android app');
    await page.locator('#downloadPanelClose').click();

    if (errors.length) throw new Error('page errors: ' + errors.join('; '));
    console.log('PASS', viewport.width + 'x' + viewport.height, JSON.stringify({ boardRects, labRects }));
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
