import {
  repondreCerveauHybrideSemantiqueAsync as repondre,
  type EtatConversationHybride,
} from '../../../shared/renaissance/cerveau-hybride-dark-kami';
import type { PoseDark } from '../../../shared/renaissance/noyau-dark-kami';

export type SortieLocale =
  | { type: 'charge'; octets: number }
  | { type: 'erreur' }
  | {
      type: 'reponse';
      texte: string;
      pose: PoseDark;
      silence: boolean;
      statut: 'semantique' | 'repli' | 'protection';
      notes: number;
    };

const envoyer = (data: SortieLocale) => self.postMessage(data);
let etat: EtatConversationHybride | undefined;
let file = Promise.resolve();
const charger = globalThis.fetch.bind(globalThis);
let octets = 0;
// Ces requêtes sont confinées au worker. Seules les ressources statiques
// sous /modeles/ sont accessibles. Les tours n'empruntent que postMessage.
globalThis.fetch = async (input, init) => {
  const requete = new Request(input, init);
  const url = new URL(requete.url);
  if (
    url.origin !== location.origin ||
    !url.pathname.startsWith('/modeles/') ||
    url.search ||
    requete.method !== 'GET'
  )
    throw Error('Ressource hors du modèle local');
  const r = await charger(requete, { cache: 'force-cache', redirect: 'error' });
  if (!r.ok || r.headers.get('Content-Type')?.includes('text/html')) throw Error('Modèle indisponible');
  if (!r.body || !url.pathname.endsWith('.onnx')) return r;
  let dernier = 0;
  const suivi = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, c) {
      octets += chunk.byteLength;
      if (octets - dernier >= 1000000) {
        dernier = octets;
        envoyer({ type: 'charge', octets });
      }
      c.enqueue(chunk);
    },
  });
  return new Response(r.body.pipeThrough(suivi), { headers: r.headers, status: r.status });
};
self.onmessage = ({ data }: { data: unknown }) => {
  if (typeof data !== 'string' || !data.trim() || data.length > 1200) {
    envoyer({ type: 'erreur' });
    return;
  }
  file = file
    .then(async () => {
      octets = 0;
      const r = await repondre(data, { etat });
      etat = r.etatSuivant;
      envoyer({
        type: 'reponse',
        texte: r.texte,
        pose: r.pose,
        silence: r.modeSilence,
        statut: r.statut,
        notes: etat.carnetAutorise.length,
      });
    })
    .catch(() => envoyer({ type: 'erreur' }));
};
