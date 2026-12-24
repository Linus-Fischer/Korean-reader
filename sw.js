/* Offline support for the reader. Every file here is already encrypted, so the cache holds nothing readable.
   Pages and the reader (index.html, app.enc, key.json) come from the network first, so updates show up right away,
   with the saved copy as the fallback when the network or the server fails. Icons and fonts come from the cache first.
   Audio is kept in its own cache under each file's fingerprint, so a release only downloads the audio that changed.
   After changing files in audio/, run: python3 update-audio-list.py  (it rewrites the AUDIO list below).
   CORE only needs a new number when the list of core files or this script changes, not for a new app.enc. */
const CORE_CACHE='kr-core-1',AUDIO_CACHE='kr-audio';
const CORE=['./','index.html','app.enc','key.json','manifest.webmanifest','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png'];
/*AUDIO*/
const AUDIO={
 "audio/st0.enc":"2b70020abe62",
 "audio/st1.enc":"dd75f39f1ff6",
 "audio/st10.enc":"04e653e0ec2e",
 "audio/st11.enc":"ce1be580c1ef",
 "audio/st12.enc":"bce38672d169",
 "audio/st13.enc":"2b401ec50425",
 "audio/st14.enc":"37713472d0a0",
 "audio/st15.enc":"027ee8dda807",
 "audio/st16.enc":"5913111a015b",
 "audio/st17.enc":"6fd5c45a2fb5",
 "audio/st18.enc":"c9f842a42bd9",
 "audio/st19.enc":"37bddb4e16a4",
 "audio/st2.enc":"a90183ef4ac9",
 "audio/st20.enc":"20f2b31a6c15",
 "audio/st21.enc":"93d2520b1f2c",
 "audio/st22.enc":"3cea63647b14",
 "audio/st23.enc":"7e896771b4aa",
 "audio/st24.enc":"93f797b0eb63",
 "audio/st25.enc":"6a1dd17073c0",
 "audio/st26.enc":"8208ebf20dfc",
 "audio/st27.enc":"d0adbcd946ce",
 "audio/st28.enc":"ba27919a5bed",
 "audio/st29.enc":"fb9adf494d5c",
 "audio/st3.enc":"bf759265909c",
 "audio/st30.enc":"b1068848f492",
 "audio/st31.enc":"1421c90dabba",
 "audio/st32.enc":"80bdd9488e57",
 "audio/st33.enc":"e48f67101523",
 "audio/st34.enc":"b16a8b645bd8",
 "audio/st35.enc":"73f095208b50",
 "audio/st36.enc":"4cec657e3cbb",
 "audio/st4.enc":"fd17f1b552e8",
 "audio/st5.enc":"906705bab19c",
 "audio/st6.enc":"040edb9aef2b",
 "audio/st7.enc":"11a8c7b92bde",
 "audio/st8.enc":"b6aa4c025a82",
 "audio/st9.enc":"41f5543957ed",
 "audio/w0.enc":"0b2929c48bbd",
 "audio/w1.enc":"d4df5271351f",
 "audio/w2.enc":"3f7b7c338d69",
 "audio/w3.enc":"781298aa6b4b",
 "audio/w4.enc":"1eb22fe0f74e",
 "audio/w5.enc":"c3230660033d",
 "audio/w6.enc":"0992c78090ee",
 "audio/w7.enc":"0303f6a0caee",
 "audio/w8.enc":"65fe6ebfd82f",
 "audio/w9.enc":"e5b86e47e9eb",
 "audio/wa.enc":"8aa7c48129a2",
 "audio/wb.enc":"51614b9af8ba",
 "audio/wc.enc":"0d4d3c5e2457",
 "audio/wd.enc":"bb130ee5b694",
 "audio/we.enc":"2fcae0390225",
 "audio/wf.enc":"85329951b80b"
};
/*ENDAUDIO*/
const FRESH=/\/(index\.html|app\.enc|key\.json|manifest\.webmanifest)?$/;
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const akey=u=>new URL(u+'?v='+AUDIO[u],self.registration.scope).href;
const print=async buf=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,12);
/* a server error, or a web page where a data file should be (a Wi-Fi sign-in page), is not an answer */
const good=(r,page)=>r.ok&&(page||!/text\/html/.test(r.headers.get('content-type')||''));

self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE_CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(adopt().then(()=>caches.keys()).then(ks=>Promise.all(ks.filter(k=>k!==CORE_CACHE&&k!==AUDIO_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>{fillAudio()}))});
/* the login page asks for this on every visit, so audio that failed to download earlier is retried */
self.addEventListener('message',e=>{if(e.data==='fill-audio')e.waitUntil(fillAudio())});

/* take over audio saved by an older version when it is still the current recording */
async function adopt(){try{const c=await caches.open(AUDIO_CACHE);
 for(const k of await caches.keys()){if(!/^kr-offline-/.test(k))continue;const old=await caches.open(k);
  for(const u in AUDIO){if(await c.match(akey(u)))continue;const r=await old.match(u);if(!r)continue;const buf=await r.arrayBuffer();if(await print(buf)===AUDIO[u])await c.put(akey(u),new Response(buf,{headers:r.headers}))}}}catch(x){}}
async function getAudio(u,c){const r=await fetch(akey(u));if(!good(r))return r;const buf=await r.clone().arrayBuffer();if(await print(buf)===AUDIO[u])await c.put(akey(u),new Response(buf,{headers:r.headers}));return r}
let filling=null;
function fillAudio(){return filling=filling||(async()=>{const c=await caches.open(AUDIO_CACHE),want=new Set(Object.keys(AUDIO).map(akey));
 for(const q of await c.keys())if(!want.has(q.url))await c.delete(q);
 for(const u in AUDIO){if(await c.match(akey(u)))continue;try{await getAudio(u,c)}catch(x){return}}})().finally(()=>{filling=null})}
async function audio(u){const c=await caches.open(AUDIO_CACHE);return await c.match(akey(u))||getAudio(u,c)}

async function networkFirst(req){const c=await caches.open(CORE_CACHE),page=req.mode==='navigate';
 const key=page?'./':req,saved=()=>c.match(key,{ignoreSearch:true});
 try{const r=await Promise.race([fetch(req),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),6000))]);
  if(good(r,page||/\/(index\.html)?$/.test(new URL(req.url).pathname))){c.put(key,r.clone());return r}
  return await saved()||r}
 catch(x){const hit=await saved();if(hit)return hit;throw x}}

async function cacheFirst(e){const c=await caches.open(CORE_CACHE),req=e.request;
 const hit=await c.match(req,{ignoreSearch:true});
 const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')return c.put(req,r.clone()).then(()=>r);return r});
 if(hit){e.waitUntil(net.catch(()=>{}));return hit}
 return net}

self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin===location.origin){
  const u=(url.origin+url.pathname).replace(self.registration.scope,'');
  if(AUDIO[u])e.respondWith(audio(u));
  else if(req.mode==='navigate'||FRESH.test(url.pathname.replace(/^.*?(\/[^/]*)$/,'$1')))e.respondWith(networkFirst(req));
  else e.respondWith(cacheFirst(e))}
 else if(FONTS.test(req.url))e.respondWith(cacheFirst(e));
});
