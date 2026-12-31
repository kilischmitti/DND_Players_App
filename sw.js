/* Offline-Cache: Dateien der App werden beim ersten Öffnen gespeichert, online wird immer die neueste Version geladen.
   Bei einer neuen Version hier die Nummer erhöhen, dann lädt das iPad die neuen Dateien. */
var CACHE = 'wizbolt-v69';
var FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'js/data.js', 'js/flavor.js', 'js/dice.js', 'js/version.js', 'js/help.js', 'js/spielleiter.js', 'js/vendor/peerjs.min.js', 'js/vendor/jspdf.umd.min.js', 'js/druck.js', 'js/fxmehr.js', 'js/vorschlaege.js', 'js/textfix.js', 'js/app.js', 'js/splash.js', 'js/dice3d.js', 'js/fx.js', 'js/fxspells.js', 'js/scenes.js', 'js/features.js', 'js/classfeatures.js', 'js/subclasses.js', 'js/species14.js', 'js/srd.js', 'js/srd14.js', 'js/equipment.js', 'js/equipment14.js', 'js/packs.js', 'js/origins.js', 'js/heroes.js', 'js/profiles.js', 'js/config.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'img/portrait.jpg', 'img/gruppe.jpg', 'img/rangrim.jpg', 'img/stoer.jpg', 'img/olfine.jpg', 'img/rhaegar.jpg'];
/* Alle Dateien frisch holen und merken */
function fill() { return caches.open(CACHE).then(function (c) { return Promise.all(FILES.map(function (f) { return fetch(f, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(f); return c.put(f, r); }); })); }); }
/* Der Kriegsrat liegt unter derselben Domain und teilt sich deshalb den Speicher. Fehlt unser Teil, füllen wir ihn nach. */
function heal() { return caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (k) { if (k.length < FILES.length) return fill(); }).catch(function () {}); }
self.addEventListener('install', function (e) { e.waitUntil(fill().then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  /* nur eigene alte Versionen löschen, nicht die anderer Apps */
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k.indexOf('wizbolt-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Online die neueste Datei holen (und merken). Antwortet das Netz nicht innerhalb von 3 Sekunden oder gar nicht: gespeicherte Datei. */
var WAIT = 3000, slowUntil = 0;
function stored(req) { return caches.open(CACHE).then(function (c) { return c.match(req, { ignoreSearch: true }); }); }
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return; /* fremde Adressen (Vermittlungsdienst für die Verbindung) nie speichern */
  var net = fetch(e.request, { cache: 'no-cache' }).then(function (res) {
    if (res.ok) { var copy = res.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(e.request, copy); })); }
    return res;
  });
  e.waitUntil(net.catch(function () {}));
  if (e.request.mode === 'navigate') e.waitUntil(net.then(heal, function () {}));
  e.respondWith(new Promise(function (ok, no) {
    var timer = setTimeout(function () { stored(e.request).then(function (r) { if (r) { slowUntil = Date.now() + 20000; ok(r); } }); }, Date.now() < slowUntil ? 0 : WAIT);
    net.then(function (r) { clearTimeout(timer); ok(r); }, function (err) { clearTimeout(timer); stored(e.request).then(function (r) { if (r) ok(r); else no(err); }); });
  }));
});
