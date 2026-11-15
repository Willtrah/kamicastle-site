import { defineConfig, type Plugin } from 'vite';
import base from './vite.config';

// Recette locale : le même site, mais aucune requête ne part vers le serveur de production.
// Tout appel à un fichier .php reçoit une erreur 503 et le proxy distant est retiré.
// Lancer : node node_modules/vite/bin/vite.js --config vite.recette.config.ts  (port 5174)
const isolement: Plugin = {
  name: 'kami-recette-isolement',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const chemin = new URL(req.url ?? '/', 'http://localhost').pathname;
      if (!/\.php(?:\/|$)/i.test(chemin)) return next();
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, erreur: 'Service désactivé dans la recette locale.' }));
    });
  },
};

export default defineConfig({
  ...base,
  plugins: [isolement, ...(base.plugins ?? [])],
  server: { ...base.server, port: 5174, strictPort: true, proxy: {} },
});
