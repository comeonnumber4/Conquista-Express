// Guarda el juego en el móvil para jugar sin conexión. Con conexión se abre siempre la última versión subida.
const CACHE = 'conquista-express|' + self.registration.scope;
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-512-recortable.png'];
const ESPERA = 4000; // con mala cobertura, a los 4 s se abre la copia guardada

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, {cache: 'no-cache'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const pagina = e.request.mode === 'navigate', clave = pagina ? './' : e.request;
  const red = fetch(pagina ? u.pathname + u.search : e.request, {cache: 'no-cache'}).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(clave, r.clone());
    return r;
  });
  const copia = () => caches.open(CACHE).then(c => c.match(clave));
  e.waitUntil(red.catch(() => {}));
  e.respondWith((async () => {
    const guardada = await copia();
    if (!guardada) return red;
    const tarde = new Promise(ok => setTimeout(ok, ESPERA, guardada));
    return Promise.race([red.then(r => r.ok ? r : guardada).catch(() => guardada), tarde]);
  })());
});
