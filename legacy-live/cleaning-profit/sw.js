const CACHE='cleaning-profit-v1.3.0';
const FILES=['./','./index.html','./style.css','./app.mjs','./pwa.mjs','./core.mjs','./example.mjs','./storage.mjs','./rates.mjs','./icon.svg','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/onest-cyrillic.woff2','./assets/onest-latin.woff2','./assets/manrope-latin.woff2'];
const requestUrl=name=>new URL(name,self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(requestUrl)))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cleaning-profit-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{
 if(event.data?.type==='APPLY_UPDATE'){event.waitUntil(self.skipWaiting());return;}
 if(event.data?.type==='OFFLINE_READY')event.waitUntil(caches.open(CACHE).then(async cache=>{const entries=await Promise.all(FILES.map(f=>cache.match(requestUrl(f))));event.ports?.[0]?.postMessage({ready:entries.every(Boolean)});}).catch(()=>event.ports?.[0]?.postMessage({ready:false})));
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(event.request);if(hit)return hit;
 const base=new URL(self.registration.scope),isAppPage=event.request.mode==='navigate'&&(url.pathname===base.pathname||url.pathname===base.pathname+'index.html');
 // Tracking query parameters must not prevent opening a cached home screen.
 if(isAppPage){const home=await cache.match(requestUrl('./index.html'));if(home)return home;}
 try{return await fetch(event.request);}catch{return new Response('Нет соединения. Откройте калькулятор, когда появится интернет.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
 })());
});
