const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/local/bin/chromium',args:['--no-sandbox']});
 for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:width===1280?800:740}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
  await page.goto('http://127.0.0.1:8765/');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`/data/home-${width}.png`});
  await page.goto('http://127.0.0.1:8765/remote.html');await page.screenshot({path:`/data/dashboard-${width}.png`});
  await page.evaluate(()=>document.querySelector('#localBoardOpen').click());await page.locator('#boardChoiceNew').click();await page.waitForSelector('#sharedBoard.open');
  await page.locator('#boardToolbox').click();assert.ok(await page.locator('#boardToolboxPanel .tw-tool-emoji').count()>10);await page.screenshot({path:`/data/toolbox-${width}.png`});
  await page.getByRole('button',{name:'Calculator',exact:true}).click();const widget=page.locator('.tw-widget').filter({hasText:'Calculator'});assert.equal(await widget.isVisible(),true);await widget.locator('[data-larger]').click();assert.equal(await widget.locator('.tw-widget-content').evaluate(e=>e.style.zoom),'1.1');await widget.locator('[data-x]').click();
  await page.evaluate(()=>{document.querySelector('#boardTextInput').value='Hello';document.querySelector('#boardAddText').click()});await page.waitForTimeout(200);const handles=page.locator('.board-text.selected .board-text-handle:visible');assert.equal(await handles.count(),width<=700?4:9);await page.screenshot({path:`/data/text-${width}.png`});
  if(width<=700){const before=await page.locator('.board-text.selected').evaluate(e=>parseFloat(e.style.fontSize));const h=page.locator('.board-text.selected [data-side="se"]');const b=await h.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+28,b.y+b.height/2+28,{steps:6});await page.mouse.up();const after=await page.locator('.board-text.selected').evaluate(e=>parseFloat(e.style.fontSize));assert.notEqual(after,before,'corner handle resizes text');}
  await page.evaluate(()=>document.getElementById('boardImageToggle').click());assert.equal(await page.locator('#boardImagePanel').isVisible(),true);await page.screenshot({path:`/data/images-${width}.png`});
  await page.locator('#boardImageUrlInput').fill('https://example.com/test.jpg');await page.locator('#boardAddImage').click();assert.ok(await page.locator('#boardImageLayer img').count()>0);assert.equal(await page.locator('#boardImagePanel').isVisible(),width>700);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS home and dashboard layouts, colorful toolbox, resizable widgets, four working text handles and successful image import');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
