// Build an atomic, versioned offline cache containing only public app assets.
// The generated worker is tied to the exact Vite output, including the 3D model.
import { readdir,readFile,writeFile } from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const root='dist';
async function list(dir=''){const ents=await readdir(join(root,dir),{withFileTypes:true});let out=[];for(const e of ents){const p=dir?dir+'/'+e.name:e.name;if(e.isDirectory())out.push(...await list(p));else if(e.name!=='sw.js')out.push(p)}return out.sort()}
const files=await list(),hash=createHash('sha256');
for(const f of files){hash.update(f);hash.update(await readFile(join(root,f)))}
const version=hash.digest('hex').slice(0,16);
await writeFile(join(root,'sw.js'),`const CACHE='cat-home-${version}',FILES=${JSON.stringify(files.map(f=>'./'+f))};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cat-home-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('./index.html',scope))));return}
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r)||await c.match(r,{ignoreSearch:true});return hit||fetch(r)}));
});
`);
