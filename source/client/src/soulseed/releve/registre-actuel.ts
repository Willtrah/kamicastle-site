import { ENTITES, LIENS } from '../registre';
import sourceRegistre from '../registre.ts?raw';
import { blobGit, type Lot } from './protocole';
import { fichesRegistre } from './projection';

export async function lireRegistre(): Promise<Lot> {
  return { domaine: 'registre', edition: await blobGit(sourceRegistre), fiches: fichesRegistre(ENTITES, LIENS) };
}
