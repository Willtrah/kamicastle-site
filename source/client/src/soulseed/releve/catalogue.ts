import type { OffresFichier } from '../../../../shared/types';
import { empreinte, LIMITE_FICHES, type Lot } from './protocole';

// Liste positive commune à la lecture du site et à la fabrication de la capsule portable.
export async function projeterOffres(fichier: OffresFichier): Promise<Lot> {
  if (fichier.origine !== 'reelle') throw Error('Cette publication est signalée comme exemple.');
  const publiees = fichier.offres.filter(o => o.origine === 'reelle');
  if (publiees.length > LIMITE_FICHES) throw Error('Publication trop grande pour cette relève.');
  const fiches = await Promise.all(publiees.map(async o => ({
    cle: 'offre:' + await empreinte(o.id),
    champs: [o.titre, o.entreprise, o.lieu.ville ?? '', o.lieu.pays ?? '', o.lieu.codePays ?? '',
      o.contrat, o.teletravail, o.datePublication ?? '', o.dureeLibelle ?? ''],
  })));
  return { domaine: 'offres', edition: new Date(fichier.genereLe).toISOString(), fiches };
}
