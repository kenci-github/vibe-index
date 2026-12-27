const VERSION = 'vibe-v2'
// Most entries kept per cache; the oldest go first, except the precached pages
const LIMITS = { static: 200, images: 100, data: 100, pages: 60 }
const PRECACHE = ['/', '/saved']

const cacheName = (kind) => `${VERSION}-${kind}`

async function save(kind, request, response) {
  const cache = await caches.open(cacheName(kind))
  await cache.put(request, response)
  const keys = (await cache.keys()).filter((key) => {
    const { pathname, search } = new URL(key.url)
    return !PRECACHE.includes(pathname + search)
  })
  await Promise.all(keys.slice(0, Math.max(0, keys.length - LIMITS[kind])).map((key) => cache.delete(key)))
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName('pages')).then((cache) => cache.addAll(PRECACHE)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(`${VERSION}-`)).map((k) => caches.delete(k))))
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Only handle same-origin GET requests, and never store API answers
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  const kind = url.pathname.startsWith('/_next/static/')
    ? 'static'
    : url.pathname.startsWith('/_next/image')
      ? 'images'
      : url.searchParams.has('_rsc')
        ? 'data' // Next.js prefetches; in with the pages, they would push the pages out
        : 'pages'

  const fromNetwork = () =>
    fetch(request).then((res) => {
      // An error page must not replace a good copy
      if (res.ok) event.waitUntil(save(kind, request, res.clone()).catch(() => {}))
      return res
    })

  event.respondWith(
    kind === 'static'
      ? caches.match(request).then((cached) => cached ?? fromNetwork()) // immutable, so cache-first
      : fromNetwork().catch(async () => (await caches.match(request)) ?? Response.error())
  )
})
