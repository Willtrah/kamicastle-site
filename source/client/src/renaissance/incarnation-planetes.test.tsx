// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { analyserOffre } from '../../../collector/scoring/score';
import { DarkKamiScene } from './DarkKamiScene';
import { CarnetMemoirePlanete } from './CarnetMemoirePlanete';
import type { Demande } from '../../../shared/dialogue-planete';
import { profil } from '../../../shared/profil-joanna';
import type { Offre, OffreAnalysee } from '../../../shared/types';
import { etatDiscoursInitial, repondreCerveauKami, type EchangeDiscursif } from '../../../shared/renaissance/cerveau-kami';
import {
  enregistrerSouvenirPlanete,
  etatMemoireVide,
  lireFilPlanetePersistant,
  lireMemoirePlanetes,
  supprimerSouvenirPlanete,
} from '../../../shared/renaissance/memoire-planetes';

function creerOffre(partiel: Partial<Offre> & { id: string; titre: string; entreprise: string }): OffreAnalysee {
  const base: Offre = {
    id: partiel.id,
    titre: partiel.titre,
    entreprise: partiel.entreprise,
    lieu: partiel.lieu ?? { ville: 'Paris', pays: 'France', codePays: 'FR' },
    teletravail: partiel.teletravail ?? 'hybride',
    contrat: partiel.contrat ?? 'CDD',
    datePublication: partiel.datePublication ?? '2026-12-08',
    dateCollecte: partiel.dateCollecte ?? '2026-12-08T08:00:00Z',
    description:
      partiel.description ??
      'Poste animateur 2D cut-out sur série animée Toon Boom Harmony, posing et acting expressif.',
    origine: 'reelle',
    dureeLibelle: null,
    experienceLibelle: null,
    urlOrigine: 'https://studio.example/jobs/1',
    contacts: [],
    contactsNote: '',
    sources: [{ sourceId: 'test', nom: 'Test', url: 'https://studio.example/jobs/1', vuLe: '2026-12-08T08:00:00Z' }],
  };
  return { ...base, analyse: analyserOffre(base, profil) };
}

const CATALOGUE_TEST: OffreAnalysee[] = [
  creerOffre({
    id: 'ankama-lille-1',
    titre: 'Animatrice 2D Cut-Out Harmony',
    entreprise: 'Ankama Animations',
    lieu: { ville: 'Roubaix', pays: 'France', codePays: 'FR' },
    contrat: 'CDDU',
    teletravail: 'hybride',
    description: 'Série 2D fantasy Wakfu sous Toon Boom Harmony, acting 24 ips et cut-out.',
  }),
  creerOffre({
    id: 'fortiche-paris-2',
    titre: 'Layout Poser 2D',
    entreprise: 'Fortiche Production',
    lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
    contrat: 'CDI',
    teletravail: 'teletravail' as never,
    description: 'Layout posing 2D, cadrage cinématographique et storyboard sur série ambitieuse. Salaire : 38 000 € brut/an.',
  }),
  creerOffre({
    id: 'stage-3d-3',
    titre: 'Stagiaire Animation 3D Maya',
    entreprise: 'Studio Cube',
    lieu: { ville: 'Lyon', pays: 'France', codePays: 'FR' },
    contrat: 'Stage',
    teletravail: 'sur_site',
    description: 'Stage animation 3D Maya uniquement.',
  }),
  creerOffre({
    id: 'mapping-lille-4',
    titre: 'Artiste 2D & Vidéo Mapping Scénique',
    entreprise: 'Lille Lumière Studio',
    lieu: { ville: 'Lille', pays: 'France', codePays: 'FR' },
    contrat: 'CDI',
    teletravail: 'total',
    description: 'Création de boucles animation 2D, cut-out Harmony et projection vidéo mapping live.',
  }),
];

describe('Acte I · Épreuve de vérité conversationnelle des Planètes Communicantes', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('ne déclenche JAMAIS une recherche d’offres sur "Yo", une salutation ou une causerie libre', () => {
    for (const persona of ['kami', 'dark'] as const) {
      const r1 = repondreCerveauKami('Yo', { offres: CATALOGUE_TEST, persona, tour: 0 });
      expect(r1.conversationPure).toBe(true);
      expect(r1.offresIds).toHaveLength(0);
      expect(r1.recherche).toBeNull();

      const r2 = repondreCerveauKami('Je bois un chocolat chaud en écoutant la pluie et en gribouillant', {
        offres: CATALOGUE_TEST,
        persona,
        tour: 1,
        discoursPrecedent: r1.discours,
      });
      expect(r2.conversationPure).toBe(true);
      expect(r2.offresIds).toHaveLength(0);
    }
  });

  it('tient une conversation inédite prolongée sur 9 tours (discussion → humour → métier → suivi anaphorique → comparaison → changement de sujet → rappel)', () => {
    let discours = etatDiscoursInitial();
    let demande: Demande | null = null;
    const reponses: string[] = [];
    const echanges: EchangeDiscursif[] = [];

    const parler = (msg: string, tour: number) => {
      const rep = repondreCerveauKami(msg, {
        offres: CATALOGUE_TEST,
        persona: 'kami',
        tour,
        historiqueReponses: reponses,
        historiqueEchanges: echanges,
        demandePrecedente: demande,
        discoursPrecedent: discours,
      });
      discours = rep.discours;
      demande = rep.demande;
      reponses.push(rep.texte);
      echanges.push({ question: msg, reponse: rep.texte, offresIds: rep.offresIds });
      return rep;
    };

    const t1 = parler('Coucou Kami !', 0);
    expect(t1.conversationPure).toBe(true);

    const t2 = parler('Raconte-moi une petite blague d’atelier', 1);
    expect(t2.conversationPure).toBe(true);
    expect(t2.emotionVisage).toBe('joyeuse');

    const t3 = parler('Quelles sont mes meilleures offres aujourd’hui ?', 2);
    expect(t3.offresIds.length).toBeGreaterThanOrEqual(2);

    // Suivi anaphorique : « Parle-moi de la première » puis « Et la deuxième ? » puis « J'hésite entre les deux »
    const t4 = parler('Parle-moi de la première', 3);
    expect(t4.offresIds).toEqual([t3.offresIds[0]]);
    expect(t4.texte).toContain('%');

    const t5 = parler('Et la deuxième ?', 4);
    expect(t5.offresIds).toEqual([t3.offresIds[1]]);

    const t6 = parler('J’hésite entre les deux, laquelle tu conseilles ?', 5);
    expect(t6.offresIds).toHaveLength(2);

    // Changement de sujet explicite : coupe le mode boulot
    const t7 = parler('Changeons de sujet, oublie les offres deux minutes', 6);
    expect(t7.conversationPure).toBe(true);
    expect(t7.discours.enPauseBoulot).toBe(true);

    // Rappel du fil immédiat
    const t8 = parler('Tu te souviens de ce que je viens de te dire ?', 7);
    expect(t8.conversationPure).toBe(true);
    expect(t8.texte.toLowerCase()).toContain('changeons de sujet');

    // Célébration d'entretien
    const t9 = parler('Devine quoi : on m’a proposé un entretien !', 8);
    expect(t9.emotionVisage).toBe('joyeuse');
    expect(t9.discours.dernierSujet).toBe('celebration');

    // Aucune réponse identique sur les 9 tours
    expect(new Set(reponses).size).toBe(9);
  });

  it('détecte les questions ambiguës sans contexte et demande une clarification naturelle au lieu d’inventer', () => {
    const rKami = repondreCerveauKami('Et là-bas ?', {
      offres: CATALOGUE_TEST,
      persona: 'kami',
      discoursPrecedent: etatDiscoursInitial(),
    });
    expect(rKami.conversationPure).toBe(true);
    expect(rKami.offresIds).toHaveLength(0);
    expect(rKami.texte.toLowerCase()).toMatch(/ville|studio/);

    const rDark = repondreCerveauKami('Celle-là elle vaut quoi ?', {
      offres: CATALOGUE_TEST,
      persona: 'dark',
      discoursPrecedent: etatDiscoursInitial(),
    });
    expect(rDark.conversationPure).toBe(true);
    expect(rDark.offresIds).toHaveLength(0);
    expect(rDark.texte.toLowerCase()).toMatch(/aucune annonce|studio|ville/);
  });

  it('mémorise durablement les préférences, refuse tout secret, enrichit les recherches ouvertes et s’efface à la demande', () => {
    let mem = etatMemoireVide();

    // 1. Blocage strict d'un secret
    const rSecret = repondreCerveauKami('Souviens-toi de ma clé sk-ant-api03-SECRETTOKEN123456789012345', {
      offres: CATALOGUE_TEST,
      persona: 'dark',
      memoire: mem,
      persisterMemoire: true,
    });
    expect(rSecret.memoireMaj).toBeUndefined();
    expect(lireMemoirePlanetes().souvenirs).toHaveLength(0);

    // 2. Mémorisation naturelle par Planète Kami
    const rMem = repondreCerveauKami('Souviens-toi que je préfère Lille et sans stage', {
      offres: CATALOGUE_TEST,
      persona: 'kami',
      memoire: mem,
      persisterMemoire: true,
    });
    expect(rMem.memoireMaj).toBeDefined();
    mem = rMem.memoireMaj!;
    expect(mem.souvenirs.map(s => s.valeur)).toEqual(expect.arrayContaining(['Lille', 'sans stage']));

    // 3. Relecture après réouverture du site (lecture fraîche depuis localStorage par Dark Kami !)
    const memRelue = lireMemoirePlanetes();
    expect(memRelue.souvenirs.length).toBeGreaterThanOrEqual(2);
    const rConsult = repondreCerveauKami('Qu’est-ce que tu as retenu sur moi ?', {
      offres: CATALOGUE_TEST,
      persona: 'dark',
      memoire: memRelue,
    });
    expect(rConsult.texte).toContain('Lille');

    // 4. Recherche ouverte enrichie automatiquement par le carnet (Lille + sans stage)
    const rRech = repondreCerveauKami('Je cherche du cut-out', {
      offres: CATALOGUE_TEST,
      persona: 'kami',
      memoire: memRelue,
    });
    expect(rRech.souvenirsUtilises?.length).toBeGreaterThan(0);
    expect(rRech.offresIds).toContain('mapping-lille-4');
    expect(rRech.offresIds).not.toContain('stage-3d-3');

    // 5. Oubli total sur simple demande vocale/écrite
    const rOubli = repondreCerveauKami('Oublie toute ta mémoire', {
      offres: CATALOGUE_TEST,
      persona: 'kami',
      memoire: memRelue,
      persisterMemoire: true,
    });
    expect(rOubli.memoireMaj?.souvenirs).toHaveLength(0);
    expect(lireMemoirePlanetes().souvenirs).toHaveLength(0);
  });

  it('reconnaît les demandes de navigation dans le Château et préserve deux personnalités radicalement distinctes', () => {
    const navKami = repondreCerveauKami('Emmène-moi dans ma chambre', {
      offres: CATALOGUE_TEST,
      persona: 'kami',
    });
    expect(navKami.navigationChateau?.cible).toBe('chambre');
    expect(navKami.navigationChateau?.cinematique).toBe(true);

    const navDark = repondreCerveauKami('Ouvre la table lumineuse', {
      offres: CATALOGUE_TEST,
      persona: 'dark',
    });
    expect(navDark.navigationChateau?.cible).toBe('atelier');

    // Contraste d'identité : même compliment, deux réactions opposées mais kawaii
    const compKami = repondreCerveauKami('Tu es adorable', { offres: CATALOGUE_TEST, persona: 'kami' });
    const compDark = repondreCerveauKami('Tu es adorable', { offres: CATALOGUE_TEST, persona: 'dark' });
    expect(compKami.emotionVisage).toBe('timide');
    expect(compDark.humeur).toBe('rose');
    expect(compDark.texte).not.toBe(compKami.texte);

    // Règle d'or KAMI : ne postule jamais automatiquement
    const loi = repondreCerveauKami('Est-ce que tu fais un envoi automatique des candidatures ?', {
      offres: CATALOGUE_TEST,
      persona: 'dark',
    });
    expect(loi.texte.toLowerCase()).toContain('jamais');
  });

  it('persiste la discussion de Dark Kami à la réouverture et permet de piloter le Carnet de Mémoire en interface', () => {
    const NavCaptures: string[] = [];
    const { unmount } = render(
      <DarkKamiScene
        offres={CATALOGUE_TEST}
        onNaviguerChateau={nav => NavCaptures.push(nav.cible)}
      />,
    );

    const input = screen.getByLabelText('Parler à Dark Kami');
    fireEvent.change(input, { target: { value: 'Souviens-toi que je préfère le télétravail' } });
    fireEvent.submit(input.closest('form')!);

    expect(lireMemoirePlanetes().souvenirs.some(s => s.valeur === 'Télétravail')).toBe(true);
    expect(lireFilPlanetePersistant('dark').length).toBeGreaterThanOrEqual(2);

    // Demande de passage vers la Chambre depuis l'UI Dark Kami
    fireEvent.change(input, { target: { value: 'Emmène-moi dans ma chambre' } });
    fireEvent.submit(input.closest('form')!);
    const btnPassage = screen.getByRole('button', { name: /Entrer dans la Chambre/i });
    fireEvent.click(btnPassage);
    expect(NavCaptures).toEqual(['chambre']);

    // Démontage (changement de dimension / fermeture) puis réouverture : le fil survit !
    unmount();
    render(<DarkKamiScene offres={CATALOGUE_TEST} />);
    expect(screen.getByText(/Emmène-moi dans ma chambre/i)).toBeTruthy();

    // Ouverture du Carnet de Mémoire et effacement d'un clic
    fireEvent.click(screen.getByRole('button', { name: /Mémoire \(1\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tout oublier/i }));
    expect(lireMemoirePlanetes().souvenirs).toHaveLength(0);
  });

  it('permet d’ajouter et supprimer individuellement un souvenir via CarnetMemoirePlanete', () => {
    let courant = enregistrerSouvenirPlanete(etatMemoireVide(), {
      categorie: 'ville',
      valeur: 'Angoulême',
      extraitSource: 'Test',
      parPersona: 'kami',
    }).etat;

    const { rerender } = render(
      <CarnetMemoirePlanete
        persona="kami"
        memoire={courant}
        onChange={m => { courant = m; }}
        onFermer={() => {}}
      />,
    );

    expect(screen.getByText('Angoulême')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Oublier Angoulême/i }));
    rerender(
      <CarnetMemoirePlanete
        persona="kami"
        memoire={courant}
        onChange={m => { courant = m; }}
        onFermer={() => {}}
      />,
    );
    expect(courant.souvenirs).toHaveLength(0);
    expect(supprimerSouvenirPlanete(courant, { tout: true }).nbSupprimes).toBe(0);
  });
});


describe('Le clin d’œil de Dark Kami', () => {
  it('retrouve la bonne fiche quand on lui reproche de dormir et ne l’invente jamais', () => {
    const ctx = { offres: CATALOGUE_TEST, persona: 'dark' as const };
    const avant = repondreCerveauKami('Quelles sont mes 3 meilleures offres ?', ctx);
    const reponse = repondreCerveauKami('Tu dors ?', { ...ctx, discoursPrecedent: avant.discours });
    expect(reponse.texte).toMatch(/rien écouté/);
    expect(reponse.offresIds).toEqual([avant.offresIds[0]]);
    expect(reponse.texte).toContain(CATALOGUE_TEST.find(o => o.id === avant.offresIds[0])!.entreprise);
    for (const suite of [{ offres: [], discoursPrecedent: avant.discours }, ctx]) {
      const rep = repondreCerveauKami('Tu dors ?', { ...ctx, ...suite });
      expect(rep.texte).not.toMatch(/rien écouté/);
      expect(rep.offresIds).toEqual([]);
    }
  });

  it('tient la porte, rougit et baisse le ton si on lui dit que ça ne va pas', () => {
    const parler = (question: string) => repondreCerveauKami(question, { offres: [], persona: 'dark' });
    expect(parler('Ouvre ta porte, je te laisse deux semaines de tranquillité').texte).toMatch(/failli me convaincre/);
    expect(parler('T’es jaloux ?').texte).toMatch(/fraise/);
    expect(parler('Tu es adorable').humeur).toBe('rose');
    expect(parler('Je suis fatiguée').texte).toMatch(/crayon/);
    expect(parler('J’ai fini ma scène').texte).not.toMatch(/entretien/i);
  });
});

describe('Le fil de la vigie', () => {
  it('répond à la question mobile, recalcule les filtres et suit la deuxième offre', () => {
    const offres=Array.from({length:10},(_,i)=>creerOffre({id:'job'+i,titre:'Animator',entreprise:'Studio '+i,lieu:{ville:i<5?'Paris':'Lyon',pays:'France',codePays:'FR'},teletravail:i<2?'total':'sur_site'}));
    let discours=etatDiscoursInitial();
    function dire(question:string){
      const rep=repondreCerveauKami(question,{offres,persona:'dark',discoursPrecedent:discours});
      discours=rep.discours;
      return rep;
    }
    expect(dire('Ya du boulot ?').offresIds).toHaveLength(3);
    expect(dire('Et en France ?').texte).toContain('10 offres');
    expect(dire('À Paris ?').texte).toContain('5 offres');
    const duo=dire('Plutôt en télétravail ?');
    expect(duo.offresIds).toHaveLength(2);
    expect(dire('Oui').offresIds).toEqual(duo.offresIds);
    expect(dire('Ouvre la 2e').offresIds).toEqual([duo.offresIds[1]]);
    expect(dire('Et le salaire ?').offresIds).toEqual([duo.offresIds[1]]);
    expect(dire('Et à Lyon ?').offresIds).toEqual([]);
    expect(dire('Sans télétravail').texte).toContain('5 offres');
    expect(dire('Sans filtre').texte).toContain('10 offres');
  });
});
