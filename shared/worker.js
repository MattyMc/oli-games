// A release belongs to exactly one application, even on the same GitHub Pages origin.
const scope = self.registration.scope
const prefix = 'game-room:' + scope + ':'
const release = prefix + revision

self.addEventListener('install', event => {
  event.waitUntil(caches.open(release).then(cache => cache.addAll(
    assets.map(file => new Request(new URL(file, scope), { cache: 'reload' }))
  )))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== release)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const url = new URL(request.url)
  // Each nested game has a real entry point. Never answer a game navigation
  // with the selector, or return HTML in place of missing JS.
  if (request.mode === 'navigate' && url.pathname.endsWith('/')) url.pathname += 'index.html'
  event.respondWith((async () => {
    const cache = await caches.open(release)
    return await cache.match(url, { ignoreSearch: true, ignoreVary: true }) || fetch(request)
  })())
})
