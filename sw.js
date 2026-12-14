/* Offline support for the reader. Every file here is already encrypted, so the cache holds nothing readable.
   Pages and the reader (index.html, app.enc, key.json) come from the network first, so updates show up right away,
   with the cached copy as the fallback offline. Audio, icons and fonts come from the cache first and refresh in the background.
   When audio files are added or renamed, update the AUDIO list below (new files are also cached the first time they play). */
const CACHE='kr-offline-v11';
const CORE=['./','index.html','app.enc','key.json','manifest.webmanifest','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png'];
const AUDIO=['audio/st0.enc','audio/st1.enc','audio/st10.enc','audio/st11.enc','audio/st12.enc','audio/st13.enc','audio/st14.enc','audio/st15.enc','audio/st16.enc','audio/st17.enc','audio/st18.enc','audio/st19.enc','audio/st2.enc','audio/st20.enc','audio/st21.enc','audio/st22.enc','audio/st23.enc','audio/st24.enc','audio/st25.enc','audio/st26.enc','audio/st27.enc','audio/st28.enc','audio/st3.enc','audio/st4.enc','audio/st5.enc','audio/st6.enc','audio/st7.enc','audio/st8.enc','audio/st9.enc','audio/w0.enc','audio/w1.enc','audio/w2.enc','audio/w3.enc','audio/w4.enc','audio/w5.enc','audio/w6.enc','audio/w7.enc','audio/w8.enc','audio/w9.enc','audio/wa.enc','audio/wb.enc','audio/wc.enc','audio/wd.enc','audio/we.enc','audio/wf.enc'];
const FRESH=/\/(index\.html|app\.enc|key\.json|manifest\.webmanifest)?$/;
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(fillAudio))});
/* the login page asks for this on every visit, so audio that failed to download earlier is retried */
self.addEventListener('message',e=>{if(e.data==='fill-audio')e.waitUntil(fillAudio())});

async function fillAudio(){const c=await caches.open(CACHE);
 for(const u of AUDIO){if(await c.match(u))continue;try{const r=await fetch(u);if(r.ok)await c.put(u,r)}catch(x){return}}}

async function networkFirst(req){const c=await caches.open(CACHE);
 const key=req.mode==='navigate'?'./':req;
 try{const r=await Promise.race([fetch(req),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),6000))]);
  if(r.ok)c.put(key,r.clone());return r}
 catch(x){const hit=await c.match(key,{ignoreSearch:true});if(hit)return hit;throw x}}

async function cacheFirst(e){const c=await caches.open(CACHE),req=e.request;
 const hit=await c.match(req,{ignoreSearch:true});
 const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')return c.put(req,r.clone()).then(()=>r);return r});
 if(hit){e.waitUntil(net.catch(()=>{}));return hit}
 return net}

self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin===location.origin){
  if(req.mode==='navigate'||FRESH.test(url.pathname.replace(/^.*?(\/[^/]*)$/,'$1')))e.respondWith(networkFirst(req));
  else e.respondWith(cacheFirst(e))}
 else if(FONTS.test(req.url))e.respondWith(cacheFirst(e));
});
