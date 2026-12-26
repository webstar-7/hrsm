/* NYANSATEK Employee Management System service worker
   - lets the app be installed and start even when the internet is slow or down
   - the app page is fetched from the network first, so updates arrive straight away
   - it NEVER stores anything from your database, sign-in, storage or functions */
const VERSION = 'peopledesk-v8'; // the 'peopledesk-' prefix is kept so older caches are still found and cleared
const SHELL = ['./', 'index.html', 'nt-i18n.js', 'nt-i18n-fr.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'favicon.svg'];
const LIBS = /(^|\.)(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
const DATA = /\.supabase\.(co|in)$/;

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('peopledesk-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('.mp4')) return;                 // the sign-in reel streams in pieces: leave it to the browser
  if (DATA.test(url.hostname)) return;                       // database, sign-in, files, functions: always live
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {                            // the app itself: network first, cached copy if offline
      e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); } return res; })
        .catch(() => caches.match('index.html')));
    } else {                                                  // icons, manifest: cache first
      e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; })));
    }
    return;
  }
  if (LIBS.test(url.hostname)) {                              // libraries and fonts: keep a copy so the app can start offline
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { caches.open(VERSION).then(c => c.put(req, res.clone())); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
