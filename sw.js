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
 "audio/st1.enc":"ed0115d6855c",
 "audio/st10.enc":"0b84d2854a4d",
 "audio/st11.enc":"a0a05c5e707c",
 "audio/st12.enc":"de6da43bb966",
 "audio/st13.enc":"f50dec5c5809",
 "audio/st14.enc":"74f99dcf8e2d",
 "audio/st15.enc":"f0b50958cb7b",
 "audio/st16.enc":"24bb54824987",
 "audio/st17.enc":"938b98bb26fa",
 "audio/st18.enc":"e105d9295ba3",
 "audio/st19.enc":"28fe1281a7d2",
 "audio/st2.enc":"313bc95b664b",
 "audio/st20.enc":"7ffae773c7bc",
 "audio/st21.enc":"7ca0e2779148",
 "audio/st22.enc":"77cb5df128fa",
 "audio/st23.enc":"7e896771b4aa",
 "audio/st24.enc":"93f797b0eb63",
 "audio/st25.enc":"6a1dd17073c0",
 "audio/st26.enc":"8208ebf20dfc",
 "audio/st27.enc":"d0adbcd946ce",
 "audio/st28.enc":"ba27919a5bed",
 "audio/st3.enc":"b66de9fe3d7a",
 "audio/st4.enc":"4d2704f44f56",
 "audio/st5.enc":"bcbbebdaad22",
 "audio/st6.enc":"2fbccfb6b516",
 "audio/st7.enc":"9e4a37b7b64d",
 "audio/st8.enc":"4fc640436fac",
 "audio/st9.enc":"52bbe9b93310",
 "audio/w0.enc":"20ec3f3cb336",
 "audio/w1.enc":"4554a00a2d3d",
 "audio/w2.enc":"c946c1f4f149",
 "audio/w3.enc":"4d01453046de",
 "audio/w4.enc":"341f5f39f1a9",
 "audio/w5.enc":"056788eeec2b",
 "audio/w6.enc":"a8207996d34f",
 "audio/w7.enc":"c7bf2615b887",
 "audio/w8.enc":"39eaea32bae3",
 "audio/w9.enc":"744176806b71",
 "audio/wa.enc":"8aa9ac64cded",
 "audio/wb.enc":"f0a77632a6ab",
 "audio/wc.enc":"3f40b7b136e1",
 "audio/wd.enc":"da18b9a544f7",
 "audio/we.enc":"43013463f1e5",
 "audio/wf.enc":"77352be95ad4"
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
