// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fictif from '@shared/renaissance/brief-fictif.json';
import { briefV1Schema } from '@shared/renaissance/brief';
import { lireProjet, STOCKAGE_TABLE } from '../studio/tableModel';
import { creerStockageSessions, ErreurSession, PREFIXE_SESSIONS, type ChoixProjet } from './session-store';

const id = 'prise-fictive';
const cle = PREFIXE_SESSIONS + id;
const uuid = '20100000-0000-4000-8000-000000000042';
function refuse(action: () => unknown, code: ErreurSession['code']) {
  expect(action).toThrowError(expect.objectContaining({ name: 'ErreurSession', code }));
}
function quota() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new DOMException('Quota', 'QuotaExceededError'); });
}
beforeEach(() => localStorage.clear());
afterEach(() => { vi.restoreAllMocks(); });

describe('sessions locales du Fil de carrière', () => {
  it('consulte le brief puis retrouve la progression après recréation du store, même sans offre', () => {
    const ecrire = vi.spyOn(Storage.prototype, 'setItem');
    const lire = vi.spyOn(Storage.prototype, 'getItem');
    const fil = creerStockageSessions();
    const brief = briefV1Schema.parse(fictif);
    expect(lire).not.toHaveBeenCalled();
    expect(ecrire).not.toHaveBeenCalled();
    expect(fil.retrouver(id)).toBeNull();
    expect(fil.lister(brief.offreId)).toEqual([]);
    expect(ecrire).not.toHaveBeenCalled();
    const s = fil.creer(id, brief);
    expect(s).toMatchObject({ etat: 'brouillon', revision: 0, projetRef: null });
    const active = fil.reprendre(id, s.revision);
    const avancee = fil.cocher(id, active.revision, 'suspension', true);
    const recharge = creerStockageSessions();
    expect(recharge.copieLocale(id)).toBeNull();
    expect(recharge.lister(brief.offreId)).toEqual([avancee]);
    expect(recharge.lister('autre-offre')).toEqual([]);
    expect(recharge.retrouver(id)).toEqual(avancee);
    ecrire.mockClear();
    expect(recharge.reprendre(id, avancee.revision)).toEqual(avancee);
    expect(ecrire).not.toHaveBeenCalled();
  });

  it('refuse un brief invalide, une recréation et les révisions déjà dépassées', () => {
    const un = creerStockageSessions(), deux = creerStockageSessions();
    refuse(() => un.creer(id, { ...fictif, contacts: [] }), 'brief-invalide');
    expect(localStorage.getItem(cle)).toBeNull();
    const s = un.creer(id, fictif);
    const luAilleurs = deux.retrouver(id)!;
    const active = un.reprendre(id, s.revision);
    refuse(() => deux.creer(id, fictif), 'session-existante');
    refuse(() => deux.archiver(id, luAilleurs.revision), 'revision-obsolete');
    expect(deux.retrouver(id)).toEqual(active);
    expect(deux.creer('autre-prise', fictif).revision).toBe(0);
    expect(un.lister(fictif.offreId)).toHaveLength(2);
  });

  it('termine uniquement quand les étapes connues sont cochées et rend l’archive consultable', () => {
    const fil = creerStockageSessions();
    let s = fil.creer(id, fictif);
    refuse(() => fil.cocher(id, s.revision, 'anticipation', true), 'transition-invalide');
    s = fil.reprendre(id, s.revision);
    refuse(() => fil.cocher(id, s.revision, 'inconnue', true), 'etape-invalide');
    refuse(() => fil.terminer(id, s.revision), 'brief-incomplet');
    for (const etape of [...s.brief.etapes].reverse()) s = fil.cocher(id, s.revision, etape.id, true);
    expect(s.etapesCochees).toEqual(['anticipation', 'suspension', 'reception']);
    s = fil.cocher(id, s.revision, 'suspension', false);
    refuse(() => fil.terminer(id, s.revision), 'brief-incomplet');
    s = fil.cocher(id, s.revision, 'suspension', true);
    s = fil.terminer(id, s.revision);
    expect(s.etat).toBe('termine');
    refuse(() => fil.reprendre(id, s.revision), 'transition-invalide');
    s = fil.rouvrir(id, s.revision);
    expect(s.etat).toBe('en_cours');
    s = fil.archiver(id, s.revision);
    refuse(() => fil.rouvrir(id, s.revision), 'transition-invalide');
    expect(creerStockageSessions().lister()).toEqual([s]);
  });

  it('demande une association explicite et ne lit ni ne modifie le dessin de la Table', () => {
    const projet = JSON.stringify({ v: 1, titre: 'Film fictif', ips: 24, date: '2026-12-03', images: [
      { id: 'image-fictive', traits: [{ outil: 'stylo', couleur: '#102030', taille: 2, points: [{ x: 30, y: 12, p: 0.6 }] }] },
    ] });
    expect(lireProjet(projet)).toBeTruthy();
    localStorage.setItem(STOCKAGE_TABLE, projet);
    const lire = vi.spyOn(Storage.prototype, 'getItem'), ecrire = vi.spyOn(Storage.prototype, 'setItem');
    const fil = creerStockageSessions();
    let s = fil.creer(id, fictif);
    for (const choix of [{ projetRef: uuid }, { confirme: false, projetRef: uuid }, { confirme: true, projetRef: '../dessin.png' }])
      refuse(() => fil.associer(id, s.revision, choix as ChoixProjet), 'association-invalide');
    expect(fil.retrouver(id)?.projetRef).toBeNull();
    s = fil.associer(id, s.revision, { confirme: true, projetRef: uuid });
    expect(s.projetRef).toBe(uuid);
    fil.archiver(id, s.revision);
    fil.lister();
    expect(lire.mock.calls.every(([nom]) => nom === cle)).toBe(true);
    expect(ecrire.mock.calls.every(([nom]) => nom === cle)).toBe(true);
    expect(localStorage.getItem(STOCKAGE_TABLE)).toBe(projet);
  });

  it('protège les octets illisibles, une autre version et une identité incohérente', () => {
    const fil = creerStockageSessions();
    const s = fil.creer(id, fictif);
    for (const brut of ['{', JSON.stringify({ ...s, version: 2 }), JSON.stringify({ ...s, id: 'autre' }),
      JSON.stringify({ ...s, etat: 'termine' }), JSON.stringify({ ...s, etapesCochees: ['inconnue'] })]) {
      localStorage.setItem(cle, brut);
      refuse(() => fil.retrouver(id), 'session-illisible');
      refuse(() => fil.reprendre(id, s.revision), 'session-illisible');
      refuse(() => fil.creer(id, fictif), 'session-illisible');
      expect(fil.copieLocale(id)).toEqual(s);
      expect(localStorage.getItem(cle)).toBe(brut);
    }
  });

  it('bloque une modification si la relecture échoue et conserve le dernier état valide', () => {
    const fil = creerStockageSessions();
    const s = fil.creer(id, fictif);
    const avant = localStorage.getItem(cle);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error('lecture bloquée'); });
    const ecrire = vi.spyOn(Storage.prototype, 'setItem');
    refuse(() => fil.archiver(id, s.revision), 'lecture-impossible');
    expect(ecrire).not.toHaveBeenCalled();
    expect(fil.copieLocale(id)).toEqual(s);
    expect(localStorage.getItem(cle)).toBe(avant);
  });

  it('garde une création ou une modification en mémoire après quota et les retente explicitement', () => {
    const fil = creerStockageSessions();
    quota();
    refuse(() => fil.creer(id, fictif), 'ecriture-impossible');
    expect(fil.retrouver(id)).toBeNull();
    expect(fil.copieLocale(id)?.brief).toEqual(fictif);
    const s = fil.reessayer(id);
    const avant = localStorage.getItem(cle);
    quota();
    refuse(() => fil.reprendre(id, s.revision), 'ecriture-impossible');
    const tentative = fil.copieLocale(id);
    expect(tentative).toMatchObject({ etat: 'en_cours', revision: 1 });
    expect(fil.retrouver(id)).toEqual(s);
    refuse(() => fil.archiver(id, s.revision), 'ecriture-en-attente');
    expect(fil.copieLocale(id)).toBe(tentative);
    expect(localStorage.getItem(cle)).toBe(avant);
    expect(fil.reessayer(id)).toEqual(tentative);
    expect(creerStockageSessions().retrouver(id)).toEqual(tentative);
  });

  it('conserve les deux versions si un autre onglet a écrit avant le nouvel essai', () => {
    const un = creerStockageSessions(), deux = creerStockageSessions();
    const s = un.creer(id, fictif);
    quota();
    refuse(() => un.reprendre(id, s.revision), 'ecriture-impossible');
    const archive = deux.archiver(id, s.revision);
    refuse(() => un.reessayer(id), 'revision-obsolete');
    expect(un.copieLocale(id)?.etat).toBe('en_cours');
    expect(un.retrouver(id)).toEqual(archive);
    expect(un.abandonnerAttente(id)).toBe(true);
    expect(un.copieLocale(id)).toEqual(archive);
    refuse(() => un.reessayer(id), 'aucune-attente');
  });
});
