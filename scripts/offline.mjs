import {readdir,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});const result=[];for(const e of entries){const p=join(dir,e.name);if(e.isDirectory())result.push(...await walk(p));else result.push(p);}return result;}
const files=(await walk("out")).filter(p=>p.startsWith("out/_next/static/")||["out/index.html","out/icon.svg","out/manifest.webmanifest"].includes(p)).sort();
const hash=createHash("sha256");for(const file of files){hash.update(file);hash.update(await readFile(file));}
const urls=files.map(p=>p==="out/index.html"?"/":"/"+p.slice(4).replaceAll("\\","/"));
const cache="lexora-shell-"+hash.digest("hex").slice(0,16);
await writeFile("out/sw.js",`const CACHE=${JSON.stringify(cache)},ASSETS=${JSON.stringify(urls)};
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener("message",event=>{if(event.data?.type==="ACTIVATE_UPDATE")event.waitUntil(self.skipWaiting());});
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>{const old=keys.filter(k=>k.startsWith("lexora-shell-")&&k!==CACHE);return Promise.all(old.slice(0,-2).map(k=>caches.delete(k)));}).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const req=event.request,u=new URL(req.url);if(req.method!=="GET"||u.origin!==self.location.origin)return;if(req.mode==="navigate"){event.respondWith(caches.open(CACHE).then(c=>c.match("/")).then(hit=>hit||fetch(req)));return;}if(u.pathname.startsWith("/_next/static/")||ASSETS.includes(u.pathname)){event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(hit=>hit||caches.match(req)).then(hit=>hit||fetch(req)));}});
`);
console.log("Offline shell:",cache,urls.length,"assets");
