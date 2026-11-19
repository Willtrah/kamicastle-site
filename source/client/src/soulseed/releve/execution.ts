import Indexeur from './indexeur.worker?worker&inline';
import Comparateur from './comparateur.worker?worker&inline';
import type { Depart, Lot, Signal } from './protocole';
import { coeurReel } from '../coeur';

export type Resultat = Extract<Signal, { type: 'termine' }>;
export type Passage = { type: 'indexe' | 'recu' | 'verifie'; heure: number; operation: string };
export function disponible() {
  return typeof Worker === 'function' && typeof MessageChannel === 'function' && !!globalThis.crypto?.subtle;
}
export function executer(lot: Lot, precedent: unknown, signal: AbortSignal, observer: (p: Passage) => void): Promise<Resultat> {
  if (!disponible()) return Promise.reject(Error('Ce navigateur ne fournit pas les workers, le canal ou le calcul d’empreintes requis.'));
  if (signal.aborted) return Promise.reject(Error('Relève interrompue.'));
  const op = coeurReel.demarrer('transmission'), id = op.id;
  return new Promise((resolve, reject) => {
    const ouvriers: Worker[] = [];
    let canal: MessageChannel | undefined, envoye = false, recu = false, clos = false;
    let resultat: Resultat | undefined;
    function nettoyer() {
      clos = true;
      clearTimeout(delai);
      signal.removeEventListener('abort', interrompre);
      ouvriers.forEach(w => w.terminate());
      canal?.port1.close();
      canal?.port2.close();
    }
    function echouer(motif: string, annule = false) {
      if (clos) return;
      nettoyer();
      op.finir(annule ? 'interrompu' : 'rupture', undefined, annule ? 'sortie' : 'acces');
      reject(Error(motif));
    }
    function interrompre() { echouer('Relève interrompue.', true); }
    const delai = setTimeout(() => echouer('Aucun reçu complet dans le délai de 15 secondes.'), 15_000);
    signal.addEventListener('abort', interrompre, { once: true });
    function message(role: 'indexeur' | 'comparateur', { data }: MessageEvent<Signal>) {
      if (clos || data.id !== id) return;
      if (data.type === 'erreur') { echouer(data.motif); return; }
      if (role === 'indexeur' && data.type === 'indexe') {
        envoye = true;
        observer({ type: 'indexe', heure: Date.now(), operation: id });
      }
      if (role === 'comparateur' && data.type === 'recu') {
        recu = true;
        op.passage();
        observer({ type: 'recu', heure: Date.now(), operation: id });
      }
      if (role === 'comparateur' && data.type === 'termine') resultat = data;
      if (envoye && recu && resultat) {
        nettoyer();
        op.finir('resolution', resultat.recu.lignes.length);
        observer({ type: 'verifie', heure: Date.now(), operation: id });
        resolve(resultat);
      }
    }
    try {
      canal = new MessageChannel();
      const indexeur = new Indexeur({ name: 'soulseed-indexeur' });
      ouvriers.push(indexeur);
      const comparateur = new Comparateur({ name: 'soulseed-comparateur' });
      ouvriers.push(comparateur);
      for (const w of ouvriers) {
        w.onmessage = e => message(w === indexeur ? 'indexeur' : 'comparateur', e);
        w.onerror = () => echouer('Un worker est indisponible.');
        w.onmessageerror = () => echouer('Une réponse du worker est illisible.');
      }
      comparateur.postMessage({ id, lot, precedent, canal: canal.port2 } satisfies Depart, [canal.port2]);
      indexeur.postMessage({ id, lot, canal: canal.port1 } satisfies Depart, [canal.port1]);
    } catch { echouer('Le navigateur a bloqué le démarrage du canal ou des workers.'); }
  });
}
