/* Service worker de Alibi? Hardly: deja abrir la app sin conexión (la pantalla de inicio, los casos ya vistos y los estilos).
   La sincronización entre celulares sigue necesitando internet. Para forzar que todos bajen una versión nueva, cambiá VERSION. */
const VERSION = 'v1'
const SHELL = `alibi-shell-${VERSION}`
const RUNTIME = `alibi-runtime-${VERSION}`
const scope = self.registration.scope
const url = (p) => new URL(p, scope).toString()
const PRECACHE = ['./', 'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'cases/index.json'].map(url)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => Promise.all(PRECACHE.map((u) => cache.add(u).catch(() => undefined))))
      // También se guardan los archivos de la app (/assets/...) que nombra la página de inicio, para que ande sin conexión desde la primera vez.
      .then(() => caches.open(RUNTIME))
      .then(async (runtime) => {
        try {
          const html = await (await fetch(url('./'), { cache: 'no-cache' })).text()
          const files = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], scope).toString())
          await Promise.all(files.map((f) => runtime.add(f).catch(() => undefined)))
        } catch {
          /* sin conexión durante la instalación: se guardan después, a medida que se usan */
        }
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, RUNTIME].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const networkFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName)
  try {
    const fresh = await fetch(request)
    if (fresh.ok) cache.put(request, fresh.clone())
    return fresh
  } catch (err) {
    const hit = (await cache.match(request)) || (await caches.match(request))
    if (hit) return hit
    throw err
  }
}

const cacheFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  const fresh = await fetch(request)
  if (fresh.ok) cache.put(request, fresh.clone())
  return fresh
}

const staleWhileRevalidate = async (request, cacheName) => {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  const update = fetch(request)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(request, res.clone())
      return res
    })
    .catch(() => hit)
  return hit || update
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const u = new URL(request.url)

  // Tipografías de Google: se guardan para que se vea igual sin conexión.
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, RUNTIME))
    return
  }
  // Todo lo demás de otros sitios (Supabase, etc.) no se toca.
  if (u.origin !== self.location.origin) return

  // Entrar a la app: primero la red (así llega la versión nueva), si no hay conexión, la última guardada.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) caches.open(SHELL).then((c) => c.put(url('./'), res.clone()))
          return res
        })
        .catch(() => caches.match(url('./')).then((hit) => hit || Response.error())),
    )
    return
  }
  // Casos y datos: red primero (puede haber casos nuevos), con copia por si no hay conexión.
  if (u.pathname.includes('/cases/')) {
    event.respondWith(networkFirst(request, RUNTIME))
    return
  }
  // Archivos con huella en el nombre (no cambian nunca): primero la copia guardada.
  if (u.pathname.includes('/assets/')) {
    event.respondWith(cacheFirst(request, RUNTIME))
    return
  }
  event.respondWith(staleWhileRevalidate(request, RUNTIME))
})
