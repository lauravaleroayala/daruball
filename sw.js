/* =====================================================
   DARUBALL — sw.js (service worker)
   Guarda los archivos del juego para que funcione sin conexión.
   Estrategia "primero red": si hay internet, siempre carga la
   versión más nueva; si no, usa la copia guardada.
===================================================== */

const CACHE = 'daruball-v1';

const ARCHIVOS = [
    './',
    './index.html',
    './style.css',
    './game.js',
    './preguntas.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', (evento) => {
    evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
    self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
    evento.waitUntil(
        caches.keys().then((nombres) =>
            Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (evento) => {
    if (evento.request.method !== 'GET') return;
    evento.respondWith(
        fetch(evento.request)
            .then((respuesta) => {
                const copia = respuesta.clone();
                caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
                return respuesta;
            })
            .catch(() => caches.match(evento.request))
    );
});
