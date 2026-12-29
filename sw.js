// Guarda la app para abrirla sin internet y añade las cabeceras que permiten usar varios núcleos.
const CACHE = 'reel-studio-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('reel-studio-') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))
const withHeaders = r => {
  if (!r || r.status !== 200) return r
  const h = new Headers(r.headers)
  h.set('Cross-Origin-Opener-Policy', 'same-origin')
  h.set('Cross-Origin-Embedder-Policy', 'require-corp')
  h.set('Cross-Origin-Resource-Policy', 'same-origin')
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h })
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || e.request.headers.has('range')) return
  e.respondWith((async () => {
    const c = await caches.open(CACHE)
    const fixed = /\/(assets|ort|fonts)\//.test(u.pathname)
    if (fixed) { const hit = await c.match(e.request); if (hit) return withHeaders(hit) }
    try {
      const r = await fetch(e.request)
      if (r.status === 200) await c.put(e.request, r.clone())
      return withHeaders(r)
    } catch (err) {
      const hit = await c.match(e.request) || (e.request.mode === 'navigate' && await c.match(self.registration.scope))
      if (hit) return withHeaders(hit)
      throw err
    }
  })())
})
