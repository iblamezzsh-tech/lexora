/** Pure generator so release behavior can be tested without a browser. */
export function renderWorker(cache, urls) {
  return `const CACHE=${JSON.stringify(cache)},ASSETS=${JSON.stringify(urls)};
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener("message",event=>{if(event.data?.type==="ACTIVATE_UPDATE")event.waitUntil(self.skipWaiting());});
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>{const old=keys.filter(k=>k.startsWith("lexora-shell-")&&k!==CACHE);return Promise.all(old.slice(0,-2).map(k=>caches.delete(k)));}).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const req=event.request,u=new URL(req.url);if(req.method!=="GET"||u.origin!==self.location.origin)return;if(req.mode==="navigate"){event.respondWith(caches.open(CACHE).then(c=>c.match("/")).then(hit=>hit||fetch(req)));return;}if(u.pathname.startsWith("/_next/static/")||ASSETS.includes(u.pathname)){event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(hit=>hit||caches.match(req)).then(hit=>hit||fetch(req)));}});
`;
}
