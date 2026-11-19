import { erreurPublique, indexer, type Depart, type Signal } from './protocole';

self.onmessage = async ({ data }: MessageEvent<Depart>) => {
  const { id, lot, canal } = data;
  try {
    const recu = await indexer(lot);
    canal.postMessage({ id, recu });
    self.postMessage({ type: 'indexe', id } satisfies Signal);
  } catch (e) {
    self.postMessage({ type: 'erreur', id, motif: erreurPublique(e) } satisfies Signal);
  } finally { canal.close(); }
};
