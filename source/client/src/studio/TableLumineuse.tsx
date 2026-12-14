import {cycle,poseDuCycle} from './aller-retour';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useStudio } from './Studio';
import { LARGEUR, HAUTEUR, MAX_IMAGES, MAX_TRAITS, MAX_POINTS, STOCKAGE_TABLE, TAILLE_SAUVEGARDE, borner, creerImage, copierTraits, lireProjet, dessinerImage, dessinerTrait, exporterSVG, type ImageTable, type Point, type ProjetTable, type Trait } from './tableModel';
import { EssaiExposition } from './EssaiExposition';
import { analyserTenueSuivante, creerPlanAtterrissageFictif } from './essai-exposition';
import './table-lumineuse.css';
import { CielPrive } from '../renaissance/CielPrive';

// Isolation de la seule image active, gomme comprise, sans les repères ni la pelure.
function decoupeCeleste(traits: Trait[]) {
  const page = creerCanvas();
  const encre = page.getContext('2d')!;
  dessinerImage(encre, traits);
  const pixels = encre.getImageData(0,0,LARGEUR,HAUTEUR).data;
  let x = LARGEUR, y = HAUTEUR, finX = -1, finY = -1;
  for (let i=3; i<pixels.length; i+=4) if (pixels[i]! > 12) {
    const col = (i >> 2) % LARGEUR, ligne = Math.floor((i >> 2) / LARGEUR);
    x = Math.min(x,col); y = Math.min(y,ligne);
    finX = Math.max(finX,col); finY = Math.max(finY,ligne);
  }
  if (finX < 0) return null;
  const cote = Math.max(finX-x+1,finY-y+1);
  const copie = document.createElement('canvas');
  copie.width = copie.height = 320;
  const ctx = copie.getContext('2d')!;
  // Renforcer le trait lorsque l'original est réduit à la taille du médaillon.
  for (const dx of [-1,0,1]) for (const dy of [-1,0,1])
    ctx.drawImage(page, (x+finX+1-cote)/2, (y+finY+1-cote)/2, cote, cote, 8+dx, 8+dy, 304, 304);
  ctx.globalCompositeOperation = 'source-in';
  const or = ctx.createLinearGradient(0,0,80,320);
  or.addColorStop(0,'#ffb342'); or.addColorStop(.45,'#fffada'); or.addColorStop(1,'#ffcb65');
  ctx.fillStyle = or;
  ctx.fillRect(0,0,320,320);
  return copie.toDataURL('image/png');
}

type Historique = { avant: Trait[][]; apres: Trait[][] };
const NUANCIER = [ ['#35304d', 'Encre'], ['#a66cd7', 'Iris'], ['#da678e', 'Sakura'], ['#498caa', 'Lagon'], ['#67957b', 'Sauge'], ['#bc8551', 'Miel'] ] as const;
const creerCanvas = () => { const c = document.createElement('canvas'); c.width = LARGEUR; c.height = HAUTEUR; return c; };
const enBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Le dessin n’a pas pu être exporté.')), 'image/png'));
function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = nom; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Vignette({ image }: { image: ImageTable }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current; const ctx = c?.getContext('2d'); if (!c || !ctx) return; ctx.setTransform(.1, 0, 0, .1, 0, 0); dessinerImage(ctx, image.traits); }, [image]);
  return <canvas ref={ref} width={96} height={60} aria-hidden="true" />;
}

/** Crée un petit flipbook 6 poses 24 ips pré-dessiné pour montrer immédiatement la pelure d'oignon et l'animation. */
function creerFilmDemo(): ImageTable[] {
  return Array.from({ length: 6 }, (_, f) => {
    const phase = (f / 6) * Math.PI * 2;
    const cx = LARGEUR * (0.28 + (f / 5) * 0.44);
    const cy = HAUTEUR * 0.52 - Math.abs(Math.sin(phase)) * 110;
    const r = 34 + Math.sin(phase) * 6;
    const etoile: Point[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 2 + f * 0.28;
      const rad = i % 2 === 0 ? r : r * 0.42;
      etoile.push({ x: borner(cx + Math.cos(a) * rad, 20, LARGEUR - 20), y: borner(cy + Math.sin(a) * rad, 20, HAUTEUR - 20), p: 0.78 });
    }
    const ruban: Point[] = Array.from({ length: 14 }, (__, k) => {
      const t = k / 13;
      return {
        x: borner(LARGEUR * (0.16 + t * 0.68), 20, LARGEUR - 20),
        y: borner(HAUTEUR * 0.72 + Math.sin(t * Math.PI * 2 + phase) * 28, 20, HAUTEUR - 20),
        p: 0.65,
      };
    });
    return creerImage([
      { outil: 'stylo', couleur: '#da678e', taille: 5, points: etoile },
      { outil: 'stylo', couleur: '#a66cd7', taille: 4, points: ruban },
    ]);
  });
}

export interface EtatTableVivante {
  imageIndex: number;
  totalImages: number;
  modifie: boolean;
  titre: string;
}

/** Atelier autonome : aucun envoi ni enregistrement serveur avant le clic « Épingler ». */
export default function TableLumineuse({
  actif = true,
  onEtatTable,
}: {
  actif?: boolean;
  onEtatTable?: (etat: EtatTableVivante) => void;
} = {}) {
  const { admin, ajouterOeuvre } = useStudio();
  const [images, setImages] = useState<ImageTable[]>(() => creerFilmDemo());
  const [index, setIndex] = useState(0);
  const [titre, setTitre] = useState('Mon petit film');
  const [outil, setOutil] = useState<Trait['outil']>('stylo');
  const [couleur, setCouleur] = useState<string>(NUANCIER[0][0]);
  const [taille, setTaille] = useState(5);
  const [pelure, setPelure] = useState(true);
  const [ips, setIps] = useState(24);
  const [boucle, setBoucle] = useState(true);
  const [retour,setRetour]=useState(false);
  const longueur=cycle(images.length,retour);
  const [lecture, setLecture] = useState(false);
  const [reduit, setReduit] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [copie, setCopie] = useState<Trait[] | null>(null);
  const [reprise, setReprise] = useState<ProjetTable | null>(null);
  const [modifie, setModifie] = useState(false);
  const [message, setMessage] = useState('Trace une idée, puis duplique l’image pour la faire bouger.');
  const [travail, setTravail] = useState<'video' | 'mur' | null>(null);
  const [publier, setPublier] = useState(false);
  const [publicMur, setPublicMur] = useState(false);
  const [confirmation, setConfirmation] = useState<'effacer' | 'supprimer' | 'nouveau' | 'reprendre' | 'exemple' | null>(null);
  const [essaiOuvert, setEssaiOuvert] = useState(false);
  const [revision, setRevision] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const essaiTriggerRef = useRef<HTMLButtonElement>(null);
  const courant = useRef<Trait | null>(null);
  const historique = useRef(new Map<string, Historique>());
  const couches = useRef<HTMLCanvasElement[]>([]);
  const geometrie = useRef<DOMRect | null>(null);
  const pointeur = useRef<number | null>(null);
  const positionClavier = useRef<Point>({ x: LARGEUR / 2, y: HAUTEUR / 2, p: .7 });
  const focusClavier = useRef(false);
  const dessinRaf = useRef(0);
  const peinture = useRef<() => void>(() => {});
  const vivant = useRef(true);
  const interrompreExport = useRef<(() => void) | null>(null);
  const image = images[index] ?? images[0]!;
  const analyseEssai = useMemo(() => analyserTenueSuivante(images, index), [images, index]);
  const bloque = lecture || travail !== null || essaiOuvert;
  const histoire = historique.current.get(image.id);
  void revision; // Les piles restent hors du modèle sauvegardé ; ce compteur actualise leurs boutons.

  const demanderDessin = useCallback(() => {
    if (!dessinRaf.current) dessinRaf.current = requestAnimationFrame(() => { dessinRaf.current = 0; peinture.current(); });
  }, []);

  peinture.current = () => {
    const ctx = canvas.current?.getContext('2d'); if (!ctx) return;
    if (!couches.current.length) couches.current = [creerCanvas(), creerCanvas(), creerCanvas()];
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fffdf9'; ctx.fillRect(0, 0, LARGEUR, HAUTEUR);
    const fantome = (n: number, teinte: string, couche: HTMLCanvasElement) => {
      const voisine = images[n]; const g = couche.getContext('2d'); if (!voisine || !g) return;
      dessinerImage(g, voisine.traits); g.globalCompositeOperation = 'source-in'; g.fillStyle = teinte; g.fillRect(0, 0, LARGEUR, HAUTEUR); g.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = .22; ctx.drawImage(couche, 0, 0); ctx.globalAlpha = 1;
    };
    if (pelure && !lecture) { fantome(index - 1, '#d53e71', couches.current[0]!); fantome(index + 1, '#2d86ba', couches.current[1]!); }
    const couche = couches.current[2]!; const g = couche.getContext('2d');
    if (g) { dessinerImage(g, image.traits); if (courant.current) dessinerTrait(g, courant.current); ctx.drawImage(couche, 0, 0); }
    if (focusClavier.current && !lecture) {
      const p = positionClavier.current; ctx.strokeStyle = '#6c4499'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  };

  useEffect(() => { if (!essaiOuvert && actif) demanderDessin(); }, [images, index, pelure, lecture, essaiOuvert, actif, demanderDessin]);
  useEffect(() => { if (!actif) setLecture(false); }, [actif]);
  useEffect(() => {
    onEtatTable?.({ imageIndex: index, totalImages: images.length, modifie, titre });
  }, [index, images.length, modifie, titre, onEtatTable]);
  useEffect(() => {
    vivant.current = true;
    try { const texte = localStorage.getItem(STOCKAGE_TABLE); if (texte) { const projet = lireProjet(texte); if (projet) setReprise(projet); else setMessage('L’ancienne sauvegarde est illisible. Elle reste conservée sur cet appareil.'); } } catch { setMessage('Le stockage local est indisponible. Tu peux toujours exporter tes dessins.'); }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mouvement = () => { setReduit(media.matches); if (media.matches) setLecture(false); };
    const visibilite = () => { if (document.hidden) { setLecture(false); interrompreExport.current?.(); } };
    media.addEventListener('change', mouvement); document.addEventListener('visibilitychange', visibilite);
    return () => { vivant.current = false; cancelAnimationFrame(dessinRaf.current); dessinRaf.current = 0; interrompreExport.current?.(); media.removeEventListener('change', mouvement); document.removeEventListener('visibilitychange', visibilite); couches.current = []; };
  }, []);
  useEffect(() => {
    if (!modifie) return;
    const sortir = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', sortir); return () => window.removeEventListener('beforeunload', sortir);
  }, [modifie]);
  useEffect(() => {
    if (!lecture || reduit) return;
    const debut = performance.now(); const premier = index; let raf = 0;
    const jouer = (maintenant: number) => {
      const frame = premier + Math.max(0,Math.floor((maintenant - debut) / (1000 / ips)));
      if (!boucle && frame >= longueur) { setIndex(retour?0:images.length - 1); setLecture(false); return; }
      setIndex(poseDuCycle(frame,images.length,retour)); raf = requestAnimationFrame(jouer);
    };
    raf = requestAnimationFrame(jouer); return () => cancelAnimationFrame(raf);
    // L'index initial devient la tête de lecture ; il ne doit pas relancer l'horloge à chaque image.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecture, ips, boucle, images.length, reduit,retour,longueur]);

  const remplacer = (traits: Trait[], garderHistorique = true) => {
    if (garderHistorique) { const h = historique.current.get(image.id) ?? { avant: [], apres: [] }; h.avant.push(image.traits); if (h.avant.length > 30) h.avant.shift(); h.apres = []; historique.current.set(image.id, h); }
    setImages(liste => liste.map(i => i.id === image.id ? { ...i, traits } : i)); setModifie(true); setRevision(n => n + 1);
  };
  const finirTrait = () => { const trait = courant.current; courant.current = null; pointeur.current = null; if (trait?.points.length) remplacer([...image.traits, trait]); demanderDessin(); };
  const debutTrait = (p: Point) => {
    if (bloque) return;
    if (image.traits.length >= MAX_TRAITS) { setMessage('Cette image a beaucoup de traits. Passe à une nouvelle image ou annule un trait.'); return; }
    courant.current = { outil, couleur, taille: outil === 'gomme' ? taille * 3 : taille, points: [p] }; demanderDessin();
  };
  const ajouterPoint = (p: Point) => {
    const trait = courant.current; if (!trait || trait.points.length >= MAX_POINTS) return;
    const dernier = trait.points[trait.points.length - 1]!;
    if (Math.hypot(p.x - dernier.x, p.y - dernier.y) > .7) trait.points.push(p);
    demanderDessin();
  };
  const point = (e: { clientX: number; clientY: number; pressure: number; pointerType: string }): Point => {
    const rect = geometrie.current!;
    return { x: borner((e.clientX - rect.left) / rect.width * LARGEUR, 0, LARGEUR), y: borner((e.clientY - rect.top) / rect.height * HAUTEUR, 0, HAUTEUR), p: e.pointerType === 'pen' ? borner(e.pressure || .1, .1, 1) : .7 };
  };
  const commencer = (e: PointerEvent<HTMLCanvasElement>) => {
    if (bloque || !e.isPrimary || e.button !== 0 || courant.current) return;
    e.preventDefault(); geometrie.current = e.currentTarget.getBoundingClientRect(); e.currentTarget.setPointerCapture(e.pointerId); pointeur.current = e.pointerId; focusClavier.current = false; debutTrait(point(e));
  };
  const tracer = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!courant.current || e.pointerId !== pointeur.current || !geometrie.current) return;
    const evenements = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const evenement of evenements) ajouterPoint(point(evenement));
  };
  const annuler = (retablir = false) => {
    if (bloque) return; const h = historique.current.get(image.id); if (!h) return;
    const source = retablir ? h.apres : h.avant; const cible = retablir ? h.avant : h.apres; const traits = source.pop();
    if (traits) { cible.push(image.traits); remplacer(traits, false); }
  };
  const clavier = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (bloque) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); annuler(e.shiftKey); return; }
    if (e.key === 'Escape') { courant.current = null; demanderDessin(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (courant.current) finirTrait(); else debutTrait({ ...positionClavier.current }); return; }
    const pas = e.shiftKey ? 24 : 8; const p = positionClavier.current;
    if (e.key === 'ArrowLeft') p.x = borner(p.x - pas, 0, LARGEUR);
    else if (e.key === 'ArrowRight') p.x = borner(p.x + pas, 0, LARGEUR);
    else if (e.key === 'ArrowUp') p.y = borner(p.y - pas, 0, HAUTEUR);
    else if (e.key === 'ArrowDown') p.y = borner(p.y + pas, 0, HAUTEUR);
    else return;
    e.preventDefault(); ajouterPoint({ ...p }); demanderDessin();
  };
  const inserer = (traits: Trait[] = []) => {
    if (images.length >= MAX_IMAGES || bloque) return; const nouvelle = creerImage(copierTraits(traits));
    setImages(l => [...l.slice(0, index + 1), nouvelle, ...l.slice(index + 1)]); setIndex(index + 1); setModifie(true);
  };
  const ouvrirExempleAtterrissage = () => {
    const plan = creerPlanAtterrissageFictif();
    setImages(plan.images);
    setIndex(5);
    setTitre(plan.titre);
    setIps(plan.ips);
    historique.current.clear();
    setModifie(false);
    setEssaiOuvert(false);
    setMessage('Exemple fictif d’atterrissage ouvert sur l’image 06 (contact).');
  };
  const fermerEssai = useCallback(() => {
    setEssaiOuvert(false);
    requestAnimationFrame(() => { essaiTriggerRef.current?.focus(); });
  }, []);
  const confirmer = () => {
    if (confirmation === 'effacer') remplacer([]);
    if (confirmation === 'supprimer' && images.length > 1) { historique.current.delete(image.id); setImages(l => l.filter(i => i.id !== image.id)); setIndex(Math.max(0, index - 1)); setModifie(true); }
    if (confirmation === 'nouveau') { setImages([creerImage()]); setIndex(0); setTitre('Mon petit film'); historique.current.clear(); setModifie(false); }
    if (confirmation === 'reprendre' && reprise) { setImages(reprise.images); setIndex(0); setTitre(reprise.titre); setIps(reprise.ips); historique.current.clear(); setModifie(false); setMessage('Ton dernier film est ouvert. La sauvegarde reste disponible.'); }
    if (confirmation === 'exemple') { ouvrirExempleAtterrissage(); }
    setConfirmation(null);
  };
  const sauvegarder = () => {
    const projet: ProjetTable = { v: 1, titre, ips, images, date: new Date().toISOString() }; const texte = JSON.stringify(projet);
    if (texte.length > TAILLE_SAUVEGARDE || !lireProjet(texte)) { setMessage('Ce film est trop détaillé pour le stockage local. Exporte-le en vidéo ou en images.'); return; }
    try { localStorage.setItem(STOCKAGE_TABLE, texte); setReprise(projet); setModifie(false); setMessage('Film enregistré sur cet appareil. Utilise « Reprendre » pour le retrouver.'); } catch { setMessage('Le stockage de cet appareil est plein ou bloqué. Exporte ton dessin pour le conserver.'); }
  };
  const instantane = () => {
    const sortie = creerCanvas(); const c = sortie.getContext('2d')!; const traits = creerCanvas(); dessinerImage(traits.getContext('2d')!, image.traits);
    c.fillStyle = '#fffdf9'; c.fillRect(0, 0, LARGEUR, HAUTEUR); c.drawImage(traits, 0, 0); return sortie;
  };
  const exportImage = async (format: 'png' | 'svg') => {
    try { const blob = format === 'svg' ? new Blob([exporterSVG(image.traits)], { type: 'image/svg+xml' }) : await enBlob(instantane()); telecharger(blob, `kami-image-${String(index + 1).padStart(2, '0')}.${format}`); setMessage(`Image ${index + 1} exportée en ${format.toUpperCase()}.`); } catch { setMessage('L’export n’a pas abouti. Essaie l’autre format.'); }
  };
  const webm = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function' && MediaRecorder.isTypeSupported('video/webm');
  const exporterFilm = async () => {
    if (!webm || bloque) return; setTravail('video'); setLecture(false); setMessage('Préparation du film… Garde cet onglet ouvert.');
    const sortie = creerCanvas(); const couche = creerCanvas(); const ctx = sortie.getContext('2d')!; const c = couche.getContext('2d')!;
    const piste = sortie.captureStream(ips); let recorder: MediaRecorder | null = null; let raf = 0; let interrompu = false;
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        recorder = new MediaRecorder(piste, { mimeType: 'video/webm', videoBitsPerSecond: 2_000_000 }); const morceaux: Blob[] = [];
        recorder.ondataavailable = e => { if (e.data.size) morceaux.push(e.data); };
        recorder.onerror = () => reject(new Error('Export vidéo indisponible'));
        recorder.onstop = () => interrompu ? reject(new Error('Export interrompu')) : resolve(new Blob(morceaux, { type: 'video/webm' }));
        interrompreExport.current = () => { interrompu = true; if (recorder?.state !== 'inactive') recorder?.stop(); };
        const debut = performance.now(); const duree = Math.max(1, Math.ceil(ips / longueur)) * longueur / ips * 1000;
        let derniere = -1;
        const dessiner = (temps: number) => {
          if (interrompu) return;
          const frame = poseDuCycle(Math.max(0,Math.floor((temps - debut) / 1000 * ips)),images.length,retour);
          if (frame !== derniere) { dessinerImage(c, images[frame]!.traits); ctx.fillStyle = '#fffdf9'; ctx.fillRect(0, 0, LARGEUR, HAUTEUR); ctx.drawImage(couche, 0, 0); derniere = frame; }
          if (temps - debut >= duree) { if (recorder?.state === 'recording') recorder.stop(); return; }
          raf = requestAnimationFrame(dessiner);
        };
        recorder.start(); dessiner(debut);
      });
      if (vivant.current) { telecharger(blob, 'kami-petit-film.webm'); setMessage('Film WebM exporté. Les films très courts sont répétés pour durer au moins une seconde.'); }
    } catch { if (vivant.current) setMessage(interrompu ? 'Export interrompu. Tu peux le relancer.' : 'Ce navigateur ne permet pas cet export vidéo. Les exports PNG et SVG restent disponibles.'); }
    finally { cancelAnimationFrame(raf); piste.getTracks().forEach(t => t.stop()); interrompreExport.current = null; if (vivant.current) setTravail(null); }
  };
  const epingler = async () => {
    if (!admin || bloque || !titre.trim()) return; setTravail('mur');
    try {
      const blob = await enBlob(instantane());
      const resultat = await ajouterOeuvre(blob, 'table-lumineuse.png', { titre: titre.trim(), cat: 'dessin', public: publicMur }, { w: LARGEUR, h: HAUTEUR });
      if (!vivant.current) return;
      if (resultat.ok) { setPublier(false); setMessage(publicMur ? 'Dessin épinglé sur ton mur public.' : 'Dessin conservé dans ta chambre, en privé.'); }
      else setMessage('Le dessin n’a pas été épinglé. Vérifie ta connexion à la chambre, puis réessaie.');
    } catch { if (vivant.current) setMessage('Le dessin n’a pas pu être préparé. Ton film reste intact.'); }
    finally { if (vivant.current) setTravail(null); }
  };

  return <section className="table-lumiere" aria-labelledby="table-titre">
    <header className="table-entete"><div><h2 id="table-titre">Une idée. Quelques images. Un mouvement.</h2><p>Dessine, décale un détail, regarde-le prendre vie.</p></div><span className="table-cadence" aria-label={`${ips} images par seconde`}>{ips}<small>images / s</small></span></header>
    {essaiOuvert && analyseEssai.possible ? (
      <EssaiExposition
        images={images}
        ips={ips}
        analyse={analyseEssai}
        reduit={reduit}
        onFermer={fermerEssai}
      />
    ) : (
      <>
        <div className="table-nom"><label htmlFor="table-nom-film">Titre du film</label><input id="table-nom-film" value={titre} maxLength={80} disabled={bloque} onChange={e => { setTitre(e.target.value); setModifie(true); }} /><span>{modifie ? 'Modifications non enregistrées' : reprise ? 'Sauvegarde locale disponible' : 'Création sur cet appareil'}</span></div>
        <div className="table-outils" aria-label="Outils de dessin">
          <div className="table-groupe" role="group" aria-label="Instrument"><button type="button" aria-pressed={outil === 'stylo'} disabled={bloque} onClick={() => setOutil('stylo')}>✎ Stylo</button><button type="button" aria-pressed={outil === 'gomme'} disabled={bloque} onClick={() => setOutil('gomme')}>Gomme</button></div>
          <div className="table-nuancier" role="group" aria-label="Couleur du trait">{NUANCIER.map(([hex, nom]) => <button key={hex} type="button" aria-label={nom} title={nom} aria-pressed={couleur === hex} disabled={bloque} onClick={() => { setCouleur(hex); setOutil('stylo'); }}><span style={{ backgroundColor: hex }} /></button>)}</div>
          <label className="table-epaisseur">Trait <input aria-label="Épaisseur du trait" type="range" min="1" max="16" value={taille} disabled={bloque} onChange={e => setTaille(Number(e.target.value))} /><output>{taille}</output></label>
          <div className="table-groupe"><button type="button" disabled={bloque || !histoire?.avant.length} onClick={() => annuler()}>↶ Annuler</button><button type="button" disabled={bloque || !histoire?.apres.length} onClick={() => annuler(true)}>↷ Rétablir</button></div>
        </div>
        <div className="table-plan"><span className="table-perforations" aria-hidden="true" /><canvas ref={canvas} width={LARGEUR} height={HAUTEUR} tabIndex={bloque ? -1 : 0} aria-label={`Surface de dessin, image ${index + 1} sur ${images.length}`} aria-describedby="table-aide-clavier" onPointerDown={commencer} onPointerMove={tracer} onPointerUp={e => { if (e.pointerId === pointeur.current) finirTrait(); }} onPointerCancel={finirTrait} onLostPointerCapture={finirTrait} onFocus={() => { focusClavier.current = true; demanderDessin(); }} onBlur={() => { focusClavier.current = false; if (courant.current) finirTrait(); demanderDessin(); }} onKeyDown={clavier} /><div className="table-legende"><span><b>{String(index + 1).padStart(2, '0')}</b> / {String(images.length).padStart(2, '0')}</span><label><input type="checkbox" checked={pelure} onChange={e => setPelure(e.target.checked)} disabled={lecture} /> Pelure d’oignon</label><span className="table-voisines"><i /> Avant <i /> Après</span></div></div>
        {!bloque && <CielPrive dessiner={() => decoupeCeleste(image.traits)} />}
        <div className="table-transport"><div className="table-groupe"><button type="button" disabled={bloque || index === 0} aria-label="Image précédente" onClick={() => setIndex(n => Math.max(0, n - 1))}>←</button><button className="table-jouer" type="button" disabled={travail !== null || reduit || images.length < 2} aria-pressed={lecture} onClick={() => { if (courant.current) finirTrait(); setLecture(v => !v); }}>{lecture ? 'Ⅱ Pause' : '▷ Lire le film'}</button><button type="button" disabled={bloque || index >= images.length - 1} aria-label="Image suivante" onClick={() => setIndex(n => Math.min(images.length - 1, n + 1))}>→</button></div><button ref={essaiTriggerRef} type="button" className="table-essai-btn" data-testid="table-btn-essayer" disabled={bloque || confirmation !== null || publier || !analyseEssai.possible} title={!analyseEssai.possible ? analyseEssai.message : 'Comparer Original et +1 image au contact sans modifier le dessin'} onClick={() => { if (courant.current) finirTrait(); if (analyseEssai.possible) setEssaiOuvert(true); }}>Essayer +1 image</button><label>Cadence <select aria-label="Cadence de lecture" value={ips} disabled={bloque} onChange={e => { setIps(Number(e.target.value)); setModifie(true); }}><option value={6}>6 images / s</option><option value={12}>12 images / s</option><option value={24}>24 images / s</option></select></label><label><input type="checkbox" checked={boucle} onChange={e => setBoucle(e.target.checked)} disabled={travail !== null} /> En boucle</label><label title="Lecture et export WebM sans doubler les images aux extrémités"><input type="checkbox" checked={retour} disabled={bloque||images.length<2} onChange={e=>setRetour(e.target.checked)}/> Aller-retour</label><span>{longueur} images · {(longueur / ips).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s</span></div>
        {!analyseEssai.possible && <p className="table-essai-indice">{analyseEssai.message}</p>}
        {reduit && <p className="table-information">Mouvement réduit activé : parcours les images avec les flèches. L’export du film reste disponible.</p>}
        <label className="pc-scrub"><span>Image {index+1} / {images.length}</span><input type="range" min={1} max={images.length} value={index+1} aria-label="Parcourir les dessins" disabled={bloque} onChange={e=>setIndex(Number(e.target.value)-1)}/><output>{Math.round(1000*index/ips)} ms</output></label>
        <div className="table-frise"  role="group" aria-label="Images du film">{images.map((i, n) => <button key={i.id} type="button" className={n === index ? 'est-selectionnee' : ''} aria-pressed={n === index} aria-label={`Sélectionner l’image ${n + 1}`} disabled={bloque} onClick={() => setIndex(n)}><Vignette image={i} /><span>{String(n + 1).padStart(2, '0')}</span></button>)}</div>
        <div className="table-actions-images"><button type="button" disabled={bloque || images.length >= MAX_IMAGES} onClick={() => inserer()}>＋ Image vide</button><button type="button" disabled={bloque || images.length >= MAX_IMAGES} onClick={() => inserer(image.traits)}>Dupliquer</button><button type="button" disabled={bloque} onClick={() => { setCopie(copierTraits(image.traits)); setMessage(`Image ${index + 1} copiée. « Coller après » en crée une copie à l’endroit choisi.`); }}>Copier</button><button type="button" disabled={bloque || !copie || images.length >= MAX_IMAGES} onClick={() => { if (copie) inserer(copie); }}>Coller après</button><button type="button" disabled={bloque || !image.traits.length} onClick={() => setConfirmation('effacer')}>Effacer les traits</button><button type="button" disabled={bloque || images.length < 2} onClick={() => setConfirmation('supprimer')}>Supprimer l’image</button><span>{images.length} / {MAX_IMAGES} images</span></div>
        {confirmation && <div className="table-confirmation" role="group" aria-label="Confirmation"><p>{confirmation === 'effacer' ? 'Effacer les traits de cette image ? Tu pourras les rétablir.' : confirmation === 'supprimer' ? 'Supprimer cette image du film ?' : confirmation === 'reprendre' ? 'Ouvrir le film enregistré et remplacer le travail affiché ?' : confirmation === 'exemple' ? 'Ouvrir le plan d’atterrissage fictif (12 images) et remplacer le brouillon non enregistré ?' : 'Commencer un nouveau film ? Exporte ou enregistre celui-ci pour le conserver.'}</p><button type="button" onClick={confirmer}>Confirmer</button><button type="button" onClick={() => setConfirmation(null)}>Garder mon travail</button></div>}
        <footer className="table-sortie"><div><button type="button" className="table-principal" disabled={bloque} onClick={sauvegarder}>Enregistrer sur cet appareil</button><button type="button" disabled={bloque || !reprise} onClick={() => setConfirmation('reprendre')}>Reprendre</button><button type="button" disabled={bloque} onClick={() => setConfirmation('nouveau')}>Nouveau film</button><button type="button" data-testid="table-btn-exemple" disabled={bloque} onClick={() => modifie ? setConfirmation('exemple') : ouvrirExempleAtterrissage()}>Exemple atterrissage (12 img)</button></div><div><button type="button" disabled={bloque} onClick={() => void exportImage('png')}>Image PNG</button><button type="button" disabled={bloque} onClick={() => void exportImage('svg')}>Dessin SVG</button><button type="button" disabled={bloque || !webm} onClick={() => void exporterFilm()}>{travail === 'video' ? 'Export en cours…' : 'Film WebM'}</button>{admin && <button type="button" disabled={bloque} onClick={() => setPublier(v => !v)}>Épingler ce dessin</button>}</div></footer>
        {!webm && <p className="table-information">L’export vidéo n’est pas pris en charge ici. Les images PNG et SVG restent disponibles.</p>}
        {publier && admin && <div className="table-epingler"><h3>Épingler l’image {index + 1}</h3><p>Le dessin actuel sera ajouté à ta chambre. Le film reste sur cet appareil.</p><label><input type="checkbox" checked={publicMur} onChange={e => setPublicMur(e.target.checked)} disabled={travail !== null} /> Afficher aussi sur le mur public</label><button type="button" disabled={bloque || !titre.trim()} onClick={() => void epingler()}>{travail === 'mur' ? 'Enregistrement…' : publicMur ? 'Épingler au mur public' : 'Conserver en privé'}</button><button type="button" disabled={travail !== null} onClick={() => setPublier(false)}>Annuler</button></div>}
        <p className="table-message" role="status" aria-live="polite">{message}</p>
        <details className="table-aide"><summary>Quelques gestes pour commencer</summary><p>Le stylet tient compte de la pression. La gomme efface uniquement l’image sélectionnée. Le rose montre l’image d’avant, le bleu celle d’après. Rien n’est envoyé sans ton accord.</p><p id="table-aide-clavier">Au clavier : place le focus sur la feuille, déplace le curseur avec les flèches, appuie sur Entrée pour commencer ou terminer un trait. Maj + flèche fait un grand pas. Échap abandonne le trait. Ctrl / ⌘ + Z annule.</p><p>48 images au maximum. « Enregistrer » conserve un film sur cet appareil ; l’export permet de garder une copie ailleurs. Le brouillon en cours est perdu si tu quittes l’atelier sans l’enregistrer.</p></details>
      </>
    )}
  </section>;
}
