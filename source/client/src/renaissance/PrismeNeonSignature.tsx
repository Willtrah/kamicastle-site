import { useEffect, useMemo, useRef, useState } from 'react';
import { estOffreEnFrance } from '../../../shared/offres';
import { profil } from '../../../shared/profil-joanna';
import { salaireDeOffre } from '../../../shared/salaires';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, type OffreAnalysee, type Specialite } from '../../../shared/types';
import './prisme-neon.css';

type OngletPrisme = 'calque' | 'chrono' | 'radar';
type CourbeId = 'amorti' | 'sakuga' | 'lineaire' | 'impact' | 'pendule';
type CadenceMode = 1 | 2 | 3;

interface BaliseCalque {
  id: string;
  label: string;
  mots: string[];
  categorie: 'studio' | 'outil' | 'metier' | 'lieu';
}

const COURBES: Record<CourbeId, { nom: string; note: string; fn: (u: number) => number }> = {
  amorti: {
    nom: 'Amorti Classique',
    note: 'Départ doux, accélération centrale, arrivée posée — idéal pour l’acting cut-out.',
    fn: u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  },
  sakuga: {
    nom: 'Sakuga Snappy',
    note: 'Anticipation tendue puis claquement sec avec longs amortis en sortie.',
    fn: u => (u < 0.25 ? Math.pow(u / 0.25, 3) * 0.14 : 0.14 + (1 - Math.pow(1 - (u - 0.25) / 0.75, 4)) * 0.86),
  },
  lineaire: {
    nom: 'Linéaire 24 ips',
    note: 'Espacement constant — panoramiques caméra, travelling ou cycles mécaniques.',
    fn: u => u,
  },
  impact: {
    nom: 'Impact Lourd',
    note: 'Accélération gravitaire rapide jusqu’au contact franc (smear sur 2 images).',
    fn: u => Math.pow(u, 2.8),
  },
  pendule: {
    nom: 'Arc Pendulaire',
    note: 'Suspension haute aux extrêmes, vitesse maximale au centre de l’arc.',
    fn: u => 0.5 - 0.5 * Math.cos(u * Math.PI),
  },
};

const RACCOURCIS_HARMONY = [
  { touches: 'Alt + S / F', effet: 'Basculer en pelure d’oignon (Onion Skin) sans quitter le trait' },
  { touches: '[ et ]', effet: 'Naviguer d’une substitution de main/bouche à l’autre instantanément' },
  { touches: 'F5 / Shift + +', effet: 'Étendre l’exposition sur 2s ou 4s pour bloquer le timing avant clean' },
  { touches: 'Ctrl + K / L', effet: 'Poser / couper une interpolation (bloquer en stepped avant les intervalles)' },
  { touches: 'Shift + M', effet: 'Recentrer la vue caméra à 100 % pendant un plan rapide' },
] as const;

const OUTILS_DETECTABLES: Array<{ nom: string; re: RegExp; mots: string[] }> = [
  { nom: 'Toon Boom Harmony', re: /harmony|toon\s*boom/i, mots: ['harmony', 'toon boom'] },
  { nom: 'TVPaint', re: /tvpaint|tv\s*paint/i, mots: ['tvpaint', 'tv paint'] },
  { nom: 'After Effects', re: /after\s*effects|\bae\b/i, mots: ['after effects'] },
  { nom: 'Photoshop', re: /photoshop/i, mots: ['photoshop'] },
  { nom: 'Blender / Grease Pencil', re: /blender|grease\s*pencil/i, mots: ['blender', 'grease pencil'] },
  { nom: 'Storyboard Pro', re: /storyboard\s*pro/i, mots: ['storyboard'] },
  { nom: 'MadMapper / Resolume', re: /madmapper|resolume|mapping/i, mots: ['mapping', 'madmapper', 'resolume'] },
];

const OUTILS_ABSENTS_CV: Array<{ nom: string; re: RegExp }> = [
  { nom: 'Maya', re: /\bmaya\b/i },
  { nom: 'Unreal Engine', re: /\bunreal\b/i },
  { nom: 'Houdini', re: /\bhoudini\b/i },
  { nom: 'Nuke', re: /\bnuke\b/i },
  { nom: 'Cinema 4D', re: /\bcinema\s*4d|\bc4d\b/i },
];

const propre = (s: string) => s.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Extrait les exigences réelles d'une annonce pour le Calque Lumineux (I19). */
function extraireBalisesOffre(o: OffreAnalysee): BaliseCalque[] {
  const balises: BaliseCalque[] = [];
  const studio = propre(o.entreprise);
  if (studio) {
    const motStudio = norm(studio).split(/\s+/).find(w => w.length >= 3) ?? norm(studio);
    balises.push({ id: 'studio', label: studio, mots: [motStudio], categorie: 'studio' });
  }
  const spec = o.analyse.specialites[0];
  if (spec) {
    const motsSpec =
      spec === 'cut_out_2d'
        ? ['cut-out', 'cut out', 'cutout', 'animation 2d', 'animatrice 2d', 'acting']
        : spec === 'layout_posing'
          ? ['layout', 'posing', 'poses cles', 'storyboard', 'cadrage']
          : ['mapping', 'projection', 'scenographie', 'scene'];
    balises.push({ id: `spec-${spec}`, label: LIBELLE_SPECIALITE[spec], mots: motsSpec, categorie: 'metier' });
  }
  const texteComplet = `${o.titre} ${o.description}`;
  for (const outil of OUTILS_DETECTABLES) {
    if (outil.re.test(texteComplet) && balises.length < 6) {
      balises.push({ id: `outil-${outil.nom}`, label: outil.nom, mots: outil.mots, categorie: 'outil' });
    }
  }
  if (o.lieu.ville) {
    balises.push({
      id: 'lieu',
      label: o.lieu.ville,
      mots: [norm(o.lieu.ville), 'distance', 'teletravail', 'mobile', 'disponible'],
      categorie: 'lieu',
    });
  }
  if (o.contrat !== 'Inconnu' && balises.length < 7) {
    balises.push({
      id: 'contrat',
      label: LIBELLE_CONTRAT[o.contrat],
      mots: [norm(LIBELLE_CONTRAT[o.contrat]), 'disponible', 'production', 'equipe'],
      categorie: 'metier',
    });
  }
  if (balises.length < 4) {
    balises.push({
      id: 'prod',
      label: 'Référence série (Wakfu / Bestiale)',
      mots: ['wakfu', 'bestiale', 'tyler cross', 'ewilan', 'cabaret', 'krokis'],
      categorie: 'metier',
    });
  }
  return balises;
}

/**
 * LA SIGNATURE DE NEON — « Le Prisme de Neon · Banc-Titre 24 ips & Calque Lumineux (I19) ».
 *
 * Réunit en un instrument d'atelier ultra-fluide (zéro WebGL, zéro surcoût sur Redmi Note 11) :
 * 1. Le Calque Lumineux (I19, #1 du Petit Déjeuner Royal) : écrire sa candidature sur calque translucide
 *    au-dessus des exigences réelles d'une offre qui s'éteignent au fur et à mesure qu'on y répond ;
 * 2. Le Chrono 24 ips & Cadence Harmony (Carnet #3) : visualiseur d'espacement en 1s / 2s / 3s avec
 *    pelure d'oignon temps réel, convertisseur X-Sheet et raccourcis Toon Boom Harmony ;
 * 3. Le Radar Carrière Live : cartographie polaire cliquable du vrai catalogue d'offres.
 */
export function PrismeNeonSignature({
  offres,
  ouvertParDefaut = false,
  onFiltrerSpecialite,
  onVoirSalaires,
  onVoirFrance,
  onVoirPosesCles,
}: {
  offres: readonly OffreAnalysee[];
  ouvertParDefaut?: boolean;
  onFiltrerSpecialite?: (s: Specialite) => void;
  onVoirSalaires?: () => void;
  onVoirFrance?: () => void;
  onVoirPosesCles?: () => void;
}) {
  const [ouvert, setOuvert] = useState(ouvertParDefaut);
  const [onglet, setOnglet] = useState<OngletPrisme>('calque');

  // ── 1. État du Calque Lumineux (I19) ──
  const topOffres = useMemo(
    () =>
      offres
        .filter(o => o.origine !== 'exemple')
        .slice()
        .sort((a, b) => b.analyse.score - a.analyse.score || b.dateCollecte.localeCompare(a.dateCollecte))
        .slice(0, 8),
    [offres],
  );
  const [offreIdChoisie, setOffreIdChoisie] = useState<string>('');
  const offreActive = useMemo(
    () => topOffres.find(o => o.id === offreIdChoisie) ?? topOffres[0] ?? null,
    [topOffres, offreIdChoisie],
  );
  const [brouillon, setBrouillon] = useState('');
  const [copie, setCopie] = useState(false);

  const balises = useMemo(() => (offreActive ? extraireBalisesOffre(offreActive) : []), [offreActive]);
  const brouillonNorm = useMemo(() => norm(brouillon), [brouillon]);
  const etatsBalises = useMemo(
    () => balises.map(b => ({ ...b, couverte: b.mots.some(m => m && brouillonNorm.includes(norm(m))) })),
    [balises, brouillonNorm],
  );
  const nbCouvertes = etatsBalises.filter(b => b.couverte).length;
  const alertesHorsCv = useMemo(
    () => OUTILS_ABSENTS_CV.filter(o => o.re.test(brouillon)).map(o => o.nom),
    [brouillon],
  );

  const preRemplirCalque = () => {
    if (!offreActive) return;
    const studio = propre(offreActive.entreprise);
    const ville = offreActive.lieu.ville ? ` à ${offreActive.lieu.ville}` : '';
    const spec = offreActive.analyse.specialites[0] ?? 'cut_out_2d';
    const outils = balises.filter(b => b.categorie === 'outil').map(b => b.label).join(' et ');
    const ligneOutil = outils ? ` sur ${outils}` : ' sur Toon Boom Harmony et TVPaint';
    const base =
      spec === 'video_mapping'
        ? `Bonjour l’équipe ${studio}, animatrice 2D et technicienne vidéo mapping (Tiny Cabaret, Krokis), je candidate pour le poste « ${propre(offreActive.titre)} »${ville}. Habituée aux boucles rythmiques${ligneOutil}, je suis disponible pour échanger autour de ma bande démo.`
        : spec === 'layout_posing'
          ? `Bonjour l’équipe ${studio}, animatrice 2D et layout poser (Bestiale, Tyler Cross), je candidate pour « ${propre(offreActive.titre)} »${ville}. J’interviens sur la lisibilité des poses clés, le cadrage et l’acting${ligneOutil}, prête à intégrer votre production.`
          : `Bonjour l’équipe ${studio}, animatrice cut-out 2D (Wakfu, La Quête d’Ewilan), je candidate pour « ${propre(offreActive.titre)} »${ville}. Je travaille${ligneOutil} avec une cadence série fiable et un acting lisible — ma démo est disponible sur demande.`;
    setBrouillon(base);
    setCopie(false);
  };

  const copierBrouillon = async () => {
    if (!brouillon.trim()) return;
    try {
      await navigator.clipboard.writeText(brouillon);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  };

  // ── 2. État du Chrono 24 ips & X-Sheet ──
  const [courbe, setCourbe] = useState<CourbeId>('sakuga');
  const [cadence, setCadence] = useState<CadenceMode>(2);
  const [nbImages, setNbImages] = useState(24);
  const [lecture, setLecture] = useState(true);
  const [frameCourante, setFrameCourante] = useState(0);
  const refSection = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = refSection.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!ouvert || onglet !== 'chrono' || !lecture || !visible) return;
    const reduit = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduit) return;
    // Intervalle réel en ms selon sur 1 (24 ips), sur 2 (12 ips) ou sur 3 (8 ips)
    const ms = Math.round((1000 / 24) * cadence);
    const id = window.setInterval(() => {
      setFrameCourante(f => (f + cadence) % nbImages);
    }, ms);
    return () => window.clearInterval(id);
  }, [ouvert, onglet, lecture, visible, cadence, nbImages]);

  const pointsTiming = useMemo(() => {
    const fn = COURBES[courbe].fn;
    const pts: Array<{ frame: number; pos: number }> = [];
    for (let f = 0; f < nbImages; f += cadence) {
      const u = nbImages <= cadence ? 0 : f / Math.max(1, nbImages - cadence);
      pts.push({ frame: f, pos: fn(Math.min(1, Math.max(0, u))) });
    }
    return pts;
  }, [courbe, nbImages, cadence]);

  const posActuelle = useMemo(() => {
    const fn = COURBES[courbe].fn;
    const u = nbImages <= 1 ? 0 : frameCourante / Math.max(1, nbImages - 1);
    return fn(Math.min(1, Math.max(0, u)));
  }, [courbe, frameCourante, nbImages]);

  const posPrecedente = useMemo(() => {
    const fn = COURBES[courbe].fn;
    const prev = Math.max(0, frameCourante - cadence);
    const u = nbImages <= 1 ? 0 : prev / Math.max(1, nbImages - 1);
    return fn(Math.min(1, Math.max(0, u)));
  }, [courbe, frameCourante, cadence, nbImages]);

  const vitesseInstantanee = Math.abs(posActuelle - posPrecedente);
  const dureeSec = (nbImages / 24).toFixed(2);
  const nbDessinsReels = Math.ceil(nbImages / cadence);

  // ── 3. Données Radar Carrière Live ──
  const statsRadar = useMemo(() => {
    const reelles = offres.filter(o => o.origine !== 'exemple');
    const cut = reelles.filter(o => o.analyse.specialites.includes('cut_out_2d')).length;
    const lay = reelles.filter(o => o.analyse.specialites.includes('layout_posing')).length;
    const map = reelles.filter(o => o.analyse.specialites.includes('video_mapping')).length;
    const fr = reelles.filter(estOffreEnFrance).length;
    const poses = reelles.filter(o => o.analyse.poseCle).length;
    const sal = reelles.filter(o => Boolean(salaireDeOffre(o))).length;
    const maxVal = Math.max(1, cut, lay, map, fr, poses, sal);
    return [
      { id: 'cut_out_2d', label: 'Cut-out 2D', val: cut, ratio: Math.max(0.18, cut / maxVal), action: () => onFiltrerSpecialite?.('cut_out_2d') },
      { id: 'layout_posing', label: 'Layout Posing', val: lay, ratio: Math.max(0.18, lay / maxVal), action: () => onFiltrerSpecialite?.('layout_posing') },
      { id: 'video_mapping', label: 'Vidéo Mapping', val: map, ratio: Math.max(0.18, map / maxVal), action: () => onFiltrerSpecialite?.('video_mapping') },
      { id: 'france', label: 'France', val: fr, ratio: Math.max(0.18, fr / maxVal), action: () => onVoirFrance?.() },
      { id: 'poses', label: 'Poses Clés', val: poses, ratio: Math.max(0.18, poses / maxVal), action: () => onVoirPosesCles?.() },
      { id: 'salaires', label: 'Salaires publiés', val: sal, ratio: Math.max(0.18, sal / maxVal), action: () => onVoirSalaires?.() },
    ] as const;
  }, [offres, onFiltrerSpecialite, onVoirFrance, onVoirPosesCles, onVoirSalaires]);

  const polygoneRadar = useMemo(() => {
    const cx = 150;
    const cy = 122;
    const R = 82;
    return statsRadar
      .map((s, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / statsRadar.length;
        const r = R * s.ratio;
        return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
      })
      .join(' ');
  }, [statsRadar]);

  return (
    <section
      id="prisme-neon"
      ref={refSection}
      className={`prisme-neon-deck${ouvert ? ' est-ouvert' : ''}`}
      aria-label="Le Prisme de Neon — Calque Lumineux I19, Chrono 24 ips et Radar Carrière"
    >
      <div className="pn-bar">
        <div className="pn-brand">
          <span className="pn-sceau" aria-hidden="true">◈</span>
          <div className="pn-titres">
            <span className="pn-kicker">Signé Neon · Doctrine EGO · Top 1</span>
            <h2>Le Prisme d’Atelier — Calque Lumineux &amp; Chrono 24 ips</h2>
          </div>
        </div>
        <div className="pn-bar-actions">
          <span className="pn-chip-meta" aria-hidden="true">
            {balises.length ? `${nbCouvertes}/${balises.length} balises` : 'I19'} · {nbImages}f ({dureeSec}s)
          </span>
          <button
            type="button"
            className="pn-toggle-btn"
            aria-expanded={ouvert}
            onClick={() => setOuvert(v => !v)}
          >
            {ouvert ? 'Replier le Prisme' : 'Ouvrir le Prisme ◈'}
          </button>
        </div>
      </div>

      {ouvert && (
        <div className="pn-body">
          <div className="pn-tabs" role="tablist" aria-label="Modules du Prisme de Neon">
            <button
              type="button"
              role="tab"
              aria-selected={onglet === 'calque'}
              className={onglet === 'calque' ? 'is-active' : ''}
              onClick={() => setOnglet('calque')}
            >
              ✦ Calque Lumineux (I19)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === 'chrono'}
              className={onglet === 'chrono' ? 'is-active' : ''}
              onClick={() => setOnglet('chrono')}
            >
              ⏱ Chrono 24 ips &amp; Harmony
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === 'radar'}
              className={onglet === 'radar' ? 'is-active' : ''}
              onClick={() => setOnglet('radar')}
            >
              ◎ Radar Carrière Live
            </button>
          </div>

          {/* ── ONGLET 1 : LE CALQUE LUMINEUX (I19) ── */}
          {onglet === 'calque' && (
            <div className="pn-calque-grid">
              <div className="pn-calque-gauche">
                <div className="pn-calque-select-wrap">
                  <label htmlFor="pn-offre-select">Annonce placée sous la table lumineuse :</label>
                  <select
                    id="pn-offre-select"
                    value={offreActive?.id ?? ''}
                    onChange={e => {
                      setOffreIdChoisie(e.target.value);
                      setCopie(false);
                    }}
                  >
                    {topOffres.map(o => (
                      <option key={o.id} value={o.id}>
                        {propre(o.entreprise)} — {propre(o.titre)} ({o.analyse.score} %)
                      </option>
                    ))}
                  </select>
                </div>

                <p className="pn-calque-aide">
                  Chaque exigence réelle de l’annonce brille en or sous ton papier calque et <strong>s’éteint doucement</strong> dès que ton texte y répond.
                </p>

                <ul className="pn-balises" aria-label="Exigences de l’annonce sous le calque">
                  {etatsBalises.map(b => (
                    <li key={b.id} className={`pn-balise${b.couverte ? ' est-couverte' : ''}`}>
                      <span className="pn-balise-point" aria-hidden="true">{b.couverte ? '✓' : '✦'}</span>
                      <span>{b.label}</span>
                    </li>
                  ))}
                </ul>

                {alertesHorsCv.length > 0 && (
                  <p className="pn-alerte-rouge" role="alert">
                    Crayon rouge : {alertesHorsCv.join(', ')} n’apparaît pas sur le CV de {profil.identite.prenom_nom}. Vérifie avant d’envoyer.
                  </p>
                )}
              </div>

              <div className="pn-calque-droite">
                <div className="pn-calque-feuille">
                  <div className="pn-calque-perfs" aria-hidden="true"><i /><b /><i /></div>
                  <div className="pn-calque-tete">
                    <span>Papier calque · {nbCouvertes}/{etatsBalises.length} points couverts</span>
                    <div className="pn-calque-btns">
                      <button type="button" className="pn-sub-btn" onClick={preRemplirCalque}>
                        Amorcer avec le CV réel
                      </button>
                      <button type="button" className="pn-sub-btn pn-sub-btn--or" onClick={() => void copierBrouillon()} disabled={!brouillon.trim()}>
                        {copie ? '✓ Copié' : 'Copier'}
                      </button>
                    </div>
                  </div>
                  <label className="sr-only" htmlFor="pn-calque-textarea">Rédiger sur le calque lumineux</label>
                  <textarea
                    id="pn-calque-textarea"
                    rows={5}
                    value={brouillon}
                    onChange={e => {
                      setBrouillon(e.target.value);
                      setCopie(false);
                    }}
                    placeholder="Écris ici ton message de candidature : observe les halos dorés s’éteindre à gauche à mesure que tu réponds aux vrais besoins du studio…"
                  />
                  {offreActive && (
                    <div className="pn-calque-pied">
                      <a href={`#offre/${encodeURIComponent(offreActive.id)}`}>
                        Ouvrir la fiche complète ({propre(offreActive.entreprise)}) ↗
                      </a>
                      <span>Zéro envoi automatique — tu restes maîtresse du clic.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── ONGLET 2 : CHRONO 24 IPS & CADENCE HARMONY ── */}
          {onglet === 'chrono' && (
            <div className="pn-chrono-grid">
              <div className="pn-chrono-scene">
                <div className="pn-chrono-controls">
                  <div className="pn-pill-row" role="group" aria-label="Courbes d’espacement">
                    {(Object.keys(COURBES) as CourbeId[]).map(id => (
                      <button
                        key={id}
                        type="button"
                        className={courbe === id ? 'is-active' : ''}
                        onClick={() => setCourbe(id)}
                      >
                        {COURBES[id].nom}
                      </button>
                    ))}
                  </div>
                  <div className="pn-pill-row" role="group" aria-label="Cadence d’exposition">
                    {([1, 2, 3] as const).map(c => (
                      <button
                        key={c}
                        type="button"
                        className={cadence === c ? 'is-active' : ''}
                        onClick={() => setCadence(c)}
                      >
                        {c === 1 ? 'Sur 1 · 24 ips' : c === 2 ? 'Sur 2 · 12 ips' : 'Sur 3 · 8 ips'}
                      </button>
                    ))}
                    <button type="button" className="pn-play-btn" onClick={() => setLecture(v => !v)}>
                      {lecture ? '❚❚ Pause' : '▶ Jouer'}
                    </button>
                  </div>
                </div>

                {/* Banc-titre d'espacement + pelure d'oignon temps réel */}
                <div className="pn-banc-titre">
                  <svg viewBox="0 0 520 120" className="pn-spacing-svg" aria-label="Visualisation temps réel du timing et de l’espacement">
                    {/* Ligne de trajectoire en arc subtil */}
                    <path d="M 38 78 Q 260 22 482 78" fill="none" stroke="rgba(255,233,168,0.24)" strokeWidth="1.5" strokeDasharray="4 4" />
                    {/* Encoches de spacing (charte d'intervalle) */}
                    {pointsTiming.map(pt => {
                      const x = 38 + pt.pos * 444;
                      const arcY = 78 - Math.sin(pt.pos * Math.PI) * 28;
                      const estCourante = Math.abs(pt.frame - frameCourante) < cadence;
                      return (
                        <g key={pt.frame}>
                          <line x1={x} y1="96" x2={x} y2="108" stroke={estCourante ? '#ffe9a8' : 'rgba(255,233,168,0.38)'} strokeWidth={estCourante ? 2.2 : 1.1} />
                          <circle cx={x} cy={arcY} r={estCourante ? 3.5 : 2.1} fill={estCourante ? '#ffe9a8' : 'rgba(155,242,255,0.42)'} />
                        </g>
                      );
                    })}
                    {/* Fantôme pelure d'oignon (image précédente) */}
                    {(() => {
                      const gx = 38 + posPrecedente * 444;
                      const gy = 78 - Math.sin(posPrecedente * Math.PI) * 28;
                      return <ellipse cx={gx} cy={gy} rx="11" ry="11" fill="rgba(56, 189, 248, 0.24)" stroke="rgba(56, 189, 248, 0.55)" strokeWidth="1" />;
                    })()}
                    {/* Mobile principal avec étirement smear proportionnel à la vitesse */}
                    {(() => {
                      const bx = 38 + posActuelle * 444;
                      const by = 78 - Math.sin(posActuelle * Math.PI) * 28;
                      const rx = 12 + Math.min(18, vitesseInstantanee * 95);
                      const ry = Math.max(7.5, 12 - Math.min(4.5, vitesseInstantanee * 24));
                      return (
                        <ellipse
                          cx={bx}
                          cy={by}
                          rx={rx}
                          ry={ry}
                          fill="#ffe9a8"
                          stroke="#ffffff"
                          strokeWidth="1.6"
                        />
                      );
                    })()}
                    <text x="38" y="20" fill="rgba(255,255,255,0.72)" fontSize="11">Image {String(frameCourante + 1).padStart(2, '0')} / {nbImages}</text>
                    <text x="482" y="20" textAnchor="end" fill="#ffe9a8" fontSize="11">{dureeSec} s · {nbDessinsReels} dessins clés</text>
                  </svg>
                  <p className="pn-courbe-note">{COURBES[courbe].note}</p>
                </div>

                {/* Convertisseur X-Sheet instantané */}
                <label className="pn-xsheet-slider">
                  <span>Longueur du plan : <strong>{nbImages} images</strong> = <strong>{dureeSec} s</strong> à 24 ips ({nbDessinsReels} dessins en {cadence === 1 ? '1s' : cadence === 2 ? '2s' : '3s'})</span>
                  <input
                    type="range"
                    min={12}
                    max={96}
                    step={6}
                    value={nbImages}
                    onChange={e => {
                      setNbImages(Number(e.target.value));
                      setFrameCourante(0);
                    }}
                  />
                </label>
              </div>

              <aside className="pn-harmony-aside" aria-label="Raccourcis vitesse Toon Boom Harmony">
                <h3>Mémo Cadence · Toon Boom Harmony</h3>
                <ul>
                  {RACCOURCIS_HARMONY.map(r => (
                    <li key={r.touches}>
                      <kbd>{r.touches}</kbd>
                      <span>{r.effet}</span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}

          {/* ── ONGLET 3 : RADAR CARRIÈRE & SALAIRES LIVE ── */}
          {onglet === 'radar' && (
            <div className="pn-radar-grid">
              <div className="pn-radar-visuel">
                <svg viewBox="0 0 300 244" className="pn-radar-svg" aria-label="Radar polaire du catalogue en direct">
                  {[0.33, 0.66, 1].map(ring => (
                    <circle key={ring} cx="150" cy="122" r={82 * ring} fill="none" stroke="rgba(255,233,168,0.18)" strokeDasharray={ring < 1 ? '3 4' : undefined} />
                  ))}
                  {statsRadar.map((s, i) => {
                    const ang = -Math.PI / 2 + (i * Math.PI * 2) / statsRadar.length;
                    const x2 = 150 + Math.cos(ang) * 82;
                    const y2 = 122 + Math.sin(ang) * 82;
                    const lx = 150 + Math.cos(ang) * 102;
                    const ly = 122 + Math.sin(ang) * 98;
                    return (
                      <g key={s.id}>
                        <line x1="150" y1="122" x2={x2} y2={y2} stroke="rgba(255,233,168,0.16)" />
                        <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="#f8f3ea" fontSize="9.5" fontWeight="600">
                          {s.label}
                        </text>
                      </g>
                    );
                  })}
                  <polygon
                    points={polygoneRadar}
                    fill="rgba(255, 233, 168, 0.22)"
                    stroke="#ffe9a8"
                    strokeWidth="2"
                  />
                  {statsRadar.map((s, i) => {
                    const ang = -Math.PI / 2 + (i * Math.PI * 2) / statsRadar.length;
                    const px = 150 + Math.cos(ang) * (82 * s.ratio);
                    const py = 122 + Math.sin(ang) * (82 * s.ratio);
                    return <circle key={s.id} cx={px} cy={py} r="4.2" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />;
                  })}
                </svg>
              </div>
              <div className="pn-radar-actions">
                <h3>Projection temps réel sur tes {offres.length} offres</h3>
                <p className="pn-calque-aide">Clique un axe pour filtrer immédiatement la sélection sur le tableau des offres.</p>
                <div className="pn-radar-cards">
                  {statsRadar.map(s => (
                    <button key={s.id} type="button" className="pn-radar-card" onClick={s.action}>
                      <span>{s.label}</span>
                      <strong>{s.val}</strong>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
