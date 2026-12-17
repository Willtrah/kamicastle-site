// Départ volontaire, aucun service système ajouté. Seul 127.0.0.1 écoute.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { access } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { model, serveur, adresse } from './maison-planetes.mjs';

const api = 'http://127.0.0.1:11462/api/';
const env = {
  ...process.env,
  OLLAMA_HOST: '127.0.0.1:11462',
  OLLAMA_MODELS: process.env.KAMI_MODELES || resolve(import.meta.dirname, '../../../modeles-planetes'),
  OLLAMA_NO_CLOUD: '1',
  OLLAMA_MAX_LOADED_MODELS: '1',
  OLLAMA_NUM_PARALLEL: '1',
  OLLAMA_KEEP_ALIVE: '8m',
};
let enfant, application;
const lire = async () => {
  try {
    const r = await fetch(api + 'tags', { signal: AbortSignal.timeout(1800), redirect: 'error' });
    return (await r.json()).models;
  } catch {
    return null;
  }
};
async function lancer() {
  await access(resolve(import.meta.dirname, '../dist/index.html'));
  let liste = await lire();
  if (!liste) {
    enfant = spawn('ollama', ['serve'], { env, stdio: 'ignore', windowsHide: true });
    enfant.once('error', () => {
      console.error('Impossible de démarrer Ollama.');
      process.exitCode = 1;
    });
    for (let i = 0; i < 30 && !liste && enfant.exitCode === null; i++) {
      await pause(400);
      liste = await lire();
    }
  }
  if (!liste?.some((m) => m.name === model)) throw Error('Modèle absent. Voir docs/MAISON_PLANETES.md');
  application = serveur();
  await new Promise((ok, ko) => {
    application.once('error', ko);
    application.listen(4147, '127.0.0.1', ok);
  });
  console.log('Dark Kami : http://' + adresse + '/#dark-kami\nKami : http://' + adresse + '/#kami');
  // Préchauffage sans un seul message. Le modèle se décharge après inactivité.
  await fetch(api + 'chat', {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [],
      stream: false,
      keep_alive: '8m',
      options: { num_ctx: 3072 },
    }),
    signal: AbortSignal.timeout(120000),
  })
    .then((r) => r.text())
    .catch(() => {});
}
function fermer() {
  application?.close();
  application?.closeAllConnections();
  enfant?.kill();
}
process.once('SIGINT', fermer);
process.once('SIGTERM', fermer);
lancer().catch((e) => {
  console.error(e.message);
  fermer();
  process.exitCode = 1;
});
