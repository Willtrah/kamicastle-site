// Livré à l'ancienne URL du service worker, même avant la connexion.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete('kami-v1');
    await self.clients.claim();
  })());
});
// Sans gestionnaire fetch, chaque requête passe par l'autorisation du serveur.
