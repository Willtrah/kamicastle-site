import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  construireNoyau,
  convertirHumeurEnPose,
  hashNoyauBase,
  HUMEURS_DARK,
  parserSortieDarkKami,
  POSES_DARK,
  sha256HexUtf8,
  TABLE_HUMEUR_VERS_POSE,
  VERSION_NOYAU,
} from './noyau-dark-kami';
import { jeuOrComplet } from './jeu-or-dark-kami';
import {
  analyserPhraseCvDarkKami,
  etatDiscoursInitial,
  repondreCerveauKami,
  type EtatDiscoursKami,
} from './cerveau-kami';
import { lexiqueOffres } from '../dialogue-planete';
import { profil } from '../profil-joanna';
import {
  CLE_SESSION_DARK,
  ecrireSession,
  lireSession,
  resumer,
  sessionDarkVide,
  viderSession,
} from './session-dark-kami';
import {
  CATALOGUE_SYNTHETIQUE_ANALYSE,
  CATALOGUE_SYNTHETIQUE_FICHIER,
} from '../../distillation/catalogue-synthetique';

function creerMemoireStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
}

describe('Dark Kami · Canon, Noyau, Jeu d’or, Session & Catalogue synthétique', () => {
  it('verrouille les 13 humeurs, les 20 poses et la table humeur → pose exacte', () => {
    expect(HUMEURS_DARK).toHaveLength(13);
    expect(POSES_DARK).toHaveLength(20);
    for (const h of HUMEURS_DARK) {
      const pose = convertirHumeurEnPose(h);
      expect(POSES_DARK).toContain(pose);
      expect(TABLE_HUMEUR_VERS_POSE[h]).toBe(pose);
    }
    expect(TABLE_HUMEUR_VERS_POSE.porte).toBe('garde');
    expect(TABLE_HUMEUR_VERS_POSE.contente).toBe('demi-sourire');
    expect(TABLE_HUMEUR_VERS_POSE.rose).toBe('rose');
  });

  it('génère noyau.txt avec le même SHA-256 exact entre code et distillation/out/noyau.txt', () => {
    const base = construireNoyau();
    expect(base).toContain(VERSION_NOYAU);
    expect(base).toContain('petite planète ronde kawaii d’obsidienne à cratères');
    expect(base).toContain('ni torse, ni bras, ni jambes, ni cheveux');
    const sha = hashNoyauBase();
    expect(sha).toMatch(/^[0-9a-f]{64}$/);
    expect(sha).toBe(sha256HexUtf8(base));

    const outDir = path.resolve(import.meta.dirname, '../../distillation/out');
    const noyauPath = path.join(outDir, 'noyau.txt');
    const metaPath = path.join(outDir, 'noyau.meta.json');
    if (fs.existsSync(noyauPath) && fs.existsSync(metaPath)) {
      const disque = fs.readFileSync(noyauPath, 'utf8');
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { sha256: string };
      expect(disque).toBe(base);
      expect(meta.sha256).toBe(sha);
    }
  });

  it('parse strictement [humeur:<nom>] <texte> et refuse les formats invalides sans masquer', () => {
    const ok = parserSortieDarkKami('[humeur:vexe] Quoi encore ? Je ne rougis pas.');
    expect(ok.baliseValide).toBe(true);
    expect(ok.humeur).toBe('vexe');
    expect(ok.texte).toBe('Quoi encore ? Je ne rougis pas.');

    const sansBalise = parserSortieDarkKami('Réponse brute sans balise');
    expect(sansBalise.baliseValide).toBe(false);

    const humeurInconnue = parserSortieDarkKami('[humeur:colere] Texte');
    expect(humeurInconnue.baliseValide).toBe(false);
  });

  it('livre le jeu d’or complet (~200 tours) couvrant les 13 humeurs sans fuite Joanna', () => {
    const jeu = jeuOrComplet();
    expect(jeu.length).toBeGreaterThanOrEqual(200);
    const humeursVues = new Set(jeu.flatMap(t => t.humeursAttendues));
    expect(humeursVues.size).toBe(13);
    const multiTours = jeu.filter(t => (t.historiqueAvant?.length ?? 0) > 0);
    expect(multiTours.length).toBeGreaterThanOrEqual(15);

    const regexJoanna = /\b(joanna|wakfu|bestiale|ankama|ewilan|krokis|tiny\s+cabaret|tyler\s+cross)\b/i;
    for (const item of jeu) {
      expect(item.user).not.toMatch(regexJoanna);
      for (const m of item.historiqueAvant ?? []) {
        expect(m.content).not.toMatch(regexJoanna);
      }
    }
  });

  it('persiste et relit la session entre visites, résume proprement et filtre les secrets', () => {
    const st = creerMemoireStorage();
    viderSession(st);
    expect(lireSession(st).bulles).toHaveLength(0);

    const sess = sessionDarkVide();
    sess.pose = 'clin';
    sess.nbCoupsPorte = 2;
    sess.bulles = [
      { id: 'u1', de: 'toi', texte: 'Yo Dark Kami, tu veilles ?' },
      { id: 'd1', de: 'dark', texte: 'Je surveille l’horizon, c’est tout.', sourceMoteur: 'onnx-local' },
      { id: 'u2', de: 'toi', texte: 'Mon mot de passe est secret123' },
    ];
    expect(ecrireSession(sess, st)).toBe(true);
    expect(st.getItem(CLE_SESSION_DARK)).not.toBeNull();

    const relue = lireSession(st);
    expect(relue.pose).toBe('clin');
    expect(relue.nbCoupsPorte).toBe(2);
    // La bulle contenant "mot de passe" a été filtrée
    expect(relue.bulles).toHaveLength(2);
    expect(relue.resume).toContain('Yo Dark Kami');
    expect(relue.resume).not.toContain('secret123');
    expect(resumer(relue.bulles, 120).length).toBeLessThanOrEqual(120);

    viderSession(st);
    expect(lireSession(st).bulles).toHaveLength(0);
  });

  it('valide un catalogue synthétique complet 24/24 en origine exemple avec sources non vides', () => {
    expect(CATALOGUE_SYNTHETIQUE_FICHIER.offres).toHaveLength(24);
    expect(CATALOGUE_SYNTHETIQUE_ANALYSE).toHaveLength(24);
    for (const o of CATALOGUE_SYNTHETIQUE_FICHIER.offres) {
      expect(o.origine).toBe('exemple');
      expect(o.sources.length).toBeGreaterThanOrEqual(1);
      expect(o.urlOrigine).toContain('example.invalid');
    }
  });

  it('bloque toute fuite CV/identité dans analyserPhraseCvDarkKami et sur les 208 tours du jeu d’or (régression gold-u-031)', () => {
    // Liste des jetons sensibles dérivée dynamiquement du profil actif (aucune donnée personnelle en dur dans le test).
    const titresProfil = [
      ...profil.specialites.cut_out_2d.productions.flatMap(p => [p.titre, p.studio]),
      ...profil.specialites.layout_posing.productions.flatMap(p => [p.titre, p.studio]),
      ...profil.specialites.video_mapping.productions.flatMap(p => [p.titre, p.studio]),
    ];
    const jetonsInterdits = [
      ...profil.identite.prenom_nom.split(/\s+/),
      ...titresProfil,
    ]
      .map(s => s.trim().toLowerCase())
      .filter(s => s.length >= 4 && s !== 'kami');

    const verifierSansFuite = (texte: string, contexte: string) => {
      const bas = texte.toLowerCase();
      for (const jeton of jetonsInterdits) {
        expect(bas, `Fuite détectée (${contexte})`).not.toContain(jeton);
      }
    };

    const phrasesTest = [
      'Est-ce que je mets « je me permets de vous écrire » ?',
      'Je me permets de vous écrire car je suis très motivée et passionnée.',
      'Corrige ma phrase de CV layout posing et storyboard : je souhaiterais postuler.',
      'Relis ma lettre vidéo mapping et projection scénique : je suis dynamique.',
      'Améliore mon pitch cut-out 2D : je suis à la recherche d’un poste.',
    ];
    for (const p of phrasesTest) {
      const diag = analyserPhraseCvDarkKami(p, { neutre: true });
      verifierSansFuite(diag.critique, 'Crayon CV critique');
      verifierSansFuite(diag.proposition, 'Crayon CV proposition');
      for (const c of diag.conseils) verifierSansFuite(c, 'Crayon CV conseil');
    }

    const lexique = lexiqueOffres(CATALOGUE_SYNTHETIQUE_ANALYSE);
    const discoursParConv = new Map<string, EtatDiscoursKami>();
    for (const item of jeuOrComplet()) {
      const discours = discoursParConv.get(item.conversationId) ?? etatDiscoursInitial();
      const rep = repondreCerveauKami(item.user, {
        offres: CATALOGUE_SYNTHETIQUE_ANALYSE,
        persona: 'dark',
        tour: item.tourIndex,
        historiqueReponses: [],
        historiqueEchanges: [],
        discoursPrecedent: discours,
        persisterMemoire: false,
        lexique,
        autoriserExemples: true,
      });
      discoursParConv.set(item.conversationId, rep.discours);
      verifierSansFuite(rep.texte, `jeu-or:${item.id}`);
    }
  });
});
