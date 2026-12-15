import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { yamlPlugin } from "./yaml-plugin";
import { profilLettresPlugin } from './profil-lettres-plugin';

const root = import.meta.dirname;

export default defineConfig({
  plugins: [
    // Zod cite littéralement l’annotation PURE dans deux commentaires explicatifs.
    // Retirer seulement les citations évite les warnings Rollup ; les vraies
    // annotations de tree-shaking et tous les autres diagnostics sont conservés.
    {
      name: 'zod-comment-pure-citations',
      enforce: 'pre',
      transform(code, id) {
        if (!/\/node_modules\/zod\/v4\/core\/(util|regexes)\.js$/.test(id.replaceAll('\\', '/'))) return;
        const nettoye = code.replaceAll('`@__PURE__`', '`PURE`');
        return nettoye === code ? undefined : { code: nettoye, map: null };
      },
    },
    yamlPlugin(), profilLettresPlugin(), react(), tailwindcss(),
    // Liste des fichiers du build pour le mode hors-ligne : sw.js les met en cache dès l'installation.
    {
      name: 'liste-hors-ligne',
      apply: 'build',
      generateBundle(_o, bundle) {
        const fichiers = Object.keys(bundle).filter(
          f => /\.(js|css|woff2?|svg|png|webp|jpg)$/.test(f) && !/dark-kami-llm-runtime|ort-wasm/.test(f),
        );
        this.emitFile({ type: 'asset', fileName: 'hors-ligne.json', source: JSON.stringify(['./', './index.html', ...fichiers.map(f => './' + f)]) });
      },
    },
  ],
  root: path.resolve(root, "client"),
  base: "./",
  resolve: {
    alias: {
      "@": path.resolve(root, "client", "src"),
      "@shared": path.resolve(root, "shared"),
      "@collector": path.resolve(root, "collector"),
      "@profil": path.resolve(root, "profil"),
    },
  },
  build: {
    outDir: path.resolve(root, "dist"),
    emptyOutDir: true,
    target: "es2022",
    // Constellation reste une seconde entrée autonome : l’entrée historique
    // `index.html` et son parcours Kami V3 ne sont ni remplacés ni redirigés.
    rollupOptions: {
      // Three reste chargé uniquement avec l'igloo ; le moteur ONNX local reste chargé uniquement à la demande de Dark Kami.
      output: {
        manualChunks(id) {
          const norm = id.replaceAll('\\', '/');
          if (norm.includes('/node_modules/three/')) return 'three-igloo';
          if (
            norm.includes('/node_modules/@huggingface/transformers/') ||
            norm.includes('/node_modules/onnxruntime-')
          ) {
            return 'dark-kami-llm-runtime';
          }
        },
      },
      input: {
        index: path.resolve(root, "client", "index.html"),
        historique18: path.resolve(root, "client", "historique-20261018.html"),
        historique25: path.resolve(root, "client", "historique-20261025.html"),
        constellation: path.resolve(root, "client", "constellation.html"),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    host: "127.0.0.1",
    fs: { allow: [root] },
    // En développement, la chambre (dans son bac d'essai) et la veille parlent au vrai serveur : il n'y a pas de PHP ici.
    proxy: {
      '/chambre': { target: 'https://kamicastle.art', changeOrigin: true, secure: true },
      '/veille': { target: 'https://kamicastle.art', changeOrigin: true, secure: true },
    },
  },
  preview: { port: 4173, host: "127.0.0.1" },
});
