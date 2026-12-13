// Fayz Med — ilova uchun service worker. Har doim avval internetdan oladi (eng yangi versiya),
// internet bo'lmasa saqlangan nusxani ko'rsatadi. Bazaga (Supabase) so'rovlar keshlanmaydi.
var K = 'fayzmed-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== K; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res.ok) { var c = res.clone(); caches.open(K).then(function (ca) { ca.put(r, c); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: false }).then(function (m) { return m || caches.match('./'); }); }));
});
