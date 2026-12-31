// Офлайн-кэш «Небесного каравана»: игра открывается без интернета, а при наличии сети берёт свежую версию.
const CACHE='karavan-v78';
const FILES=['./','index.html','js/gd.js','js/story.js','js/rules.js','js/sndl.js','js/snd.js','js/fxl.js','js/fx.js','js/realm3d.js','js/g3d.js','js/admin32.js','js/earth35.js','js/world35-map.js','js/march35.js','js/world35.js','js/city35.js','js/climate36.js','js/land36.js','js/app.js','js/season.js','js/wings.js','atlas/sky8.webp','js/realms.js','js/book27.js','js/mobile30.js','js/atmosphere28.js','js/atlas.js','js/stage5-data.js','kv3d/models.json','kv3d/anim.json','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','kv/bg/title.webp','kv/terrain/meadow41.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('karavan-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const fresh=e.request.mode==='navigate'||/\.(html|js|webmanifest)$/.test(u.pathname)||u.pathname.endsWith('/');
  e.respondWith((fresh?fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request,{cache:'no-cache'})).then(r=>{if(r.ok&&r.status!==206&&!e.request.headers.has('range')){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{});}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});

