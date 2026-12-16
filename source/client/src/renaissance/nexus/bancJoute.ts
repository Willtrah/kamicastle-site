/** Banc de dialogue hors navigateur. Aucune mesure de physique ou d'audio ici.
 * Depuis source, exécuter
 * node --import tsx --input-type=module -e "import { rapport } from './client/src/renaissance/nexus/bancJoute.ts';console.log(rapport())"
 */
import { lignes, type Camp, type Ligne } from './repliques';
import { noms, ouvrirPartie, prochaine, type Geste } from './moteurJoute';

const lieux = ['glace', 'bureau', 'aura', 'nuit', 'sakura', 'nexus'];
function serie(graine: number) {
  let n = graine;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function compter() {
  const catalogue = lignes();
  function distribution(camp: Camp, critere: 'sujet' | 'humeur' | 'moment') {
    const dist: Record<string, number> = {};
    for (const l of catalogue) {
      if (l.camp === camp) dist[l[critere]] = (dist[l[critere]] ?? 0) + 1;
    }
    return dist;
  }
  return (['kami', 'dark'] as const).map((camp) => ({
    camp,
    total: catalogue.filter((l) => l.camp === camp).length,
    sujets: distribution(camp, 'sujet'),
    humeurs: distribution(camp, 'humeur'),
    moments: distribution(camp, 'moment'),
  }));
}
type Tour = { geste: Geste; ligne: Ligne };
export function simuler(nombre = 120) {
  const hasard = serie(15122026);
  const textes = new Set<string>();
  const empreintes = new Set<string>();
  const exemples: string[] = [];
  let memoire: number[] = [];
  let prises = 0,
    doublons = 0,
    comparaisons = 0,
    entreDeux = 0,
    parPartie = 0,
    anciennes = new Set<string>();
  const derniere: Record<Camp, string> = { kami: '', dark: '' };
  const victoires = { kami: 0, dark: 0 };
  for (let i = 0; i < nombre; i++) {
    const lieu = lieux[i % lieux.length]!;
    const choix: Camp = (i + Math.floor(i / lieux.length)) % 2 ? 'dark' : 'kami';
    const heure = [6, 14, 19, 23][(i + Math.floor(i / lieux.length)) % 4]!;
    const tours: Tour[] = [];
    const dejaVues = new Set<string>();
    let p = ouvrirPartie(choix, lieu, heure, memoire);
    for (let n = 0; n < 18 && !p.vainqueur; n++) {
      const geste: Geste =
        n === 1 && i % 3 === 0
          ? 'interruption'
          : n === 2 && i % 3 === 1
            ? 'rire'
            : n === 4 && i % 3 === 2
              ? 'silence'
              : 'suite';
      const pression = i % 4 === 0 && n >= 6 ? 0.7 : 0;
      p = prochaine(p, geste, pression, hasard);
      const ligne = p.courante!;
      tours.push({ geste, ligne });
      if (derniere[ligne.camp] === ligne.texte) doublons++;
      if (derniere[ligne.camp]) comparaisons++;
      derniere[ligne.camp] = ligne.texte;
      if (anciennes.has(ligne.texte)) entreDeux++;
      if (dejaVues.has(ligne.texte)) parPartie++;
      prises++;
      textes.add(ligne.texte);
      dejaVues.add(ligne.texte);
    }
    if (!p.vainqueur) throw Error('Joute sans verdict');
    memoire = p.memoire;
    anciennes = dejaVues;
    victoires[p.vainqueur]++;
    empreintes.add(tours.map((t) => t.ligne.texte).join('|'));
    if (i < 3) {
      const recap = tours.map(
        ({ ligne: l, geste }) =>
          '- ' +
          noms[l.camp] +
          (geste === 'suite' ? '' : ' [' + geste + (geste === 'interruption' ? ' demandée]' : ' demandé]')) +
          (l.moment === 'silence' ? ' [pause de 1,25 s]' : '') +
          ' « ' +
          l.texte +
          ' »',
      );
      exemples.push(
        [
          '### ' + (i + 1) + ' · ' + lieu + ' · ' + heure + ' h · ' + noms[choix] + ' ouvre',
          '',
          ...recap,
          '',
          'Victoire de ' +
            noms[p.vainqueur] +
            '. Planète Kami ' +
            p.points.kami +
            ' points, Dark Kami ' +
            p.points.dark +
            ' points.',
        ].join('\n'),
      );
    }
  }
  return {
    nombre,
    prises,
    textes: textes.size,
    empreintes: empreintes.size,
    doublons,
    comparaisons,
    entreDeux,
    parPartie,
    victoires,
    exemples,
  };
}
export function rapport() {
  const [kami, dark] = compter();
  const b = simuler();
  const tableau = (k: 'sujets' | 'humeurs' | 'moments') => {
    const noms = [...new Set([...Object.keys(kami![k]), ...Object.keys(dark![k])])];
    return [
      '| ' + k + ' | Planète Kami | Dark Kami |',
      '|---|---:|---:|',
      ...noms.map((n) => '| ' + n + ' | ' + (kami![k][n] ?? 0) + ' | ' + (dark![k][n] ?? 0) + ' |'),
    ].join('\n');
  };
  return [
    '# Joute du Nexus · banc de dialogue du 15 décembre 2026',
    'Reproduire depuis le dossier source avec la commande suivante.',
    '```sh\nnode --import tsx --input-type=module -e "import { rapport } from \'./client/src/renaissance/nexus/bancJoute.ts\';console.log(rapport())"\n```',
    '## Banque originale',
    kami!.total +
      ' textes pour Planète Kami et ' +
      dark!.total +
      ' pour Dark Kami. Les comptes portent sur les textes distincts, sans multiplication par la vitesse, le score ou la voix. Chaque ligne possède une humeur, un sujet et un moment. Les lignes de choix et de naissance sont jouées en dehors de la manche.',
    tableau('humeurs'),
    tableau('sujets'),
    tableau('moments'),
    '## Variété observée',
    b.nombre +
      ' joutes simulées à la suite, ' +
      b.prises +
      ' prises de parole, ' +
      b.textes +
      ' textes distincts et ' +
      b.empreintes +
      ' transcriptions différentes. ' +
      b.victoires.kami +
      ' victoires de Planète Kami et ' +
      b.victoires.dark +
      ' de Dark Kami.',
    'Répétition entre deux prises consécutives du même personnage, manches comprises, ' +
      b.doublons +
      ' sur ' +
      b.comparaisons +
      ' (' +
      ((100 * b.doublons) / b.comparaisons).toFixed(2).replace('.', ',') +
      ' %). Réutilisation dans la même manche, ' +
      b.parPartie +
      ' sur ' +
      b.prises +
      '. Réutilisation d’une réplique de la manche juste avant, ' +
      b.entreDeux +
      ' sur ' +
      b.prises +
      ' (' +
      ((100 * b.entreDeux) / b.prises).toFixed(2).replace('.', ',') +
      ' % de toutes les prises). Sur la série complète, ' +
      ((1 - b.textes / b.prises) * 100).toFixed(2).replace('.', ',') +
      ' % des prises réemploient un texte déjà entendu.',
    'Le banc injecte une suite pseudo-aléatoire reproductible, graine 15122026. Six contextes, quatre horaires, deux premiers locuteurs. Une interruption au deuxième tour, un rire au troisième ou une amorce suivie de silence au cinquième, en alternance selon la manche. Une manche sur quatre reçoit une entrée de test de 0,7 à partir du septième tour, les autres 0. Le moteur de particules et la naissance ne sont pas exécutés ici. Ces tests portent sur les répliques, jamais sur une performance vocale ou physique.',
    '## Ce que le duel fait vraiment',
    'Paires écrites autour d’une même image, d’une question et de sa réponse. Sauf intervention, la riposte est celle de cette paire. Entre les paires, le sujet varie avec le lieu, l’heure, l’écart de score et la pression. Les 50 derniers identifiants sont retenus en mémoire de visite. Quand le sujet est épuisé, la paire la plus ancienne y revient. La fin de manche peut être précédée d’une bascule puis d’une victoire si le réacteur ne franchit pas son seuil.',
    'Points de jeu par humeur. Blessé 1, calme ou tendre 2, vif ou taquin 3, triomphant, en colère ou en fusion 4. Le calme après la colère rapporte 1 point bonus. Une prise à au moins 3 points lance une impulsion, une fois, même si on met la phrase en pause. Le réacteur seul décide d’une naissance. La barre représente la part de chaque camp augmentée d’un point de chaque côté pour éviter un dénominateur nul, avec une oscillation visuelle liée à la force du tour.',
    'Le navigateur doit signaler deux voix françaises locales de noms et d’identifiants distincts. Aucune demande à un service distant et aucun MP3 de secours dans cette scène. Si la paire manque, si le son est coupé ou si la synthèse échoue, les poses, répliques et points continuent avec un état textuel explicite. La synchronisation suit les événements de la voix, sans mesure du volume réel. Le timbre dépend de l’appareil. Les rires et souffles sont écrits et interprétés par la synthèse, leur qualité varie.',
    'Les créneaux horaires comptent seulement quatre textes par planète, le sujet égalité quatre et le souffle quatre. La mémoire porte sur les échanges récemment joués et le score, sans analyse libre du sens. Le choix de la prochaine paire peut produire une rupture de sujet. Les prises déjà entendues reviennent à long terme.',
    '## Transcriptions de simulation',
    ...b.exemples,
  ].join('\n\n');
}
