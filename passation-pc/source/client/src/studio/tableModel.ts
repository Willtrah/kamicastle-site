/** Géométrie locale de la table : coordonnées fixes pour retrouver le dessin sur tout écran. */
export const LARGEUR = 960;
export const HAUTEUR = 600;
export const MAX_IMAGES = 48;
export const MAX_TRAITS = 120;
export const MAX_POINTS = 1800;
export const STOCKAGE_TABLE = 'kami-table-lumineuse-v1';
export const TAILLE_SAUVEGARDE = 1_800_000;
export const MAX_EXPOSITION = 240;

export interface Point { x: number; y: number; p: number }
export interface Trait { outil: 'stylo' | 'gomme'; couleur: string; taille: number; points: Point[] }
export interface ImageTable { id: string; traits: Trait[]; exposition: number }
export interface ProjetTable { v: 2; titre: string; ips: number; images: ImageTable[]; date: string }
export const borner = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const creerImage = (traits: Trait[] = [], exposition = 1): ImageTable => ({ id: crypto.randomUUID(), traits, exposition });
export const copierTraits = (traits: Trait[]): Trait[] => traits.map(t => ({ ...t, points: t.points.map(p => ({ ...p })) }));

/** Les dessins et les images de lecture sont distincts : une pose peut être tenue. */
export const dureeFilm = (images: readonly ImageTable[]) => images.reduce((total, image) => total + image.exposition, 0);
export const debutDessin = (images: readonly ImageTable[], index: number) => dureeFilm(images.slice(0, index));
export function dessinAuTemps(images: readonly ImageTable[], temps: number): number {
  let fin = 0;
  for (let i = 0; i < images.length; i++) { fin += images[i]!.exposition; if (temps < fin) return i; }
  return Math.max(0, images.length - 1);
}

/** Tableau de timing lisible, pas un fichier natif Harmony ou TVPaint. */
export function exporterExposition(images: readonly ImageTable[], ips: number): string {
  let debut = 1;
  const lignes = images.map((image, index) => {
    const fin = debut + image.exposition - 1;
    const ligne = `${index + 1};${debut};${fin};${image.exposition};${ips}`;
    debut = fin + 1; return ligne;
  });
  return '\uFEFF' + ['Dessin;Première image;Dernière image;Durée en images;Images par seconde', ...lignes].join('\r\n');
}

/** On vérifie le contenu du navigateur avant de le dessiner : ni HTML, ni dimension arbitraire. */
export function lireProjet(texte: string): ProjetTable | null {
  if (texte.length > TAILLE_SAUVEGARDE) return null;
  try {
    const brut: unknown = JSON.parse(texte);
    if (!brut || typeof brut !== 'object') return null;
    const p = brut as Record<string, unknown>;
    if ((p.v !== 1 && p.v !== 2) || !Array.isArray(p.images) || p.images.length < 1 || p.images.length > MAX_IMAGES) return null;
    let total = 0;
    const ids = new Set<string>();
    const images: ImageTable[] = [];
    for (const entree of p.images) {
      if (!entree || typeof entree !== 'object') return null;
      const image = entree as Record<string, unknown>;
      if (typeof image.id !== 'string' || image.id.length > 80 || ids.has(image.id) || !Array.isArray(image.traits) || image.traits.length > MAX_TRAITS) return null;
      const exposition = p.v === 1 ? 1 : image.exposition;
      if (typeof exposition !== 'number' || !Number.isInteger(exposition) || exposition < 1 || exposition > MAX_EXPOSITION) return null;
      ids.add(image.id);
      const traits: Trait[] = [];
      for (const entreeTrait of image.traits) {
        if (!entreeTrait || typeof entreeTrait !== 'object') return null;
        const t = entreeTrait as Record<string, unknown>;
        if ((t.outil !== 'stylo' && t.outil !== 'gomme') || typeof t.couleur !== 'string' || !/^#[0-9a-f]{6}$/i.test(t.couleur) || typeof t.taille !== 'number' || !Number.isFinite(t.taille) || t.taille < 1 || t.taille > 48 || !Array.isArray(t.points) || !t.points.length || t.points.length > MAX_POINTS) return null;
        const points: Point[] = [];
        for (const entreePoint of t.points) {
          if (!entreePoint || typeof entreePoint !== 'object') return null;
          const point = entreePoint as Record<string, unknown>;
          if (typeof point.x !== 'number' || typeof point.y !== 'number' || typeof point.p !== 'number' || ![point.x, point.y, point.p].every(Number.isFinite)) return null;
          points.push({ x: borner(point.x, 0, LARGEUR), y: borner(point.y, 0, HAUTEUR), p: borner(point.p, 0.1, 1) });
        }
        total += points.length;
        if (total > 45_000) return null;
        traits.push({ outil: t.outil, couleur: t.couleur, taille: t.taille, points });
      }
      images.push({ id: image.id, traits, exposition });
    }
    return { v: 2, titre: typeof p.titre === 'string' ? p.titre.slice(0, 80) : 'Mon petit film', ips: [6, 12, 24].includes(Number(p.ips)) ? Number(p.ips) : 24, images, date: typeof p.date === 'string' ? p.date.slice(0, 40) : '' };
  } catch { return null; }
}

function largeur(t: Trait, p: number) { return t.taille * (0.35 + 0.65 * p); }

/** Lissage quadratique entre les milieux ; la pression fait varier l'épaisseur, même à l'export. */
export function dessinerTrait(ctx: CanvasRenderingContext2D, t: Trait) {
  const debut = t.points[0];
  if (!debut) return;
  ctx.globalCompositeOperation = t.outil === 'gomme' ? 'destination-out' : 'source-over';
  ctx.fillStyle = t.couleur; ctx.strokeStyle = t.couleur;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(debut.x, debut.y, largeur(t, debut.p) / 2, 0, Math.PI * 2); ctx.fill();
  let x = debut.x; let y = debut.y;
  for (let i = 1; i < t.points.length; i++) {
    const precedent = t.points[i - 1]!; const point = t.points[i]!;
    const fin = i === t.points.length - 1;
    const nx = fin ? point.x : (precedent.x + point.x) / 2;
    const ny = fin ? point.y : (precedent.y + point.y) / 2;
    ctx.lineWidth = largeur(t, (precedent.p + point.p) / 2);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(precedent.x, precedent.y, nx, ny); ctx.stroke();
    x = nx; y = ny;
  }
  ctx.globalCompositeOperation = 'source-over';
}

export function dessinerImage(ctx: CanvasRenderingContext2D, traits: Trait[]) {
  ctx.clearRect(0, 0, LARGEUR, HAUTEUR);
  for (const trait of traits) dessinerTrait(ctx, trait);
}

const chiffre = (n: number) => Math.round(n * 100) / 100;
function traitSVG(t: Trait, couleur = t.couleur) {
  const debut = t.points[0]; if (!debut) return '';
  let code = `<circle cx="${chiffre(debut.x)}" cy="${chiffre(debut.y)}" r="${chiffre(largeur(t, debut.p) / 2)}" fill="${couleur}"/>`;
  let x = debut.x; let y = debut.y;
  for (let i = 1; i < t.points.length; i++) {
    const a = t.points[i - 1]!; const b = t.points[i]!;
    const nx = i === t.points.length - 1 ? b.x : (a.x + b.x) / 2;
    const ny = i === t.points.length - 1 ? b.y : (a.y + b.y) / 2;
    code += `<path d="M${chiffre(x)} ${chiffre(y)} Q${chiffre(a.x)} ${chiffre(a.y)} ${chiffre(nx)} ${chiffre(ny)}" fill="none" stroke="${couleur}" stroke-width="${chiffre(largeur(t, (a.p + b.p) / 2))}" stroke-linecap="round"/>`;
    x = nx; y = ny;
  }
  return code;
}

/** Les masques effacent seulement les traits antérieurs, comme une vraie gomme sur le canvas. */
export function exporterSVG(traits: Trait[]) {
  let contenu = ''; let definitions = ''; let i = 0;
  for (const trait of traits) {
    if (trait.outil === 'gomme') {
      const id = `gomme-${i++}`;
      definitions += `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${LARGEUR}" height="${HAUTEUR}"><rect width="100%" height="100%" fill="white"/>${traitSVG(trait, '#000000')}</mask>`;
      contenu = `<g mask="url(#${id})">${contenu}</g>`;
    } else contenu += traitSVG(trait);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR}" height="${HAUTEUR}" viewBox="0 0 ${LARGEUR} ${HAUTEUR}"><title>Dessin de la table lumineuse Kami</title><defs>${definitions}</defs><rect width="100%" height="100%" fill="#fffdf9"/>${contenu}</svg>`;
}
