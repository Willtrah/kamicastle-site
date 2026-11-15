import { describe, expect, it } from 'vitest';
import type { OffreAnalysee } from '../../../shared/types';
import { aVerifier, exigencesDe, marquerAnnonce, repondA } from './calque';

const offre = (): OffreAnalysee => ({
  id: 'o1', origine: 'reelle', titre: 'Animateur 2D (H/F)', entreprise: 'Studio Lune',
  lieu: { ville: 'Angoulême', pays: 'France', codePays: 'FR' }, teletravail: 'Inconnu' as never, contrat: 'CDDU',
  dureeLibelle: null, experienceLibelle: null, datePublication: null, dateCollecte: '2026-11-12',
  description: 'Studio Lune recrute un animateur 2D à Angoulême. Maîtrise de Toon Boom Harmony et TVPaint. CDDU de 6 mois.',
  urlOrigine: 'https://exemple.test/offre', sources: [] as never, contacts: [], contactsNote: null,
  analyse: {
    score: 80, poseCle: false, framesSur24: 20, specialites: [], specialitePrincipale: null, pointsForts: [], plafond: null,
    criteres: [{ cle: 'logiciels', nom: 'Logiciels', demande: 'Toon Boom Harmony et TVPaint.', possede: '', points: 10, max: 20, notes: [] }],
    manques: [{ terme: 'TVPaint', categorie: 'logiciel', message: '' }],
  },
});

describe('brouillon sous calque', () => {
  it('repère studio, poste, logiciels, lieu et contrat', () => {
    const ids = exigencesDe(offre()).map(e => e.id);
    expect(ids).toEqual(['studio', 'poste', 'logiciel:toon boom harmony', 'logiciel:tvpaint', 'lieu', 'contrat']);
  });

  it('éteint une exigence quand le brouillon y répond, synonymes et féminin compris', () => {
    const ex = exigencesDe(offre());
    const texte = 'Bonjour, animatrice sur Harmony, je serais ravie de rejoindre Studio Lune en intermittence.';
    const repondues = ex.filter(e => repondA(e, texte)).map(e => e.id);
    expect(repondues).toEqual(['studio', 'poste', 'logiciel:toon boom harmony', 'contrat']);
  });

  it('ne compte pas un mot coupé ni un mot voisin', () => {
    const studio = exigencesDe(offre())[0]!;
    expect(repondA(studio, 'Studio Lunette')).toBe(false);
  });

  it('signale au crayon rouge un logiciel hors profil cité dans le brouillon', () => {
    const ex = exigencesDe(offre());
    expect(aVerifier(ex, 'Je maîtrise Harmony.')).toEqual([]);
    expect(aVerifier(ex, 'Je maîtrise TVPaint.').map(e => e.libelle)).toEqual(['TVPaint']);
  });

  it('marque les passages de l’annonce sans perdre un caractère', () => {
    const o = offre();
    const morceaux = marquerAnnonce(o.description, exigencesDe(o));
    expect(morceaux.map(m => m.texte).join('')).toBe(o.description);
    const marques = morceaux.filter(m => m.exigence).map(m => m.texte);
    expect(marques).toEqual(expect.arrayContaining(['Studio Lune', 'Angoulême', 'Toon Boom Harmony', 'TVPaint', 'CDDU']));
  });
});

describe('intitulés et contrats en anglais', () => {
  it('ignore les précisions entre parenthèses ou crochets et reconnaît « Permanent » comme CDI', () => {
    const o = offre();
    o.titre = 'Senior Character Concept Artist (Remote/Permanent) [European Union]';
    o.contrat = 'CDI';
    o.description = 'Job Type: Permanent / Remote';
    const ex = exigencesDe(o);
    expect(ex.find(e => e.id === 'poste')!.libelle).toBe('Le poste : Senior Character Concept Artist');
    expect(ex.find(e => e.id === 'poste')!.reponses).toEqual(['character', 'concept', 'artist']);
    expect(marquerAnnonce(o.description, ex).filter(m => m.exigence === 'contrat').map(m => m.texte)).toEqual(['Permanent']);
  });
});
