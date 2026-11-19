import { comparer, erreurPublique, indexer, verifierRecu, type Depart, type Signal } from './protocole';

self.onmessage = ({ data }: MessageEvent<Depart>) => {
  const { id, lot, canal, precedent } = data;
  canal.onmessage = async ({ data: paquet }: MessageEvent) => {
    try {
      if (paquet?.id !== id) throw Error('La transmission appartient à une autre opération.');
      self.postMessage({ type: 'recu', id } satisfies Signal);
      const [recu, controle, avant] = await Promise.all([
        verifierRecu(paquet.recu, lot.domaine), indexer(lot),
        precedent == null ? null : verifierRecu(precedent, lot.domaine),
      ]);
      if (recu.sceau !== controle.sceau) throw Error('Le relevé diffère de la source relue.');
      self.postMessage({ type: 'termine', id, recu, ecarts: avant && comparer(recu, avant) } satisfies Signal);
    } catch (e) {
      self.postMessage({ type: 'erreur', id, motif: erreurPublique(e) } satisfies Signal);
    } finally { canal.close(); }
  };
  canal.onmessageerror = () => self.postMessage({ type: 'erreur', id, motif: 'Transmission illisible.' } satisfies Signal);
};
