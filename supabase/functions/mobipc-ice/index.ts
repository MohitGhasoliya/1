// Authenticated, allowlisted coturn REST-credential issuer. Configure secrets in Supabase,
// never in the website or repository. Use a separately deployed, hardened TURN server.
const headersBase = {'Cache-Control':'no-store', 'Vary':'Origin'};
Deno.serve(async (req: Request) => {
 const allowedOrigin = Deno.env.get('MOBIPC_ALLOWED_ORIGIN') || '';
 const origin = req.headers.get('origin') || '';
 const cors: Record<string,string> = {...headersBase};
 if (origin && origin === allowedOrigin) {
  cors['Access-Control-Allow-Origin'] = origin;
  cors['Access-Control-Allow-Headers'] = 'authorization, apikey, content-type, x-client-info';
  cors['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
 }
 const fail = (status: number) => new Response(JSON.stringify({error:'ICE configuration unavailable'}), {status,headers:{...cors,'Content-Type':'application/json'}});
 if (!allowedOrigin || origin !== allowedOrigin) return fail(403);
 if (req.method === 'OPTIONS') return new Response(null,{status:204,headers:cors});
 if (req.method !== 'POST') return fail(405);
 const auth = req.headers.get('authorization') || '';
 if (!/^Bearer \S+$/i.test(auth)) return fail(401);
 const url = Deno.env.get('SUPABASE_URL') || '';
 const anon = Deno.env.get('SUPABASE_ANON_KEY') || '';
 const allowlist = (Deno.env.get('MOBIPC_ALLOWED_USER_IDS') || '').split(',').map(x=>x.trim()).filter(Boolean);
 const turnSecret = Deno.env.get('TURN_SHARED_SECRET') || '';
 const turnUrls = (Deno.env.get('TURN_URLS') || '').split(',').map(x=>x.trim()).filter(Boolean);
 if (!url || !anon || !allowlist.length || !(turnSecret || (Deno.env.get('TURN_USERNAME') && Deno.env.get('TURN_CREDENTIAL'))) || !turnUrls.length || turnUrls.some(x=>!/^turns?:[^\s]+$/i.test(x))) return fail(503);
 try {
  // Validate the bearer token with Supabase Auth, not by decoding its payload.
  const userResponse = await fetch(url + '/auth/v1/user', {headers:{authorization:auth,apikey:anon},signal:AbortSignal.timeout(5000)});
  if (!userResponse.ok) return fail(401);
  const user = await userResponse.json();
  if (typeof user.id !== 'string' || !allowlist.includes(user.id)) return fail(403);
  // Hosted TURN providers give a fixed username and password; use those when set.
  const fixedUser = Deno.env.get('TURN_USERNAME') || '', fixedPass = Deno.env.get('TURN_CREDENTIAL') || '';
  if (fixedUser && fixedPass) return new Response(JSON.stringify({iceServers:[{urls:turnUrls,username:fixedUser,credential:fixedPass}]}),{headers:{...cors,'Content-Type':'application/json'}});
  // coturn use-auth-secret REST mechanism: expiration:user-id and HMAC-SHA1.
  const username = `${Math.floor(Date.now()/1000)+21600}:${user.id}`;
  const key = await crypto.subtle.importKey('raw',new TextEncoder().encode(turnSecret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(username)));
  const credential = btoa(String.fromCharCode(...signature));
  return new Response(JSON.stringify({iceServers:[{urls:turnUrls,username,credential}]}),{headers:{...cors,'Content-Type':'application/json'}});
 } catch (_) { return fail(503); }
});
