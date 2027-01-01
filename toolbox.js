(()=>{
const bar=document.getElementById('boardToolbar'),host=document.getElementById('sharedBoard');if(!bar||!host)return;
const el=(tag,css,html)=>{const n=document.createElement(tag);n.style.cssText=css||'';if(html!=null)n.innerHTML=html;return n;};
function drag(n){let s;n.addEventListener('pointerdown',e=>{if(e.target.closest('button,input,textarea'))return;const r=appRect(n);s=[e.clientX-r.left,e.clientY-r.top];n.setPointerCapture(e.pointerId);});n.addEventListener('pointermove',e=>{if(!s)return;const k=window.mpZoom();n.style.left=(e.clientX-s[0])/k+'px';n.style.top=(e.clientY-s[1])/k+'px';n.style.right='auto';});n.addEventListener('pointerup',()=>s=null);}
const st=document.createElement('style');st.textContent=`
:root{--tb:#fff;--tf:#111827;--tc:#f1f5f9;--tl:#cbd5e1;--ph-card:#eef4ff;--ph-outline:#93b4ee;--ph-head:#1d4ed8;--ph-ink:#0f172a;--ph-row:#e0e9fb;--ph-table-head:#dbeafe;--ph-grid:#475569}
:root[data-ui-theme="dark"]{--tb:#151d2e;--tf:#e8eefc;--tc:#222d45;--tl:#3b4a6b;--ph-card:#1b2430;--ph-outline:#586b88;--ph-head:#a9c5ff;--ph-ink:#f1f5fb;--ph-row:#28364c;--ph-table-head:#263b57;--ph-grid:#a7b6ca}
.tw{position:fixed;z-index:9000;background:var(--tb);color:var(--tf);border:1px solid var(--tl);border-radius:16px;padding:10px;box-shadow:0 12px 32px #0007;touch-action:none;max-width:94vw;user-select:none}
.tw button{background:var(--tc);color:var(--tf);border:1px solid var(--tl);border-radius:10px;padding:8px 10px;min-width:36px;margin:0;cursor:pointer}
.tw button:active{transform:scale(.95)}
.tw input:not([type=checkbox]),.tw textarea{min-height:34px;height:auto;padding:4px 8px;font-size:14px;border:1px solid var(--tl);border-radius:8px;background:var(--tc);color:var(--tf);box-sizing:border-box;margin:0}
.tw input[type=checkbox]{width:18px!important;height:18px!important;min-height:0!important;padding:0;margin:0;flex:none}
.tw button{min-height:34px!important}
.keys{display:grid;grid-template-columns:repeat(4,52px);gap:6px}
.ruler{position:fixed;z-index:9000;height:70px;border-radius:8px;border:1px solid #b7891f;background:linear-gradient(#ffe7a3,#f3c95a);color:#3b2a05;box-shadow:0 8px 20px #0006;touch-action:none;cursor:move;user-select:none}
.ruler button{background:#3b2a05!important;color:#ffe9ad!important;border:0;border-radius:8px;min-width:30px!important;min-height:30px!important;width:30px;height:30px;padding:0;margin:0}
:root[data-ui-theme="dark"] .ruler{background:linear-gradient(#5b4a1ecc,#3d3114ee);color:#ffe9ad;border-color:#d9a930}`;document.head.appendChild(st);
const appRect=n=>window.mpRect(n),open={};
window.addEventListener('mobipc-board-image-added',()=>{if(!matchMedia('(max-width:700px)').matches)return;const active=document.activeElement?.closest('.tw-widget'),name=active?.getAttribute('aria-label'),close=name&&open[name];if(close)setTimeout(close,0);});
function widget(name,html,css,setup){ if(open[name]){open[name]();return;}
 const w=el('div','left:24px;top:190px;cursor:move;'+css,'<div class="tw-widget-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><b>'+name+'</b><span class="tw-widget-actions"><button data-smaller aria-label="Make tool smaller" title="Make smaller">−</button><button data-larger aria-label="Make tool larger" title="Make larger">+</button><button data-x aria-label="Close">×</button></span></div><div class="tw-widget-content">'+html+'</div>');w.className='tw tw-widget';w.setAttribute('role','dialog');w.setAttribute('aria-label',name);
 host.appendChild(w);drag(w);const off=setup?.(w);open[name]=()=>{off?.();w.remove();delete open[name];};w.querySelector('[data-x]').onclick=open[name];let scale=1;const content=w.querySelector('.tw-widget-content');const size=delta=>{scale=Math.max(.65,Math.min(1.5,Math.round((scale+delta)*100)/100));content.style.zoom=scale;w.querySelector('[data-smaller]').disabled=scale<=.65;w.querySelector('[data-larger]').disabled=scale>=1.5;};w.querySelector('[data-smaller]').onclick=()=>size(-.1);w.querySelector('[data-larger]').onclick=()=>size(.1);}
function cover(name,style,move){if(open[name]){open[name]();return;}const c=el('div','position:fixed;inset:0;z-index:8500;'+style),x=el('button','position:fixed;right:16px;bottom:16px;z-index:9500;padding:10px 16px;border-radius:10px',name+' band karein');host.append(c,x);move?.(c);open[name]=x.onclick=()=>{c.remove();x.remove();delete open[name];};}
function picture(name,w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle=g.fillStyle='#1f2937';g.lineWidth=3;g.font='22px sans-serif';draw(g);
 if(typeof window.mpAddImage!=='function')return false;
 let scale=1,quality=.82;
 for(let attempt=0;attempt<12;attempt++){
  let out=c;
  if(scale<1){out=document.createElement('canvas');out.width=Math.max(1,Math.round(w*scale));out.height=Math.max(1,Math.round(h*scale));out.getContext('2d').drawImage(c,0,0,out.width,out.height);}
  const data=out.toDataURL('image/jpeg',quality);
  if(data.length<=132000)return window.mpAddImage(data,name);
  if(quality>.55)quality=Math.max(.55,quality-.1);else scale*=.78;
 }
 return false;
}
const line=(g,a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();},ring=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.stroke();};
// Real ruler: drag to move, round handle to rotate. A pen stroke started near a long edge stays on that edge.
let R=null,lock=null;
function ruler(){if(R){R.n.remove();R=lock=null;return;}closeInstrument();
 const W=Math.min(600,innerWidth/window.mpZoom()*.9),n=el('div','width:'+W+'px');n.className='ruler';
 n.innerHTML='<div style="height:18px;background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 10px)"></div>'+[...Array(Math.floor((W-14)/50)+1).keys()].map(i=>'<small style="position:absolute;top:20px;left:'+(i*50+2)+'px">'+i+'</small>').join('')+'<b data-a style="position:absolute;left:44%;top:40px">0°</b><button data-x style="position:absolute;left:8px;bottom:4px">✕</button><button data-rot style="position:absolute;right:8px;bottom:4px;width:32px;height:32px;border-radius:50%;touch-action:none">⟳</button>';
 host.appendChild(n);R={n,W,x:innerWidth/window.mpZoom()/2,y:innerHeight/window.mpZoom()/2,a:0};
 const place=()=>{n.style.left=R.x-W/2+'px';n.style.top=R.y-35+'px';n.style.transform=`rotate(${R.a}rad)`;n.querySelector('[data-a]').textContent=Math.round((-R.a*180/Math.PI+360)%180)+'°';};place();
 let g=null;n.onpointerdown=e=>{if(e.target.dataset.x!=null)return;const k=window.mpZoom();g={rot:e.target.dataset.rot!=null,dx:e.clientX/k-R.x,dy:e.clientY/k-R.y};n.setPointerCapture(e.pointerId);};
 n.onpointermove=e=>{if(!g)return;const k=window.mpZoom(),x=e.clientX/k,y=e.clientY/k;if(g.rot){const s=Math.PI/36;R.a=Math.round(Math.atan2(y-R.y,x-R.x)/s)*s;}else{R.x=x-g.dx;R.y=y-g.dy;}place();};
 n.onpointerup=n.onpointercancel=()=>g=null;n.querySelector('[data-x]').onclick=()=>ruler();}
// Protractor and compass: see-through, the pen passes through them; only the round buttons catch touches.
let I=null;
function closeInstrument(){if(I){I.n.remove();I=lock=null;}}
function instrument(kind){const same=I?.kind===kind;closeInstrument();if(same)return;if(R)ruler();
 const k=window.mpZoom(),r=Math.min(kind==='p'?220:120,innerWidth/k*.42),n=el('div','position:fixed;inset:0;z-index:8900;pointer-events:none');
 I={kind,n,r,x:innerWidth/k/2,y:innerHeight/k*.6,a:0,A:0,B:60};
 const btn=(id,t,bg)=>'<button data-'+id+' style="position:fixed;pointer-events:auto;touch-action:none;width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;padding:0;margin:0;border-radius:50%;border:2px solid #fff;background:'+(bg||'#2563eb')+';color:#fff;transform:translate(-50%,-50%);display:grid;place-items:center;font-size:16px;line-height:1">'+t+'</button>';
 const arrow=(id,bg)=>btn(id,'<span data-ar style="display:block;line-height:1;pointer-events:none">➤</span>',bg);
 n.innerHTML='<svg width="100%" height="100%" fill="none" stroke="#38bdf8"><g data-g></g></svg><b data-t class="tw" style="padding:4px 10px;transform:translate(-50%,0);white-space:nowrap;pointer-events:none"></b>'+btn('m','✥')+btn('s',kind==='p'?'⟳':'↔')+btn('x','✕')+(kind==='p'?arrow('a','#16a34a')+arrow('b','#f59e0b'):'');host.appendChild(n);
 const q=id=>n.querySelector('[data-'+id+']'),at=(id,x,y)=>{q(id).style.left=x+'px';q(id).style.top=y+'px';};
 I.show=()=>{const {x,y,r,a}=I,c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+u*c-v*s,y+u*s+v*c];let h='';
  if(kind==='p'){const A=I.A,B=I.B,ta=A*Math.PI/180,tb=B*Math.PI/180,lo=Math.min(A,B),hi=Math.max(A,B),dg=hi-lo;
   h=`<g transform="translate(${x} ${y}) rotate(${a*180/Math.PI})"><path d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z" fill="#38bdf81f" stroke-width="2"/>`;
   if(dg>0){const xa=Math.cos(ta)*r,ya=-Math.sin(ta)*r,xb=Math.cos(tb)*r,yb=-Math.sin(tb)*r;h+=`<path d="M0 0L${xa} ${ya}A${r} ${r} 0 0 ${B>A?0:1} ${xb} ${yb}Z" fill="#f59e0b55" stroke="none"/>`;}
   h+=`<circle r="4" fill="#ef4444"/>`;
   for(let d=0;d<=180;d++){const t=d*Math.PI/180,C=Math.cos(t),S=-Math.sin(t),len=d%10?d%5?5:9:15;h+=`<path d="M${C*(r-len)} ${S*(r-len)}L${C*r} ${S*r}"/>`;if(d%10===0)h+=`<text x="${C*(r-27)}" y="${S*(r-27)+4}" font-size="11" text-anchor="middle" stroke="none" fill="#38bdf8">${d}</text>`;}
   for(const [t,col] of [[A,'#16a34a'],[B,'#f59e0b']]){const tt=t*Math.PI/180;h+=`<path d="M0 0L${Math.cos(tt)*r*1.05} ${-Math.sin(tt)*r*1.05}" stroke="${col}" stroke-width="3" stroke-dasharray="7 5"/>`;}
   if(dg>0){const tm=(ta+tb)/2;h+=`<text x="${Math.cos(tm)*r*.52}" y="${-Math.sin(tm)*r*.52+7}" font-size="22" font-weight="800" text-anchor="middle" stroke="none" fill="#f59e0b">${dg}°</text>`;}
   h+='</g>';
   const hp=(id,t)=>{const tt=t*Math.PI/180,pp=P(Math.cos(tt)*(r+28),-Math.sin(tt)*(r+28));at(id,...pp);const ar=q(id).querySelector('[data-ar]');if(ar)ar.style.transform='rotate('+(a*180/Math.PI-t)+'deg)';};
   hp('a',A);hp('b',B);
   at('m',...P(0,30));at('s',...P(r,30));at('x',...P(-r,30));q('t').textContent=dg+'° · hare/peele teer ➤ ghumao, phir pen se line kheencho';}
  else{h=`<circle cx="${x}" cy="${y}" r="${r}" stroke-width="2" stroke-dasharray="7 5"/><circle cx="${x}" cy="${y}" r="4" fill="#ef4444"/><path d="M${x} ${y}L${P(r,0)}"/>`;at('m',x,y+28);at('s',...P(r+22,0));at('x',...P(-r-22,0));q('t').textContent='Radius '+Math.round(r)+' · gole par pen ghumayein';}
  n.querySelector('[data-g]').innerHTML=h;q('t').style.left=x+'px';q('t').style.top=y+52+'px';};
 let g=null;['m','s'].forEach(id=>{const b=q(id);b.onpointerdown=e=>{const k=window.mpZoom();g={dx:e.clientX/k-I.x,dy:e.clientY/k-I.y};b.setPointerCapture(e.pointerId);};
  b.onpointermove=e=>{if(!g)return;const k=window.mpZoom(),x=e.clientX/k,y=e.clientY/k;if(id==='m'){I.x=x-g.dx;I.y=y-g.dy;}else if(kind==='p')I.a=Math.round((Math.atan2(y-I.y,x-I.x)-Math.atan2(30,I.r))*36/Math.PI)*Math.PI/36;else I.r=Math.max(30,Math.hypot(x-I.x,y-I.y)-22);I.show();};
  b.onpointerup=b.onpointercancel=()=>g=null;});
 if(kind==='p')['a','b'].forEach(id=>{const b=q(id);let on=false;b.onpointerdown=e=>{on=true;b.setPointerCapture(e.pointerId);e.stopPropagation();};
  b.onpointermove=e=>{if(!on)return;const k=window.mpZoom(),dx=e.clientX/k-I.x,dy=e.clientY/k-I.y,c=Math.cos(I.a),s=Math.sin(I.a),u=dx*c+dy*s,v=dy*c-dx*s;let deg=Math.atan2(-v,u)*180/Math.PI;if(deg<-90)deg=180;else if(deg<0)deg=0;deg=Math.max(0,Math.min(180,Math.round(deg)));if(id==='a')I.A=deg;else I.B=deg;I.show();};
  b.onpointerup=b.onpointercancel=()=>on=false;});
 q('x').onclick=closeInstrument;I.show();}
window.mpSnap=e=>{if(e.type==='pointerdown')lock=null;if(!(R||I)||!host.querySelector('[data-board-tool="pen"][aria-pressed="true"]'))return null;
 const k=window.mpZoom(),o=I||R,c=Math.cos(o.a),s=Math.sin(o.a),x=e.clientX/k-o.x,y=e.clientY/k-o.y,u=x*c+y*s,v=y*c-x*s,d=Math.hypot(x,y),down=e.type==='pointerdown';
 const out=(U,V)=>({type:e.type,clientX:(o.x+U*c-V*s)*k,clientY:(o.y+U*s+V*c)*k});
 if(!I){if(down&&Math.abs(u)<=R.W/2&&Math.abs(v)<=75)lock=Math.sign(v||1)*39;return lock===null?null:out(Math.max(-R.W/2,Math.min(R.W/2,u)),lock);}
 if(I.kind==='c'){if(down&&Math.abs(d-I.r)<=30)lock=1;return lock&&d?out(u/d*I.r,v/d*I.r):null;}
 const T=[I.A,I.B,0,180],rl=I.r*1.05;
 if(down){lock=null;if(d<=30)lock={pend:1};else{let best=null,bd=34;for(const t of T){const th=t*Math.PI/180,C=Math.cos(th),S=-Math.sin(th),L=Math.max(0,Math.min(rl,u*C+v*S)),dd=Math.hypot(u-L*C,v-L*S);if(dd<bd){bd=dd;best=t;}}if(best!=null)lock={t:best};}}
 if(!lock)return null;
 if(lock.pend){if(d<=35)return out(0,0);const ang=Math.atan2(-v,u)*180/Math.PI;let best=T[0];for(const t of T)if(Math.abs(ang-t)<Math.abs(ang-best))best=t;lock={t:best};}
 const th=lock.t*Math.PI/180,C=Math.cos(th),S=-Math.sin(th),len=Math.max(0,Math.min(rl,u*C+v*S));return out(len*C,len*S);};
// Graph: tap two points to draw a straight or slanted line; points snap to the grid.
function graph(){widget('Graph XY','<svg data-g viewBox="-11 -11 22 22" style="width:min(360px,80vw);aspect-ratio:1;background:var(--tc);border-radius:10px;touch-action:none;display:block"></svg><p data-e style="min-height:20px;margin:6px 0">Do points par tap karein</p><button data-u>Undo</button> <button data-c>Saaf</button> <button data-b>Board par daalo</button>','cursor:default',w=>{
 const svg=w.querySelector('svg'),info=w.querySelector('[data-e]');let lines=[],first=null;
 const L=(a,b,c,d,col,t)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${col}" stroke-width="${t}"/>`;
 const draw=()=>{let h='';for(let i=-10;i<=10;i++){h+=L(i,-10,i,10,'var(--tl)',.04)+L(-10,i,10,i,'var(--tl)',.04);if(i&&i%2===0)h+=`<text x="${i}" y=".9" font-size=".7" text-anchor="middle" fill="currentColor">${i}</text><text x="-.3" y="${-i+.25}" font-size=".7" text-anchor="end" fill="currentColor">${i}</text>`;}
  h+=L(-10,0,10,0,'currentColor',.1)+L(0,-10,0,10,'currentColor',.1);for(const [a,b] of lines)h+=L(a[0],-a[1],b[0],-b[1],'#3b82f6',.18)+`<circle cx="${a[0]}" cy="${-a[1]}" r=".25" fill="#f59e0b"/><circle cx="${b[0]}" cy="${-b[1]}" r=".25" fill="#f59e0b"/>`;if(first)h+=`<circle cx="${first[0]}" cy="${-first[1]}" r=".3" fill="#f59e0b"/>`;svg.innerHTML=h;};
 svg.onpointerdown=e=>{e.stopPropagation();const r=appRect(svg),f=v=>Math.max(-10,Math.min(10,Math.round(v*22-11))),p=[f((e.clientX-r.left)/r.width),-f((e.clientY-r.top)/r.height)||0];
  if(!first){first=p;info.textContent='Pehla point ('+p+')';}else if(p+''!==first+''){const dx=p[0]-first[0],dy=p[1]-first[1],m=+(dy/dx).toFixed(2),c=+(first[1]-dy/dx*first[0]).toFixed(2);info.textContent=dx?!dy?`y = ${p[1]} (seedhi leti line)`:`y = ${m}x ${c<0?'−':'+'} ${Math.abs(c)}  (slope ${m})`:`x = ${p[0]} (seedhi khadi line)`;lines.push([first,p]);first=null;}draw();};
 w.querySelector('[data-u]').onclick=()=>{first?first=null:lines.pop();draw();};w.querySelector('[data-c]').onclick=()=>{lines=[];first=null;draw();};
 w.querySelector('[data-b]').onclick=()=>picture('Graph',528,528,g=>{const X=v=>264+v*24,Y=v=>264-v*24;g.lineWidth=1;g.strokeStyle='#d1d5db';for(let i=-10;i<=10;i++){line(g,X(i),24,X(i),504);line(g,24,Y(i),504,Y(i));}g.lineWidth=3;g.strokeStyle='#111';line(g,24,264,504,264);line(g,264,24,264,504);g.strokeStyle='#2563eb';for(const [a,b] of lines)line(g,X(a[0]),Y(a[1]),X(b[0]),Y(b[1]));});
 draw();});}

// ---- Pahade (multiplication tables) / blank table ----
function pahade(){widget('Pahade / Table',
 `<div class="ph-tabs" role="tablist" aria-label="Table type"><button data-tab="p" role="tab" aria-selected="true">Pahade (Tables)</button><button data-tab="t" role="tab" aria-selected="false">Khali Table (Blank)</button></div>
 <div data-pane="p"><div class="ph-group"><strong>Quick select (range)</strong><div class="ph-presets"><button data-pre="1-10" aria-pressed="true">1–10</button><button data-pre="11-20" aria-pressed="false">11–20</button><button data-pre="21-30" aria-pressed="false">21–30</button><button data-pre="2-5" aria-pressed="false">2–5</button></div></div>
 <div class="ph-group"><strong>Pahade range (from – to)</strong><div class="ph-range"><label>Se (From)<input data-from aria-label="From" type="number" min="1" max="100" value="1"></label><label>Tak (To)<input data-to aria-label="To" type="number" min="1" max="100" value="10"></label></div></div>
 <label class="ph-group ph-label">Har pahada (multiples)<input data-upto type="number" min="1" max="100" value="10"><small>1 se is number tak</small></label>
 <label class="ph-group ph-label">Sirf yeh pahade (custom numbers, optional)<input data-list placeholder="Jaise: 7, 12, 15, 25"></label>
 <label class="ph-check"><input type="checkbox" data-rate> Dar (rate) ke hisab se</label>
 <div data-ratebox class="ph-range" style="display:none"><label>Cheez / unit<input data-unit value="kg"></label><label>Paisa<input data-cur value="₹"></label></div>
 <div class="ph-preview-title"><strong>Table Preview (Purvalokan)</strong><span data-count></span></div><div data-prev class="ph-preview"></div>
 <button data-add class="ph-primary">＋ &nbsp;Board par daalo</button></div>
 <div data-pane="t" style="display:none"><div class="ph-range"><label>Rows<input data-r type="number" min="1" max="30" value="5"></label><label>Columns<input data-c type="number" min="1" max="12" value="4"></label></div><label class="ph-check"><input type="checkbox" data-head checked> Upar heading wali row mota karein</label><button data-addt class="ph-primary">＋ &nbsp;Table board par daalo</button></div>`,
 'cursor:default;top:78px;width:min(480px,94vw);max-height:calc(100dvh - 100px);overflow:auto',w=>{
 w.classList.add('pahade-widget');
 const q=k=>w.querySelector(k),num=(k,d,lo,hi)=>Math.max(lo,Math.min(hi,Math.floor(+q(k).value)||d));
 const tabs=w.querySelectorAll('[data-tab]');tabs.forEach(b=>b.onclick=()=>{tabs.forEach(x=>x.setAttribute('aria-selected',String(x===b)));w.querySelector('[data-pane="p"]').style.display=b.dataset.tab==='p'?'block':'none';w.querySelector('[data-pane="t"]').style.display=b.dataset.tab==='t'?'block':'none';});
 const list=()=>{const txt=q('[data-list]').value.trim();let t=[];if(txt)t=txt.split(/[,\s;]+/).map(Number).filter(v=>Number.isFinite(v)&&v>=1&&v<=1000).map(Math.floor);else{let a=num('[data-from]',1,1,100),b=num('[data-to]',10,1,100);if(a>b)[a,b]=[b,a];for(let i=a;i<=b;i++)t.push(i);}return [...new Set(t)].slice(0,40);};
 const rate=()=>q('[data-rate]').checked,unit=()=>q('[data-unit]').value.trim()||'kg',cur=()=>q('[data-cur]').value.trim()||'₹';
 const head=t=>rate()?cur()+t+' per '+unit():t+' ka pahada';
 const rows=t=>{const n=num('[data-upto]',10,1,100),o=[];for(let i=1;i<=n;i++)o.push(rate()?i+' '+unit()+' = '+cur()+(i*t):t+' × '+i+' = '+(t*i));return o;};
 const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const show=()=>{q('[data-count]').textContent=list().length+' selected';q('[data-ratebox]').style.display=rate()?'grid':'none';q('[data-prev]').innerHTML=list().map(t=>'<div style="background:var(--ph-card);border:1px solid var(--ph-outline);border-radius:8px;padding:6px 8px;color:var(--ph-ink)"><b style="color:var(--ph-head)">'+escapeText(head(t))+'</b><br>'+rows(t).map(escapeText).join('<br>')+'</div>').join('')||'<i>Koi pahada nahi</i>';};
 w.addEventListener('input',show);w.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{w.querySelectorAll('[data-pre]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));const [a,c]=b.dataset.pre.split('-');q('[data-list]').value='';q('[data-from]').value=a;q('[data-to]').value=c;show();});
 q('[data-add]').onclick=()=>{const T=list();if(!T.length)return;const N=num('[data-upto]',10,1,100),cols=Math.min(5,T.length),bw=rate()?270:230,bh=70+N*34,rws=Math.ceil(T.length/cols),dark=document.documentElement.dataset.uiTheme==='dark',colors=dark?{page:'#111827',card:'#1b2430',outline:'#586b88',head:'#a9c5ff',ink:'#f1f5fb',row:'#28364c'}:{page:'#ffffff',card:'#eef4ff',outline:'#93b4ee',head:'#1d4ed8',ink:'#0f172a',row:'#e0e9fb'};
  picture('Pahade',cols*bw+20,rws*bh+20,g=>{g.fillStyle=colors.page;g.fillRect(0,0,cols*bw+20,rws*bh+20);T.forEach((t,i)=>{const x=10+(i%cols)*bw,y=10+Math.floor(i/cols)*bh;g.fillStyle=colors.card;g.fillRect(x,y,bw-12,bh-12);g.strokeStyle=colors.outline;g.lineWidth=2;g.strokeRect(x,y,bw-12,bh-12);g.fillStyle=colors.head;g.font='bold 26px sans-serif';g.fillText(head(t),x+14,y+38);const R=rows(t);g.font='24px sans-serif';R.forEach((l,j)=>{g.fillStyle=colors.ink;if(j%2){g.fillStyle=colors.row;g.fillRect(x+6,y+50+j*34-2,bw-24,32);g.fillStyle=colors.ink;}g.fillText(l,x+14,y+76+j*34);});});});};
 q('[data-addt]').onclick=()=>{const R=num('[data-r]',5,1,30),C=num('[data-c]',4,1,12),cw=Math.max(90,Math.min(180,Math.floor(900/C))),ch=60,hd=q('[data-head]').checked,dark=document.documentElement.dataset.uiTheme==='dark',pageColor=dark?'#111827':'#ffffff',gridColor=dark?'#a7b6ca':'#1f2937';
  picture('Table',C*cw+11,R*ch+11,g=>{g.fillStyle=pageColor;g.fillRect(0,0,C*cw+11,R*ch+11);g.lineWidth=3;g.strokeStyle=gridColor;if(hd){g.fillStyle=dark?'#263b57':'#dbeafe';g.fillRect(5,5,C*cw,ch);g.fillStyle=dark?'#f1f5fb':'#1f2937';}for(let i=0;i<=C;i++)line(g,5+i*cw,5,5+i*cw,5+R*ch);for(let i=0;i<=R;i++)line(g,5,5+i*ch,5+C*cw,5+i*ch);if(hd){g.strokeStyle=gridColor;g.lineWidth=6;line(g,5,5+ch,5+C*cw,5+ch);}});};
 show();});}
// ---- more board helpers ----
function paper(kind){picture(kind==='g'?'Graph paper':'Lined paper',700,700,g=>{g.lineWidth=1;g.strokeStyle='#bcd3ee';if(kind==='g'){for(let i=0;i<=700;i+=20){g.lineWidth=i%100?1:2;g.strokeStyle=i%100?'#cfe0f3':'#8fb4de';line(g,i,0,i,700);line(g,0,i,700,i);}}else{g.strokeStyle='#bcd3ee';for(let y=60;y<700;y+=40)line(g,0,y,700,y);g.strokeStyle='#f19999';g.lineWidth=2;line(g,70,0,70,700);}});}
function clockTool(){widget('Clock','<svg data-s viewBox="-110 -110 220 220" style="width:200px;height:200px;display:block;margin:auto;background:var(--tc);border-radius:50%"></svg><p style="text-align:center;margin:8px 0"><input data-h type="number" min="1" max="12" value="3" style="width:56px"> : <input data-m type="number" min="0" max="59" value="0" style="width:56px"></p><button data-b style="width:100%">Board par daalo</button>','text-align:center',w=>{const q=k=>w.querySelector(k);
 const draw=(h,m,svg)=>{let o='<circle r="100" fill="#fff" stroke="#1f2937" stroke-width="4"/>';for(let i=0;i<60;i++){const a=i*Math.PI/30,l=i%5?4:10;o+=`<line x1="${Math.sin(a)*(100-l)}" y1="${-Math.cos(a)*(100-l)}" x2="${Math.sin(a)*98}" y2="${-Math.cos(a)*98}" stroke="#1f2937" stroke-width="${i%5?1:3}"/>`;}for(let i=1;i<=12;i++){const a=i*Math.PI/6;o+=`<text x="${Math.sin(a)*76}" y="${-Math.cos(a)*76+7}" font-size="20" text-anchor="middle" font-weight="700" fill="#1f2937">${i}</text>`;}const ha=((h%12)+m/60)*Math.PI/6,ma=m*Math.PI/30;o+=`<line x1="0" y1="0" x2="${Math.sin(ha)*52}" y2="${-Math.cos(ha)*52}" stroke="#1f2937" stroke-width="7" stroke-linecap="round"/><line x1="0" y1="0" x2="${Math.sin(ma)*80}" y2="${-Math.cos(ma)*80}" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/><circle r="5" fill="#ef4444"/>`;svg.innerHTML=o;};
 const go=()=>draw(Math.max(1,Math.min(12,+q('[data-h]').value||12)),Math.max(0,Math.min(59,+q('[data-m]').value||0)),q('[data-s]'));w.addEventListener('input',go);go();
 q('[data-b]').onclick=()=>{const h=Math.max(1,Math.min(12,+q('[data-h]').value||12)),m=Math.max(0,Math.min(59,+q('[data-m]').value||0)),svg=q('[data-s]').cloneNode(true);draw(h,m,svg);const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=440;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,440,440);g.drawImage(img,0,0,440,440);window.mpAddImage(c.toDataURL('image/jpeg',.85),'Clock');};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220" width="440" height="440">'+svg.innerHTML+'</svg>');};});}
function shapesTool(){const S={Triangle:[[0,-1],[.95,.8],[-.95,.8]],Square:[[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]],Rectangle:[[-1,-.6],[1,-.6],[1,.6],[-1,.6]],Pentagon:5,Hexagon:6,Star:'star',Circle:'circle',Arrow:[[-1,-.25],[.2,-.25],[.2,-.7],[1,0],[.2,.7],[.2,.25],[-1,.25]]};
 widget('Shapes','<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">'+Object.keys(S).map(k=>'<button data-k="'+k+'" style="font-size:11px">'+k+'</button>').join('')+'</div><label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:13px"><input type="checkbox" data-f> Rang bharo</label>','',w=>{const add=k=>{const f=w.querySelector('[data-f]').checked,def=S[k];picture(k,400,400,g=>{g.lineWidth=5;g.strokeStyle='#2563eb';g.fillStyle='#bfdbfe';g.translate(200,200);g.scale(160,160);g.beginPath();if(def==='circle')g.arc(0,0,1,0,7);else if(def==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.45:1;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}g.closePath();}else{const pts=typeof def==='number'?[...Array(def).keys()].map(i=>[Math.cos(-Math.PI/2+i*2*Math.PI/def),Math.sin(-Math.PI/2+i*2*Math.PI/def)]):def;pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.closePath();}g.setTransform(1,0,0,1,0,0);if(f)g.fill();g.save();g.translate(200,200);g.scale(160,160);g.lineWidth=5/160;g.stroke();g.restore();});};w.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>add(b.dataset.k));});}
function fractionTool(){widget('Fraction','<p style="margin:4px 0;font-size:13px"><input data-n type="number" min="0" max="24" value="3" style="width:56px"> / <input data-d type="number" min="1" max="24" value="8" style="width:56px"></p><svg data-s viewBox="0 0 240 40" style="width:240px;display:block;background:var(--tc);border-radius:6px"></svg><label style="display:flex;gap:8px;margin:8px 0;font-size:13px"><input type="checkbox" data-c> Gola (pie) dikhayein</label><button data-b style="width:100%">Board par daalo</button>','',w=>{const q=k=>w.querySelector(k),vals=()=>{const d=Math.max(1,Math.min(24,+q('[data-d]').value||1));return [Math.max(0,Math.min(d,+q('[data-n]').value||0)),d];};
 const prev=()=>{const [n,d]=vals();let o='';for(let i=0;i<d;i++)o+=`<rect x="${4+i*232/d}" y="4" width="${232/d}" height="32" fill="${i<n?'#3b82f6':'#fff'}" stroke="#1f2937" stroke-width="1.5"/>`;q('[data-s]').innerHTML=o;};w.addEventListener('input',prev);prev();
 q('[data-b]').onclick=()=>{const [n,d]=vals(),pie=q('[data-c]').checked;picture('Fraction '+n+'/'+d,pie?360:620,pie?400:200,g=>{g.lineWidth=3;if(pie){for(let i=0;i<d;i++){g.beginPath();g.moveTo(180,170);g.arc(180,170,150,-Math.PI/2+i*2*Math.PI/d,-Math.PI/2+(i+1)*2*Math.PI/d);g.closePath();g.fillStyle=i<n?'#3b82f6':'#fff';g.fill();g.stroke();}g.fillStyle='#111';g.font='bold 34px sans-serif';g.fillText(n+' / '+d,125,388);}else{for(let i=0;i<d;i++){g.fillStyle=i<n?'#3b82f6':'#fff';g.fillRect(10+i*600/d,40,600/d,100);g.strokeRect(10+i*600/d,40,600/d,100);}g.fillStyle='#111';g.font='bold 34px sans-serif';g.fillText(n+' / '+d,265,185);}});};});}
function calendarTool(){const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),names=['Rav','Som','Mang','Budh','Guru','Shuk','Shani'];
 picture('Calendar',700,560,g=>{g.fillStyle='#1d4ed8';g.fillRect(0,0,700,70);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.fillText(now.toLocaleString('en-IN',{month:'long',year:'numeric'}),20,46);g.fillStyle='#111827';g.font='bold 20px sans-serif';names.forEach((n,i)=>g.fillText(n,20+i*97,100));g.font='26px sans-serif';g.lineWidth=1;g.strokeStyle='#cbd5e1';for(let d=1;d<=days;d++){const p=first+d-1,cx=(p%7)*97+10,cy=115+Math.floor(p/7)*70;g.strokeRect(cx,cy,92,66);if(d===now.getDate()){g.fillStyle='#fde68a';g.fillRect(cx+1,cy+1,90,64);}g.fillStyle=p%7===0?'#dc2626':'#111827';g.fillText(d,cx+8,cy+34);}});}
function qrTool(){widget('QR code','<input data-t placeholder="Link ya text" style="width:100%;margin:6px 0"><button data-b style="width:100%">Board par QR daalo</button><p data-e style="font-size:12px;margin:6px 0"></p>','',w=>{w.querySelector('[data-b]').onclick=()=>{const t=w.querySelector('[data-t]').value.trim(),e=w.querySelector('[data-e]');if(!t){e.textContent='Pehle link likhein';return;}if(!window.QRCode){e.textContent='QR engine load nahi hua';return;}const box=document.createElement('div');box.style.cssText='position:fixed;left:-999px;top:0';document.body.appendChild(box);try{new QRCode(box,{text:t,width:360,height:360,correctLevel:QRCode.CorrectLevel.M});const cv=box.querySelector('canvas'),im=box.querySelector('img');setTimeout(()=>{const src=cv&&cv.width?cv.toDataURL('image/png'):im&&im.src;box.remove();if(!src){e.textContent='QR nahi ban saka';return;}const c=document.createElement('canvas');c.width=c.height=420;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,420,420);const i=new Image();i.onload=()=>{g.drawImage(i,30,30,360,360);window.mpAddImage(c.toDataURL('image/jpeg',.95),'QR code');e.textContent='Board par daal diya';};i.src=src;},60);}catch(x){box.remove();e.textContent='QR nahi ban saka';}};});}
function randomIndex(length){
 if(length<2)return 0;
 if(window.crypto?.getRandomValues){
  const range=0x100000000,limit=range-range%length,buffer=new Uint32Array(1);
  do{window.crypto.getRandomValues(buffer);}while(buffer[0]>=limit);
  return buffer[0]%length;
 }
 return Math.floor(Math.random()*length);
}
function pickName(){widget('Random naam','<textarea data-l rows="5" placeholder="Har line mein ek naam" style="width:100%;margin:6px 0;background:var(--tc);color:var(--tf);border:1px solid var(--tl);border-radius:8px"></textarea><p style="font-size:12px;margin:0 0 6px;opacity:.75">Har baar sabhi naam mein se naya random chayan hoga; naam dobara aa sakta hai.</p><div data-v style="font-size:34px;min-height:48px;text-align:center;font-weight:800">?</div><button data-r>Random naam chunein</button> <button data-c>Reset</button>','text-align:center',w=>{const q=k=>w.querySelector(k);q('[data-r]').onclick=()=>{const all=q('[data-l]').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!all.length){q('[data-v]').textContent='Naam likhein';return;}const chosen=all[randomIndex(all.length)];q('[data-v]').textContent=chosen.charAt(0).toLocaleUpperCase()+chosen.slice(1);};q('[data-c]').onclick=()=>{q('[data-v]').textContent='?';};});}
function vennTool(){
 widget('Venn diagram',
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0"><label style="font-size:12px">Circle A<input data-label-a value="A" aria-label="Circle A label" style="width:100%;margin-top:3px"></label><label style="font-size:12px">Circle B<input data-label-b value="B" aria-label="Circle B label" style="width:100%;margin-top:3px"></label><label style="font-size:12px;grid-column:1/-1">Fill color<input data-color type="color" value="#60a5fa" aria-label="Selected fill color" style="display:block;width:100%;height:34px;margin-top:3px;padding:2px"></label></div>'+
  '<canvas data-venn width="560" height="360" role="img" aria-label="Interactive Venn diagram. Tap a circle area to fill it with the selected color." style="display:block;width:100%;height:auto;border:1px solid var(--tl);border-radius:10px;background:#fff;touch-action:manipulation;cursor:crosshair"></canvas>'+
  '<p data-status aria-live="polite" style="font-size:12px;margin:6px 0">Choose a color, then tap A only, the overlap, or B only.</p><div style="display:flex;gap:6px"><button data-clear style="flex:1">Clear fills</button><button data-add style="flex:1;font-weight:700;background:#2563eb;color:#fff;border-color:#2563eb">Add to board</button></div>',
  'width:min(440px,94vw);max-height:calc(100vh - 90px);overflow:auto',w=>{
   const canvas=w.querySelector('[data-venn]'),ctx=canvas.getContext('2d'),q=s=>w.querySelector(s);
   const A={x:215,y:185,r:138},B={x:345,y:185,r:138},fills={aOnly:null,overlap:null,bOnly:null};
   const circle=(g,c)=>{g.beginPath();g.arc(c.x,c.y,c.r,0,Math.PI*2);};
   function paintRegion(key,color){
    if(!color)return;
    const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;const g=layer.getContext('2d');
    g.fillStyle=color;g.fillRect(0,0,layer.width,layer.height);
    g.globalCompositeOperation='destination-in';g.fillStyle='#fff';
    if(key==='aOnly'||key==='overlap')circle(g,A);else circle(g,B);g.fill();
    if(key==='aOnly'){g.globalCompositeOperation='destination-out';circle(g,B);g.fill();}
    else if(key==='bOnly'){g.globalCompositeOperation='destination-out';circle(g,A);g.fill();}
    else{g.globalCompositeOperation='destination-in';circle(g,B);g.fill();}
    ctx.drawImage(layer,0,0);
   }
   function render(){
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(const key of ['aOnly','bOnly','overlap'])paintRegion(key,fills[key]);
    ctx.lineWidth=4;ctx.strokeStyle='#27364b';circle(ctx,A);ctx.stroke();circle(ctx,B);ctx.stroke();
    ctx.fillStyle='#172033';ctx.font='700 25px system-ui,sans-serif';ctx.textAlign='center';
    ctx.fillText(q('[data-label-a]').value.trim().slice(0,32)||'A',A.x,A.y-A.r-16);
    ctx.fillText(q('[data-label-b]').value.trim().slice(0,32)||'B',B.x,B.y-B.r-16);
   }
   const zoneName={aOnly:'A-only area',overlap:'overlap area',bOnly:'B-only area'};
   canvas.addEventListener('pointerdown',e=>e.stopPropagation());
   canvas.addEventListener('click',e=>{
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
    const inA=Math.hypot(x-A.x,y-A.y)<=A.r,inB=Math.hypot(x-B.x,y-B.y)<=B.r;
    const key=inA&&inB?'overlap':inA?'aOnly':inB?'bOnly':'';
    if(!key){q('[data-status]').textContent='Tap inside one of the circles to fill a region.';return;}
    fills[key]=q('[data-color]').value;render();q('[data-status]').textContent=zoneName[key]+' filled. Tap another region or choose a new color.';
   });
   q('[data-label-a]').addEventListener('input',render);q('[data-label-b]').addEventListener('input',render);
   q('[data-clear]').onclick=()=>{fills.aOnly=fills.overlap=fills.bOnly=null;render();q('[data-status]').textContent='All region fills cleared.';};
   q('[data-add]').onclick=()=>{const added=window.mpAddImage?.(canvas.toDataURL('image/jpeg',.9),'Venn diagram');q('[data-status]').textContent=added?'Venn diagram added to the board.':'Could not add it. Open a board and try again.';};
   render();
  });
}
function scoreTool(){widget('Scoreboard','<div style="display:flex;gap:14px;justify-content:center">'+[0,1].map(i=>'<div style="text-align:center"><input data-n="'+i+'" value="Team '+'AB'[i]+'" style="width:92px;text-align:center;margin-bottom:6px"><div data-s="'+i+'" style="font-size:48px;font-weight:800">0</div><button data-p="'+i+'">+1</button> <button data-m="'+i+'">−1</button></div>').join('')+'</div><p style="text-align:center;margin:8px 0 0"><button data-z>Reset</button></p>','',w=>{const sc=[0,0],show=()=>sc.forEach((v,i)=>w.querySelector('[data-s="'+i+'"]').textContent=v);w.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{sc[+b.dataset.p]++;show();});w.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{sc[+b.dataset.m]--;show();});w.querySelector('[data-z]').onclick=()=>{sc[0]=sc[1]=0;show();};});}
const toolIconPaths={
 Timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3M18 5l1.5-1.5"/>',
 Scale:'<path d="M4 20h16M7 20l2-15h6l2 15M8 9h8M7.5 13h9"/>',
 Protractor:'<path d="M3 19a9 9 0 0 1 18 0zM12 10v2M7 12l1 1M17 12l-1 1M5 16l2 1M19 16l-2 1"/>',
 Compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.3 5.2-4.7 1.8 2-4.8zM12 3v2M21 12h-2"/>',
 Calculator:'<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M7 6h10v3H7zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/>',
 Laser:'<circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
 Spotlight:'<path d="M8 3h8l2 8H6zM8 11l-3 9M16 11l3 9M9 15h6"/>',
 Parda:'<path d="M4 3h16v18H4zM4 3l5 5-5 5 5 5-5 3M20 3l-5 5 5 5-5 5 5 3"/>',
 Paasa:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8" cy="8" r="1" fill="currentColor"/><circle cx="16" cy="8" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/>',
 Coin:'<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.7-.7-1.6-1-2.8-1-1.7 0-2.7.8-2.7 2s1 1.8 2.7 2.2 2.8 1 2.8 2.2-1.1 2.2-2.9 2.2c-1.2 0-2.3-.4-3.1-1.2M12 5.5v13"/>',
 'Lucky number':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7M19 5h-4M19 5v4"/>',
 'Full screen':'<path d="M8 3H4v4M16 3h4v4M20 16v5h-5M4 16v5h4"/>',
 'ChatGPT & Gemini':'<path d="M12 3 14 9l6 3-6 2-2 7-2-7-6-2 6-3zM19 3v4M17 5h4"/>',
 'Sticky note':'<path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h5"/>',
 'Pahade / Table':'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16M3 9h18M3 14h18"/>',
 'Graph XY':'<path d="M4 20V4M4 20h17M7 16l4-5 3 2 5-7M16 6h3v3"/>',
 'Number line':'<path d="M3 12h18M18 9l3 3-3 3M6 9v6M10 10v4M14 10v4"/>',
 Venn:'<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
 'Graph paper':'<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
 'Lined paper':'<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h8"/>',
 Clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M9 2h6"/>',
 Shapes:'<path d="m12 3 9 16H3z"/><circle cx="7" cy="8" r="3"/>',
 Fraction:'<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6M12 3v9h9"/>',
 Calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 17h2"/>',
 'QR code':'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14v2M17 19h4v2h-4zM19 18v1"/>',
 'Random naam':'<path d="M4 5h16M4 12h10M4 19h16M17 9l3 3-3 3"/>',
 Scoreboard:'<path d="M5 3h14v12H5zM8 7h2v4H8zM11 5h2v6h-2zM14 8h2v3h-2zM12 15v6M8 21h8"/>',
 'Mind map':'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m10 10-4-4M14 10l4-4M10 14l-4 4M14 14l4 4"/>'
};
const makeToolIcon=(name,fallback)=>'<span class="tw-tool-emoji" aria-hidden="true">'+fallback+'</span>';
const tools={
 Timer:['⏱️',()=>widget('Timer','<div data-d style="width:150px;height:150px;border-radius:50%;margin:auto;display:grid;place-items:center;background:conic-gradient(#3b82f6 0deg,var(--tc) 0)"><b data-t style="width:126px;height:126px;border-radius:50%;background:var(--tb);display:grid;place-items:center;font-size:32px">00:00</b></div><p><button data-m="60">1 min</button> <button data-m="300">5 min</button> <button data-m="600">10 min</button></p><button data-s>Start / Stop</button> <button data-r>Reset</button>','text-align:center',w=>{let total=0,sec=0,id=0;const q=k=>w.querySelector(k),stop=()=>{clearInterval(id);id=0;},show=()=>{q('[data-t]').textContent=[sec/60|0,sec%60].map(v=>String(v).padStart(2,'0')).join(':');q('[data-d]').style.background=`conic-gradient(#3b82f6 ${total?sec/total*360:0}deg,var(--tc) 0)`;};w.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{stop();total=sec=+x.dataset.m;show();});q('[data-s]').onclick=()=>{if(id)return stop();id=setInterval(()=>{if(total){sec--;if(sec<=0){sec=0;stop();q('b').textContent='Time!';}}else sec++;show();},1000);};q('[data-r]').onclick=()=>{stop();total=sec=0;show();};return stop;})],
 Scale:['📏',()=>ruler()],
 Protractor:['📐',()=>instrument('p')],
 Compass:['⭕',()=>instrument('c')],
 Calculator:['🧮',()=>widget('Calculator','<div data-o style="font-size:24px;text-align:right;background:var(--tc);border-radius:10px;padding:8px;margin-bottom:6px;min-height:30px;max-width:226px;overflow:auto">0</div><div class="keys">'+['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','DEL','='].map(k=>'<button>'+k+'</button>').join('')+'</div>','',w=>{let v='';w.querySelector('.keys').onclick=e=>{const k=e.target.textContent;if(e.target.tagName!=='BUTTON')return;if(k==='C')v='';else if(k==='DEL')v=v.slice(0,-1);else if(k==='='){try{v=/^[\d+\-*/(). ]+$/.test(v)&&!v.includes('**')?String(+Function('return ('+v+')')().toFixed(8)):'';}catch(_){v='';}}else v+=k;w.querySelector('[data-o]').textContent=v||'0';};})],
 Laser:['🔴',()=>cover('Laser','cursor:none;touch-action:none',c=>{const d=el('i','position:fixed;width:14px;height:14px;border-radius:9px;background:red;box-shadow:0 0 14px 6px #f008;pointer-events:none');c.appendChild(d);c.onpointermove=c.onpointerdown=e=>{const k=window.mpZoom();d.style.left=e.clientX/k-7+'px';d.style.top=e.clientY/k-7+'px';};})],
 Spotlight:['🔦',()=>cover('Spotlight','touch-action:none;background:#000d',c=>{c.onpointermove=c.onpointerdown=e=>{const k=window.mpZoom();c.style.background=`radial-gradient(circle at ${e.clientX/k}px ${e.clientY/k}px,transparent 110px,#000d 130px)`;};})],
 Parda:['🎭',()=>widget('Parda','<p style="text-align:center">Kheench kar hatayein</p>','width:70vw;height:45vh;cursor:move;color:#fff;background:repeating-linear-gradient(90deg,#7f1234 0 22px,#b3194a 42px,#7f1234 60px)')],
 Paasa:['🎲',()=>widget('Paasa','<div data-z style="display:flex;justify-content:center;align-items:center;gap:28px;min-height:156px;padding:16px;perspective:720px"></div><p data-v style="font-size:20px;margin:4px"></p><button data-r>Roll karein</button> <button data-n>1 / 2 paase</button>','text-align:center',w=>{let count=1,busy=0;const z=w.querySelector('[data-z]'),out=w.querySelector('[data-v]');
  const spots=[[4],[2,6],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]],turn=['0,0','0,-90','-90,0','90,0','0,90','0,180'],place=['rotateY(0deg)','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)'];
  const face=(f,i)=>'<div style="position:absolute;inset:0;background:linear-gradient(145deg,#fff 0%,#f3f6fa 54%,#e2e8f0 100%);border:2px solid #aab7c8;border-radius:13px;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:8px;backface-visibility:hidden;box-shadow:inset 1px 1px 2px #fff,inset -2px -2px 4px #cbd5e1;transform:'+place[i]+' translateZ(42px)">'+[...Array(9).keys()].map(j=>'<i style="margin:auto;width:13px;height:13px;border-radius:50%;background:'+(f.includes(j)?'#25334a':'transparent')+';box-shadow:'+(f.includes(j)?'0 1px 2px #0005':'none')+'"></i>').join('')+'</div>';
  const build=()=>{z.innerHTML=('<div data-c style="width:84px;height:84px;position:relative;flex:none;transform-style:preserve-3d;transform:rotateX(-22deg) rotateY(28deg)">'+spots.map(face).join('')+'</div>').repeat(count);out.textContent='';};
  const roll=()=>{if(busy)return;busy=1;out.textContent='…';const got=[];z.querySelectorAll('[data-c]').forEach(c=>{const n=Math.random()*6|0,[x,y]=turn[n].split(',').map(Number);got.push(n+1);c.animate([{transform:'translateY(0) rotateX(0deg) rotateY(0deg)'},{transform:'translateY(-30px) rotateX(540deg) rotateY(360deg)',offset:.45},{transform:`translateY(0) rotateX(${720+x}deg) rotateY(${720+y}deg)`}],{duration:1200,easing:'cubic-bezier(.2,.7,.3,1)'});c.style.transform=`rotateX(${x}deg) rotateY(${y}deg)`;});setTimeout(()=>{busy=0;out.textContent=got.length>1?got.join(' + ')+' = '+(got[0]+got[1]):got[0];},1200);};
  w.querySelector('[data-r]').onclick=roll;w.querySelector('[data-n]').onclick=()=>{if(busy)return;count=3-count;build();};build();})],
 Coin:['🪙',()=>widget('Coin toss','<div data-c style="width:100px;height:100px;margin:14px auto;border-radius:50%;background:#f6c945;border:6px solid #b98a14;color:#5b4100;display:grid;place-items:center;font-size:20px;font-weight:700">HEAD</div><button data-r>Uchhalein</button>','text-align:center',w=>{const c=w.querySelector('[data-c]');w.querySelector('[data-r]').onclick=()=>{const v=Math.random()<.5?'HEAD':'TAIL';c.textContent='';c.animate([{transform:'rotateX(0)'},{transform:'translateY(-40px) rotateX(900deg)'},{transform:'rotateX(1800deg)'}],{duration:900}).onfinish=()=>c.textContent=v;};})],
 'Lucky number':['🎯',()=>widget('Lucky number','<p>1 se <input data-m type="number" value="40" min="2" style="width:70px"> tak</p><div data-v style="font-size:56px;min-height:70px">?</div><button data-r>Chunein</button> <button data-c>Dobara shuru</button>','text-align:center',w=>{let used=new Set();const q=k=>w.querySelector(k);q('[data-r]').onclick=()=>{const max=Math.min(1000,Math.max(2,Math.floor(+q('[data-m]').value)||40)),left=[...Array(max).keys()].map(i=>i+1).filter(i=>!used.has(i));if(!left.length){q('[data-v]').textContent='Sab ho gaye';return;}const n=left[Math.random()*left.length|0];used.add(n);q('[data-v]').textContent=n;};q('[data-c]').onclick=()=>{used=new Set();q('[data-v]').textContent='?';};})],
 'Full screen':['🖥️',()=>document.getElementById('boardFullscreen').click()],
 'ChatGPT & Gemini':['✦',()=>window.dispatchEvent(new CustomEvent('mobipc-open-ai-chat'))],
 'Sticky note':['🗒️',()=>{const t=prompt('Note likhein');if(t)picture('Sticky note',360,300,g=>{g.fillStyle='#fde68a';g.fillRect(0,0,360,300);g.fillStyle='#111';(t.match(/.{1,26}/g)||[]).slice(0,8).forEach((l,i)=>g.fillText(l,20,45+i*32));});}],
 'Pahade / Table':['▦',()=>pahade()],
 'Graph XY':['📈',()=>graph()],
 'Number line':['↔️',()=>picture('Number line',660,100,g=>{line(g,10,45,650,45);for(let i=-5;i<=5;i++){const x=330+i*60;line(g,x,35,x,55);g.fillText(i,x-7,82);}})],
 Venn:['⭕',()=>vennTool()],
 'Graph paper':['🔲',()=>paper('g')],
 'Lined paper':['📄',()=>paper('l')],
 Clock:['🕒',()=>clockTool()],
 Shapes:['🔷',()=>{const picker=document.getElementById('boardShapeToggle');if(picker)picker.click();else shapesTool();}],
 Fraction:['🍰',()=>fractionTool()],
 Calendar:['📅',()=>calendarTool()],
 'QR code':['▣',()=>qrTool()],
 'Random naam':['🎰',()=>pickName()],
 Scoreboard:['🏆',()=>scoreTool()],
 'Mind map':['🕸️',()=>picture('Mind map',600,400,g=>{[[100,70],[500,70],[100,330],[500,330]].forEach(([x,y])=>{line(g,300,200,x,y);g.fillStyle='#fff';g.beginPath();g.arc(x,y,55,0,7);g.fill();g.stroke();});g.beginPath();g.arc(300,200,75,0,7);g.fill();g.stroke();g.fillStyle='#111';g.fillText('Topic',272,208);})]
};
const panel=el('div','display:none;z-index:9100;touch-action:auto','<div class="tw-panel-head"><b>Class toolbox</b><button data-x aria-label="Close toolbox">×</button></div>');
panel.className='tw board-toolbox-panel';panel.id='boardToolboxPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Classroom toolbox');panel.setAttribute('aria-modal','false');
const closePanel=()=>{panel.style.display='none';t.setAttribute('aria-expanded','false');};
let grid;Object.entries(tools).forEach(([name,[icon,run]],i)=>{if(i===0||name==='Sticky note'||name==='ChatGPT & Gemini'){const heading=name==='ChatGPT & Gemini'?'AI assistants':i?'Board par daalo':'Class ke auzaar';panel.appendChild(el('small','',heading));grid=el('div','');grid.className='tw-tool-grid';panel.appendChild(grid);}const b=el('button','','<span class="tw-tool-icon">'+makeToolIcon(name,icon)+'</span><span class="tw-tool-label"></span>');b.type='button';b.querySelector('.tw-tool-label').textContent=name;b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>{closePanel();run();};grid.appendChild(b);});
const t=el('button','','🧰');t.type='button';t.id='boardToolbox';t.className='secondary board-tool-icon';t.title='Class toolbox';t.setAttribute('aria-label','Open class toolbox');t.setAttribute('aria-controls',panel.id);t.setAttribute('aria-expanded','false');
t.onclick=()=>{const openNow=panel.style.display==='none';if(openNow){panel.style.display='block';t.setAttribute('aria-expanded','true');}else closePanel();};
panel.querySelector('[data-x]').onclick=closePanel;bar.appendChild(t);host.appendChild(panel);
})();
