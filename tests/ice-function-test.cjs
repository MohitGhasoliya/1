const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const source=fs.readFileSync(__dirname+'/../supabase/functions/mobipc-ice/index.ts','utf8');
const js=require('module').stripTypeScriptTypes(source,{mode:'strip'});
const env={MOBIPC_ALLOWED_ORIGIN:'https://test.example',SUPABASE_URL:'https://auth.example',SUPABASE_ANON_KEY:'test-public',MOBIPC_ALLOWED_USER_IDS:'user-a,user-b',TURN_SHARED_SECRET:'test-only-secret',TURN_URLS:'turn:turn.example:3478?transport=udp,turns:turn.example:5349?transport=tcp'};
let handler;const context={Deno:{env:{get:k=>env[k]},serve:f=>handler=f},Response,Request,AbortSignal,crypto:crypto.webcrypto,TextEncoder,Uint8Array,btoa,fetch:async (_url,opts)=>opts.headers.authorization==='Bearer good'?new Response(JSON.stringify({id:'user-a'}),{status:200}):new Response('{}',{status:401})};vm.runInNewContext(js,context);
(async()=>{
 let r=await handler(new Request('https://api.test',{method:'OPTIONS',headers:{Origin:env.MOBIPC_ALLOWED_ORIGIN}}));assert.equal(r.status,204);
 r=await handler(new Request('https://api.test',{method:'POST',headers:{Origin:'https://evil.test',Authorization:'Bearer good'}}));assert.equal(r.status,403);
 r=await handler(new Request('https://api.test',{method:'POST',headers:{Origin:env.MOBIPC_ALLOWED_ORIGIN,Authorization:'Bearer bad'}}));assert.equal(r.status,401);
 const make=()=>new Request('https://api.test',{method:'POST',headers:{Origin:env.MOBIPC_ALLOWED_ORIGIN,Authorization:'Bearer good'}});
 env.MOBIPC_ALLOWED_USER_IDS='other';r=await handler(make());assert.equal(r.status,403);env.MOBIPC_ALLOWED_USER_IDS='user-a';
 r=await handler(make());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');const {iceServers}=await r.json();const turn=iceServers[0];assert.equal(turn.credential,crypto.createHmac('sha1',env.TURN_SHARED_SECRET).update(turn.username).digest('base64'));assert.ok(turn.username.endsWith(':user-a'));assert.equal(turn.urls.length,2);
 env.TURN_SHARED_SECRET='';r=await handler(make());assert.equal(r.status,503);
 console.log('PASS: CORS, preflight, token, allowlist, short-lived TURN HMAC, missing config');
})().catch(e=>{console.error(e);process.exit(1)});
