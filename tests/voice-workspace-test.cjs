const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/local/bin/chromium',args:['--no-sandbox']});
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{window.open=(url)=>{(window.__opened??=[]).push(url);return {opener:null}};window.SpeechRecognition=class{constructor(){window.rec=this;}start(){window.starts=(window.starts||0)+1;setTimeout(()=>this.onstart?.(),0)}abort(){this.onend?.()}emit(s){const result=[{transcript:s}];result.isFinal=true;this.onresult({resultIndex:0,results:[result]})}fail(e){this.onerror({error:e});this.onend?.()}}});
 await page.goto('http://localhost:8765/remote.html',{waitUntil:'load'});await page.waitForSelector('#uNavVoice',{timeout:12000});
 await page.evaluate(()=>document.querySelector('#uNavVoice').click());
 await page.locator('#vaMic').click();await page.waitForFunction(()=>window.starts===1);await page.waitForFunction(()=>document.querySelector('#vaLiveState').textContent.includes('listening'));
 if(await page.locator('#voiceTarget').inputValue()!=='local')throw Error('default target');
 if(await page.locator('#jumpAll').getAttribute('aria-selected')!=='true'||!(await page.locator('#voiceWake').isChecked()))throw Error('default all/keep-listening mode');
 // Wake transcript triggers both local sites, sequentially.
 await page.evaluate(()=>window.rec.emit('Hey AI open youtube then open notion'));await page.waitForTimeout(3000);
 let urls=await page.evaluate(()=>window.__opened);if(!urls||urls.length!==2||!urls[0].includes('youtube')||!urls[1].includes('notion'))throw Error('sequence '+JSON.stringify(urls));
 await page.evaluate(()=>window.rec.emit('Hey AI youtube kholo phir claude kholo'));await page.waitForTimeout(3000);
 urls=await page.evaluate(()=>window.__opened);if(urls.length!==4||!urls[3].includes('claude'))throw Error('Hinglish '+JSON.stringify(urls));
 // Hindi-selected speech should still accept direct English/Hindi commands, after 2 seconds of silence.
 await page.selectOption('#voiceLanguage','hi-IN');
 await page.evaluate(()=>window.rec.emit('ओपन यूट्यूब'));await page.waitForTimeout(2250);
 urls=await page.evaluate(()=>window.__opened);if(urls.length!==5||!urls[4].includes('youtube'))throw Error('Hindi direct command '+JSON.stringify(urls));
 await page.evaluate(()=>window.rec.emit('AI open google'));await page.waitForTimeout(2250);
 urls=await page.evaluate(()=>window.__opened);if(urls.length!==6||!urls[5].includes('google'))throw Error('AI prefix '+JSON.stringify(urls));
 // Recognition chunks with repeated prefixes should join without duplicating the command.
 await page.evaluate(()=>{window.rec.emit('open');setTimeout(()=>window.rec.emit('open youtube'),160)});await page.waitForTimeout(2250);
 urls=await page.evaluate(()=>window.__opened);if(urls.length!==7||!urls[6].includes('youtube'))throw Error('chunk merge '+JSON.stringify(urls));
 // Common ASR slips plus a plain "and" are understood as two ordered actions; search follows the opened YouTube site.
 await page.evaluate(()=>{document.querySelector('#voiceText').value='opn you tube and serch abot class 11th physics';document.querySelector('#voiceRun').click()});await page.waitForTimeout(250);
 urls=await page.evaluate(()=>window.__opened);if(urls.length!==9||!urls[7].includes('youtube.com/')||new URL(urls[8]).searchParams.get('search_query')!=='class 11th physics')throw Error('ASR compound command '+JSON.stringify(urls));
 if(!/Done.*2 voice actions ran in order/i.test(await page.locator('#vaStatus').textContent()))throw Error('compound command summary '+await page.locator('#vaStatus').textContent());
 // Unknown local action must not partially execute.
 await page.evaluate(()=>{document.querySelector('#voiceText').value='open youtube then erase everything';document.querySelector('#voiceRun').click()});await page.waitForTimeout(100);
 if((await page.evaluate(()=>window.__opened.length))!==9)throw Error('unsafe partial batch');
 await page.selectOption('#voiceTarget','remote');await page.evaluate(()=>{document.querySelector('#voiceText').value='open youtube';document.querySelector('#voiceRun').click()});await page.waitForTimeout(100);
 if(!/not approved|disconnected/i.test(await page.locator('#vaStatus').textContent()))throw Error('remote guard');
 await page.selectOption('#voiceTarget','local');await page.evaluate(()=>window.rec.fail('not-allowed'));await page.waitForTimeout(100);
 if(!/permission denied/i.test(await page.locator('#vaStatus').textContent()))throw Error('permission error');if(await page.locator('#vaStop').isEnabled())throw Error('stop after error');
 await page.locator('#vaMic').click();await page.waitForTimeout(80);
 await page.evaluate(()=>{document.querySelector('#voiceText').value='open board';document.querySelector('#voiceRun').click()});await page.waitForTimeout(300);
 if(await page.locator('#voiceMini').isHidden())throw Error('mini not visible');await page.locator('#voiceMiniStop').click();await page.waitForTimeout(100);if(!(await page.locator('#voiceMini').isHidden()))throw Error('mini stop failed');
 if(errors.length)throw Error('page errors: '+errors.join('; '));console.log('PASS',viewport.width,'All default, 2s continuous direct voice, Hindi aliases, wake prefix, chunk merge, safety/permission guards');await page.close();
}
await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
