/* Feel Good - Immo & Patrimoine sur téléphone : garde l'app sur l'appareil pour qu'elle marche sans réseau.
   VERSION est remplacée à chaque publication par outils/publier-mobile.sh : le téléphone télécharge alors
   la nouvelle version en arrière-plan et l'affiche au retour suivant dans l'app (la saisie est déjà enregistrée). */
var VERSION = '20261225-1916-cc79e50e';
var CACHE = 'fg-patrimoine-' + VERSION;
var POLICES = 'polices-patrimoine';   // gardé d'une version à l'autre
var FICHIERS = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k.indexOf('fg-patrimoine-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Fichiers de l'app : depuis l'appareil (instantané, hors ligne). Polices Google : gardées après le premier chargement.
// Le reste (veille OpenFisca, etc.) passe par le réseau normalement.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (r) {
      return r || (req.mode === 'navigate' ? caches.match('index.html') : null) || fetch(req).then(function (rep) {
        // copie effacée : on la reconstitue (seulement les fichiers de l'app)
        var lui = url.origin + url.pathname, connu = FICHIERS.some(function (f) { return new URL(f, self.location).href === lui; });
        if (connu && rep.ok) { var copie = rep.clone(); caches.open(CACHE).then(function (c) { c.put(lui, copie); }); }
        return rep;
      });
    }));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(POLICES).then(function (c) {
      return c.match(req).then(function (r) {
        var reseau = fetch(req).then(function (rep) { c.put(req, rep.clone()); return rep; }).catch(function () { return r; });
        return r || reseau;
      });
    }));
  }
});
