// Separate caches for installations sharing an origin, including subdirectories.
const prefix = 'olivers-games-' + self.registration.scope + '-'
const release = prefix + revision
const index = new URL('index.html', self.registration.scope).href

self.addEventListener('install', event => {
  event.waitUntil(caches.open(release).then(cache =>
    cache.addAll(assets.map(file => new Request(file, { cache: 'reload' })))))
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
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(release)
    const key = request.mode === 'navigate' ? index : request
    // These bundled files are identical with or without the Origin header.
    // A server's Vary: Origin would otherwise miss the module and font requests.
    return await cache.match(key, { ignoreSearch: true, ignoreVary: true }) || fetch(request)
  })())
})
