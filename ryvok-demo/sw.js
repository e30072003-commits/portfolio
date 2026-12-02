const root = new URL('./', self.location.href)
const cacheName = 'portfolio-ryvok-0.65-' + root.pathname
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])))
  self.skipWaiting()
})
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()) })
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if(event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(event.request)
      if(response.ok && response.status===200) await cache.put(event.request, response.clone())
      return response
    } catch (error) {
      const cached = await cache.match(event.request)
      if(cached) return cached
      if(event.request.mode === 'navigate') return (await cache.match(new URL('index.html',root))) || Response.error()
      return Response.error()
    }
  })())
})
