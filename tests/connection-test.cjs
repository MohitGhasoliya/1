const {chromium}=require('playwright');
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../remote.html','utf8');
const section1=html.slice(html.indexOf('const RTC_STUN ='),html.indexOf('let rtc = null;')).replace(/const RTC_STUN = \[.*?\];/, 'const RTC_STUN = [];');
const section2=html.slice(html.indexOf('async function rtcChannel('),html.indexOf('// ===== Remote control'));
const bootstrap=`
let rtc = null; let lastTargetId = null; let live = {}; const nativeAndroid=false;
let ctl={allowed:false}; let hosting={wantCtl:false,peerName:'',stream:null};
function nativeSend(){} function setControl(){} function syncBar(){} function renderHost(){} function renderPaired(){} function viewerControl(){} function closeVoicePanel(){} function showMessage(){} function handleBoardEvent(){} function validControlMessage(){return false;}
const nodes={}; function $(id) { if(!nodes[id]) nodes[id]={textContent:'',srcObject:null,classList:{add(){},remove(){},contains(){return false}},setAttribute(){},play(){return Promise.resolve()},click(){}}; return nodes[id]; }
const SUPABASE_URL='https://invalid.test', SUPABASE_KEY='public';
const sb={auth:{getSession:async()=>({data:{session:null}})},realtime:{setAuth:async()=>{}},channel(name){const callbacks={};return {on(type,opt,cb){callbacks[opt.event]=cb;return this},subscribe(cb){window._callbacks=callbacks;queueMicrotask(()=>cb('SUBSCRIBED'));return this},send(msg){window.sendSignal(msg);return Promise.resolve('ok')}}},removeChannel(){return Promise.resolve()}};
window.receiveSignal=(ev,payload)=>{window._callbacks?.[ev]?.({payload})};
${section1}\n${section2}
window.testStartHost=()=>{let c=document.createElement('canvas');c.width=320;c.height=240;let g=c.getContext('2d');let n=0;setInterval(()=>{g.fillStyle=n++%2?'red':'blue';g.fillRect(0,0,320,240)},100);window.testStream=c.captureStream(10);return startSharer('test-request',window.testStream,false)};
window.testStartViewer=()=>startViewer('test-request');
window.testState=()=>({state:rtc?.pc?.connectionState, remote:!!rtc?.pc?.remoteDescription, role:rtc?.role,status:$('remoteViewerStatus').textContent,hasRelay:!!rtc?.hasRelay, pending:rtc?.pendingCandidates?.length});
`;
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/local/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext();let pages=[];let answerCount=0,candidates=0;
 for(let i=0;i<2;i++){
  const p=await context.newPage();pages.push(p);
  p.on('pageerror',e=>console.error('PAGE ERROR',e.message));
  await p.exposeBinding('sendSignal',async (_source,msg)=>{
   if(msg.event==='answer' && ++answerCount===1) return; // simulate lost initial answer
   if(msg.event==='candidate') candidates++;
   const other=pages[1-i]; if(other) await other.evaluate(([ev,payload])=>window.receiveSignal(ev,payload),[msg.event,msg.payload]);
  });
  await p.setContent('<html><body></body></html>');await p.addScriptTag({content:bootstrap});
 }
 await pages[0].evaluate(()=>window.testStartHost());await pages[1].evaluate(()=>window.testStartViewer());
 await pages[1].waitForFunction(()=>window.testState().state==='connected',null,{timeout:25000});
 const states=await Promise.all(pages.map(p=>p.evaluate(()=>window.testState())));
 if(answerCount<2) throw Error('No answer retransmission');
 if(states.some(x=>x.state!=='connected'))throw Error('Both peer connections must connect');
 console.log(JSON.stringify({result:'PASS',answerBroadcasts:answerCount,candidateBroadcasts:candidates,states}));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
