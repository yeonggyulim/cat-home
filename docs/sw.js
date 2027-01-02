const CACHE='cat-home-685128efcbdd3904',FILES=["./assets/index-CuKtfuBS.css","./assets/index-Dr-7L9QA.js","./assets/kitten-full.glb","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cat-home-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('./index.html',scope))));return}
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r)||await c.match(r,{ignoreSearch:true});return hit||fetch(r)}));
});
