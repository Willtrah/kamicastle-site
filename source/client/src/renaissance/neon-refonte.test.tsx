// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chercher, comprendre, lexiqueOffres, type Demande } from '../../../shared/dialogue-planete';
import { analyserOffre } from '../../../collector/scoring/score';
import { profil } from '../../../shared/profil-joanna';
import type { Offre, OffreAnalysee } from '../../../shared/types';
import { RechercheKamiBarre } from './RechercheKamiBarre';
import { RevoirSiPanneau } from './RevoirSiPanneau';
import { PortailChateauNeon } from './PortailChateauNeon';
import { DarkKamiScene } from './DarkKamiScene';
import { PrismeNeonSignature } from './PrismeNeonSignature';
import { EchoStudioPanneau } from './EchoStudioPanneau';
import {
  OrbitwellGlassDeck,
  LaboratoireOptiqueVerre,
  sdRoundBox,
  roundBoxSurfaceNormal,
  refract3D,
  fresnelSchlick,
} from './OrbitwellGlassDeck';
import { DecorPeint, PLAQUES } from '../v2/decor/DecorPeint';
import { analyserPhraseCvDarkKami, repondreCerveauKami } from '../../../shared/renaissance/cerveau-kami';
import { creerQuestionRevoirSi, PRESETS_REVOIR_SI } from '../../../shared/renaissance/revoir-si';
import { preparerParoleKami, ouvertureBoucheKami } from '../../../shared/parole-kami';
import { lireRepereEchoOffre } from '../../../shared/renaissance/reperes-echo';

function offreAnalysee(partiel: Partial<Offre> & { id: string; titre: string; entreprise: string }): OffreAnalysee {
  const base: Offre = {
    id: partiel.id,
    titre: partiel.titre,
    entreprise: partiel.entreprise,
    lieu: partiel.lieu ?? { ville: 'Paris', pays: 'France', codePays: 'FR' },
    contrat: partiel.contrat ?? 'CDD',
    teletravail: partiel.teletravail ?? 'hybride',
    dateCollecte: partiel.dateCollecte ?? '2026-12-06T09:00:00.000Z',
    datePublication: partiel.datePublication ?? '2026-12-06T08:00:00.000Z',
    urlOrigine: partiel.urlOrigine ?? 'https://studio.test/offre',
    sources: partiel.sources ?? [{ sourceId: 's1', nom: partiel.entreprise, url: 'https://studio.test/offre', vuLe: '2026-12-06T09:00:00.000Z' }],
    description: partiel.description ?? 'Animation 2D sur Toon Boom Harmony.',
    contacts: partiel.contacts ?? [],
    dureeLibelle: partiel.dureeLibelle ?? null,
    experienceLibelle: partiel.experienceLibelle ?? null,
    contactsNote: partiel.contactsNote ?? null,
    origine: partiel.origine ?? 'reelle',
  };
  return { ...base, analyse: analyserOffre(base, profil) };
}

afterEach(() => {
  cleanup();
});

describe('RechercheKamiBarre · recherche contextuelle sur les offres', () => {
  it('supporte une demande initiale puis un affinement géographique et le retrait de critères', () => {
    const offres = [
      offreAnalysee({
        id: 'o-paris',
        titre: 'Storyboarder 2D Série Manga',
        entreprise: 'Studio Lumière',
        lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
        description: 'Storyboard 2D pour série anime et jeu vidéo sur Toon Boom Harmony.',
      }),
      offreAnalysee({
        id: 'o-geneve',
        titre: 'Storyboarder 2D Animation',
        entreprise: 'Studio Sillage',
        lieu: { ville: 'Genève', pays: 'Suisse', codePays: 'CH' },
        description: 'Storyboard et layout 2D sur Toon Boom Storyboard Pro.',
      }),
    ];

    const lexique = lexiqueOffres(offres);
    let demande: Demande | null = comprendre('storyboard à Paris', null, lexique);
    const r1 = chercher(offres, demande);
    expect(r1.complets.map(x => x.offre.id)).toContain('o-paris');

    // Affinement en second tour : « Et en Suisse ? »
    demande = comprendre('Et en Suisse ?', demande, lexique);
    const r2 = chercher(offres, demande);
    expect(r2.complets.map(x => x.offre.id)).toContain('o-geneve');

    const onRetirer = vi.fn();
    const onReinit = vi.fn();
    render(
      <RechercheKamiBarre
        ouvert
        onBasculer={vi.fn()}
        demande={demande}
        resultat={r2}
        offres={offres}
        onSoumettre={vi.fn()}
        onRetirerCritere={onRetirer}
        onReinitialiser={onReinit}
      />,
    );

    expect(screen.getByText(/Demander à Kami/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Toutes les offres' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Toutes les offres' }));
    expect(onReinit).toHaveBeenCalledTimes(1);
  });
});

describe('RevoirSiPanneau · décision en suspens', () => {
  it('enregistre une question pré-remplie puis affiche le passage daté attribué', () => {
    const offre = offreAnalysee({
      id: 'sillage-1',
      titre: 'Animateur 2D Cut-out',
      entreprise: 'Studio Sillage',
      description: 'Un extrait d’animation est demandé. Contrat CDD 6 mois.',
    });
    const onEnregistrer = vi.fn();
    const onChangerEtat = vi.fn();
    const onRetirer = vi.fn();

    const { rerender } = render(
      <RevoirSiPanneau
        offre={offre}
        questionActive={null}
        onEnregistrer={onEnregistrer}
        onChangerEtat={onChangerEtat}
        onRetirer={onRetirer}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: PRESETS_REVOIR_SI[0]!.libelleCourt }));
    expect(onEnregistrer).toHaveBeenCalledWith(offre, PRESETS_REVOIR_SI[0]!.question);

    const active = creerQuestionRevoirSi(offre, PRESETS_REVOIR_SI[0]!.question, '2026-12-06T09:00:00.000Z');
    rerender(
      <RevoirSiPanneau
        offre={offre}
        questionActive={active}
        onEnregistrer={onEnregistrer}
        onChangerEtat={onChangerEtat}
        onRetirer={onRetirer}
      />,
    );

    expect(screen.getByText(/Un extrait d’animation est demandé/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Marquer relue' }));
    expect(onChangerEtat).toHaveBeenCalledWith('sillage-1', 'relue');
  });
});

describe('PortailChateauNeon · château de papier 360° & portes', () => {
  it('expose les 5 portes cliquables et tourne au clavier sur 72 vues', () => {
    const onOuvrirPorte = vi.fn();
    render(
      <PortailChateauNeon
        pause
        nbOffres={12}
        nbPosesCles={4}
        onOuvrirPorte={onOuvrirPorte}
      />,
    );

    expect(screen.getByText(/VUE 00\/72/)).toBeTruthy();
    const cadre = screen.getByRole('application');
    fireEvent.keyDown(cadre, { key: 'ArrowRight' });
    expect(screen.getByText(/VUE 01\/72/)).toBeTruthy();

    const boutonsAtelier = screen.getAllByRole('button', { name: /L’Atelier/i });
    expect(boutonsAtelier.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(boutonsAtelier[0]!);
    expect(onOuvrirPorte).toHaveBeenCalledWith('atelier');
  });
});

describe('Cerveau Kami & Dark Kami · zéro même pavé + canon complet', () => {
  const offresTest = [
    offreAnalysee({
      id: 'ankama-1',
      titre: 'Animatrice 2D Cut-out Harmony',
      entreprise: 'Ankama Animations',
      lieu: { ville: 'Roubaix', pays: 'France', codePays: 'FR' },
      description: 'Animation cut-out 2D sur Toon Boom Harmony. Salaire : 36 000 € brut par an.',
    }),
    offreAnalysee({
      id: 'fortiche-1',
      titre: 'Layout Artist 2D',
      entreprise: 'Fortiche Production',
      lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
      description: 'Layout et posing narratif 2D, sensibilité acting. 42 000 € / an.',
    }),
  ];

  it('ne répète jamais le même pavé sur des questions variées ou libres', () => {
    const questions = [
      'Quels sont les salaires publiés ?',
      'Quelles sont mes meilleures offres ?',
      'Comment aller plus vite sur Harmony ?',
      'Parle-moi de Fortiche',
      'Que penses-tu des nuages en aquarelle ?',
      'Que penses-tu de la musique de film ?',
    ];
    const reponses: string[] = [];
    questions.forEach((q, i) => {
      const r = repondreCerveauKami(q, { offres: offresTest, persona: 'kami', tour: i, historiqueReponses: reponses });
      expect(r.texte).not.toMatch(/Je n’ai pas compris\. Essaie un métier/i);
      expect(reponses).not.toContain(r.texte);
      reponses.push(r.texte);
    });
    expect(reponses[0]).toMatch(/42\s*000|36\s*000/);
    expect(reponses[3]).toMatch(/Fortiche/i);
  });

  it('respecte le canon Dark Kami (Porte Interdite, Rose Intégral, Empathie, Crayon CV)', () => {
    const porte = repondreCerveauKami('Ouvre ta porte interdite !', { offres: offresTest, persona: 'dark', tour: 0 });
    expect(porte.humeur).toBe('porte');
    expect(porte.texte).toMatch(/porte|Non/i);

    const rose = repondreCerveauKami('T’es vraiment adorable Dark Kami', { offres: offresTest, persona: 'dark', tour: 0 });
    expect(rose.humeur).toBe('rose');
    expect(rose.cameo?.de).toBe('kami');

    const empathie = repondreCerveauKami('J’ai encore eu un refus, je suis fatiguée', { offres: offresTest, persona: 'dark', tour: 1 });
    expect(empathie.humeur).toBe('douce');
    expect(empathie.texte).toMatch(/Wakfu|rythme|refus/i);

    const diag = analyserPhraseCvDarkKami('Je me permets de vous écrire car je suis très motivée et passionnée.');
    expect(diag.conseils.length).toBeGreaterThanOrEqual(2);
    expect(diag.proposition).toMatch(/Harmony|Wakfu|cut-out/i);
  });
});

describe('DarkKamiScene & 6e Dimension Dark Kami', () => {
  const offresTest = [
    offreAnalysee({
      id: 'ankama-1',
      titre: 'Animatrice 2D Cut-out',
      entreprise: 'Ankama',
      description: 'Toon Boom Harmony, 36 000 € brut par an.',
    }),
  ];

  it('affiche Dark Kami, sa Porte Interdite sur scène et ses 4 onglets (Dialogue, Crayon CV, Contrechamp, Casse-Planètes)', () => {
    render(<DarkKamiScene offres={offresTest} />);
    expect(screen.getByText(/DK 🟢 Actif/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Porte Interdite [▾▸]/i }));
    fireEvent.click(screen.getByRole('button', { name: /La poignée/i }));
    expect(screen.getAllByText(/poignée|atelier|verrouill|fermée|tranquillité|interdit/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /Crayon CV/i }));
    expect(screen.getByText(/Version studio/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Contrechamp/i }));
    expect(screen.getByText(/Angle de la lampe/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Casse-Planètes/i }));
    expect(screen.getByRole('button', { name: /TIR PLEINE PATATE/i })).toBeTruthy();
  });

  it('DecorPeint dark n’émet aucune requête image 404 et expose ses jetons obsidienne', () => {
    const { container } = render(<DecorPeint ambiance="dark" pause />);
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(document.documentElement.dataset.decor).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--decor-lumiere')).toBe(PLAQUES.dark.lumiere);
  });
});

describe('PrismeNeonSignature · Signature Neon (Calque Lumineux I19, Chrono 24 ips, Radar)', () => {
  const offresTest = [
    offreAnalysee({
      id: 'ankama-1',
      titre: 'Animatrice 2D Cut-out Harmony',
      entreprise: 'Ankama',
      lieu: { ville: 'Roubaix', pays: 'France', codePays: 'FR' },
      description: 'Animation cut-out 2D sur Toon Boom Harmony. Salaire : 38 000 € brut par an.',
    }),
  ];

  it('éteint les balises réelles du Calque Lumineux I19 pendant la frappe et avertit en crayon rouge hors CV', () => {
    render(<PrismeNeonSignature offres={offresTest} ouvertParDefaut />);
    const zone = screen.getByLabelText(/Rédiger sur le calque lumineux/i);
    fireEvent.change(zone, { target: { value: 'Bonjour Ankama, animatrice cut-out sur Toon Boom Harmony à Roubaix, je connais aussi Maya.' } });
    expect(screen.getByText(/Crayon rouge : Maya/i)).toBeTruthy();
    expect(screen.getByText(/points couverts/i).textContent).toMatch(/[3-9]\//);

    fireEvent.click(screen.getByRole('tab', { name: /Chrono 24 ips/i }));
    expect(screen.getByText(/Mémo Cadence · Toon Boom Harmony/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Radar Carrière Live/i }));
    expect(screen.getByText(/Projection temps réel sur tes 1 offres/i)).toBeTruthy();
  });
});

describe('Carbon Acte V · Conversation vivante multi-tours ("yo" -> discussion -> recherche)', () => {
  const offresSuisse = [
    offreAnalysee({
      id: 'ankama-roubaix',
      titre: 'Animatrice 2D Cut-out Harmony',
      entreprise: 'Ankama',
      lieu: { ville: 'Roubaix', pays: 'France', codePays: 'FR' },
      description: 'Animation 2D sur Toon Boom Harmony.',
    }),
    offreAnalysee({
      id: 'sillage-geneve',
      titre: 'Storyboarder 2D Animation',
      entreprise: 'Studio Sillage',
      lieu: { ville: 'Genève', pays: 'Suisse', codePays: 'CH' },
      description: 'Storyboard 2D et mise en scène sur Toon Boom Storyboard Pro.',
    }),
  ];

  it('n’envoie aucune offre sur "yo" ni sur "t’as passé une bonne journée ?", puis trouve l’offre au 3e tour', () => {
    const t1 = repondreCerveauKami('yo', { offres: offresSuisse, persona: 'kami', tour: 0 });
    expect(t1.conversationPure).toBe(true);
    expect(t1.offresIds).toEqual([]);
    expect(t1.recherche).toBeNull();
    expect(t1.demande).toBeNull();
    expect(t1.texte).not.toMatch(/piste n°\s*1/i);

    const t2 = repondreCerveauKami('t’as passé une bonne journée ?', {
      offres: offresSuisse,
      persona: 'kami',
      tour: 1,
      historiqueReponses: [t1.texte],
    });
    expect(t2.conversationPure).toBe(true);
    expect(t2.offresIds).toEqual([]);
    expect(t2.recherche).toBeNull();
    expect(t2.demande).toBeNull();
    expect(t2.texte).not.toMatch(/piste n°\s*1/i);

    const t3 = repondreCerveauKami('du storyboard en Suisse', {
      offres: offresSuisse,
      persona: 'kami',
      tour: 2,
      historiqueReponses: [t1.texte, t2.texte],
    });
    expect(t3.conversationPure).toBeFalsy();
    expect(t3.offresIds).toContain('sillage-geneve');
  });
});

describe('Carbon Acte V · Parole fidèle (Claude Code PR #99) & Marquages Écho Studio', () => {
  it('prépare la lecture orale fidèle sans perdre les chiffres ni les noms de studios et anime la bouche', () => {
    const segments = preparerParoleKami(
      '◈ Salut ! M. Martin chez Fortiche propose 42 000 € brut par an. Tu veux regarder la fiche ?',
      'douce',
    );
    expect(segments.length).toBe(3);
    expect(segments[1]!.texte).toContain('M. Martin');
    expect(segments[1]!.texte).toContain('42 000 €');
    expect(segments[2]!.emotion).toBe('curieuse');
    expect(ouvertureBoucheKami({ active: true, emotion: 'douce', impulsion: 100 }, 140, false)).toBeGreaterThan(0.5);
    expect(ouvertureBoucheKami({ active: false, emotion: 'douce', impulsion: 100 }, 140, false)).toBe(0);
  });

  it('persiste les repères personnels de Joanna sur un exercice Écho Studio séparément des indications du studio', () => {
    localStorage.clear();
    const offre = offreAnalysee({
      id: 'echo-test-1',
      titre: 'Animatrice 2D Cut-out',
      entreprise: 'Ankama',
      description: 'Animation 2D sur Toon Boom Harmony.',
    });
    render(<EchoStudioPanneau offre={offre} />);
    expect(screen.getByText(/Mes repères personnels/i)).toBeTruthy();

    const baliseBtn = screen.getByRole('button', { name: /À montrer dans ma démo/i });
    fireEvent.click(baliseBtn);
    const note = screen.getByLabelText(/Note ou marquage personnel/i);
    fireEvent.change(note, { target: { value: 'Tester un overshoot de 2 frames sur la cape' } });

    const repere = lireRepereEchoOffre(localStorage, 'echo-test-1');
    expect(repere.balises).toContain('demo');
    expect(repere.notePersonnelle).toContain('overshoot de 2 frames');
  });
});

describe('Carbon Acte V · Gate of Babylon (Liquid Glass Ouvrage #01 & Deck Orbital Ouvrage #02)', () => {
  it('vérifie la physique optique de Snell-Descartes (centre net, biseau réfractif, Fresnel Schlick) et monte le Deck Orbital', () => {
    expect(sdRoundBox(0, 0, 60, 30, 14)).toBeLessThan(-10);
    const centre = roundBoxSurfaceNormal(0, 0, 60, 30, 14, 16, 1);
    expect(centre.inside).toBe(true);
    expect(centre.edgeFactor).toBe(0);
    expect(centre.nz).toBe(1);

    const bord = roundBoxSurfaceNormal(54, 0, 60, 30, 14, 16, 1);
    expect(bord.inside).toBe(true);
    expect(bord.edgeFactor).toBeGreaterThan(0);
    const snell = refract3D(0, 0, -1, bord.nx, bord.ny, bord.nz, 1 / 1.45);
    expect(snell.tir).toBe(false);
    expect(Math.abs(snell.rx)).toBeGreaterThan(0);
    expect(fresnelSchlick(0.15)).toBeGreaterThan(fresnelSchlick(0.95));

    const offres = [
      offreAnalysee({
        id: 'orb-1',
        titre: 'Animatrice 2D Cut-out Harmony',
        entreprise: 'Fortiche Production',
      }),
    ];
    render(
      <>
        <OrbitwellGlassDeck offres={offres} pause />
        <LaboratoireOptiqueVerre />
      </>,
    );
    expect(screen.getByText(/GATE OF BABYLON · DECK ORBITAL 24 IPS/i)).toBeTruthy();
    expect(screen.getByText(/OUVRAGE #01 LIQUID GLASS/i)).toBeTruthy();
  });
});
