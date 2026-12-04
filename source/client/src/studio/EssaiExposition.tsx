import { useCallback, useEffect, useRef, useState } from 'react';
import { HAUTEUR, LARGEUR, dessinerImage, type ImageTable } from './tableModel';
import {
  resoudreImageEssai,
  type AnalyseEssaiExposition,
  type ModeEssaiExposition,
} from './essai-exposition';

type AnalyseValide = Extract<AnalyseEssaiExposition, { possible: true }>;

interface EssaiExpositionProps {
  images: readonly ImageTable[];
  ips: number;
  analyse: AnalyseValide;
  reduit: boolean;
  onFermer: () => void;
}

const formaterNumero = (indexZero: number) => String(indexZero + 1).padStart(2, '0');

/**
 * Comparateur temporel en lecture seule « Prêter une image ».
 * Remplace la feuille de dessin aux mêmes coordonnées sans écrire dans le projet ni le stockage.
 */
export function EssaiExposition({
  images,
  ips,
  analyse,
  reduit,
  onFermer,
}: EssaiExpositionProps) {
  const { indexRetour, debutContact, indexTemoin } = analyse;
  const [mode, setMode] = useState<ModeEssaiExposition>('essai');
  const [curseur, setCurseur] = useState<number>(indexTemoin);
  const [lecture, setLecture] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coucheRef = useRef<HTMLCanvasElement | null>(null);
  const retourRef = useRef<HTMLButtonElement>(null);

  const indexSource = resoudreImageEssai(images.length, indexTemoin, curseur, mode);
  const imageAffichee = images[indexSource] ?? images[0];
  const finTenueAffichee = mode === 'essai' ? indexTemoin : analyse.finContact;
  const debutPoseSuivante = mode === 'essai' ? indexTemoin + 1 : indexTemoin;

  const fermerProprement = useCallback(() => {
    setLecture(false);
    onFermer();
  }, [onFermer]);

  // Fermer si l'utilisateur change d'onglet navigateur ou presse Échap.
  useEffect(() => {
    const surVisibilite = () => {
      if (document.hidden) {
        fermerProprement();
      }
    };
    const surClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        fermerProprement();
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    window.addEventListener('keydown', surClavier);
    return () => {
      document.removeEventListener('visibilitychange', surVisibilite);
      window.removeEventListener('keydown', surClavier);
      coucheRef.current = null;
    };
  }, [fermerProprement]);

  // Si le plan source évolue en dehors de la modale, sortir proprement pour rester cohérent.
  useEffect(() => {
    if (!images.length || indexTemoin >= images.length) {
      fermerProprement();
    }
  }, [images.length, indexTemoin, fermerProprement]);

  // Dessiner l'image source courante sur la même géométrie 960×600 sans pelure ni pointeur.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !imageAffichee) return;
    if (!coucheRef.current) {
      const c = document.createElement('canvas');
      c.width = LARGEUR;
      c.height = HAUTEUR;
      coucheRef.current = c;
    }
    const couche = coucheRef.current;
    const g = couche.getContext('2d');
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, LARGEUR, HAUTEUR);
    if (g) {
      dessinerImage(g, imageAffichee.traits);
      ctx.drawImage(couche, 0, 0);
    }
  }, [imageAffichee]);

  // Horloge locale en lecture seule : joue une passe du début à la fin puis revient sur la cellule témoin.
  useEffect(() => {
    if (!lecture || reduit || images.length < 2) return;
    const debut = performance.now();
    let raf = 0;
    const jouer = (maintenant: number) => {
      const pas = Math.floor((maintenant - debut) / (1000 / ips));
      if (pas >= images.length) {
        setLecture(false);
        setCurseur(indexTemoin);
        return;
      }
      setCurseur(pas);
      raf = requestAnimationFrame(jouer);
    };
    raf = requestAnimationFrame(jouer);
    return () => cancelAnimationFrame(raf);
  }, [lecture, reduit, ips, images.length, indexTemoin]);

  const choisirMode = (nouveauMode: ModeEssaiExposition) => {
    if (lecture) {
      setLecture(false);
      setCurseur(indexTemoin);
    }
    setMode(nouveauMode);
  };

  const basculerVersion = () => {
    if (lecture) {
      setLecture(false);
      setCurseur(indexTemoin);
      setMode(m => (m === 'essai' ? 'original' : 'essai'));
      return;
    }
    if (curseur !== indexTemoin) {
      setCurseur(indexTemoin);
    }
    setMode(m => (m === 'essai' ? 'original' : 'essai'));
  };

  const lancerOuPauseLecture = () => {
    if (reduit || images.length < 2) return;
    if (lecture) {
      setLecture(false);
      setCurseur(indexTemoin);
      return;
    }
    setCurseur(0);
    setLecture(true);
  };

  const libelleMode = mode === 'essai' ? 'Essai +1' : 'Original';
  const resumeTiming =
    mode === 'essai'
      ? `Contact ${formaterNumero(debutContact)}–${formaterNumero(finTenueAffichee)} · pose suivante à ${formaterNumero(debutPoseSuivante)}`
      : `Original · contact ${formaterNumero(debutContact)}–${formaterNumero(finTenueAffichee)} · suivante à ${formaterNumero(debutPoseSuivante)}`;

  return (
    <div
      className="essai-exposition"
      role="region"
      aria-labelledby="essai-titre"
      data-testid="essai-exposition"
    >
      <div className="essai-en-tete">
        <div>
          <p className="essai-sur" id="essai-titre">
            Essai de rythme · lecture seule
          </p>
          <p className="essai-statut" role="status" aria-live="polite">
            <strong>
              Image {formaterNumero(curseur)} sur {images.length} · {ips} images/s
            </strong>{' '}
            <span>— {libelleMode}</span>
          </p>
        </div>
        <button
          ref={retourRef}
          type="button"
          className="essai-retour"
          data-testid="essai-retour"
          onClick={fermerProprement}
          aria-label={`Revenir au dessin, image ${formaterNumero(indexRetour)} sur ${images.length}`}
        >
          ← Revenir au dessin ({formaterNumero(indexRetour)})
        </button>
      </div>

      {/* Même cadre papier 8:5 et mêmes coordonnées que la Table lumineuse */}
      <div className="table-plan essai-plan">
        <span className="table-perforations" aria-hidden="true" />
        <canvas
          ref={canvasRef}
          width={LARGEUR}
          height={HAUTEUR}
          data-testid="essai-canvas"
          onClick={basculerVersion}
          title="Toucher la feuille pour comparer Original et Essai +1"
          aria-label={`Aperçu ${libelleMode}, image ${formaterNumero(curseur)} sur ${images.length}, source affichée ${formaterNumero(indexSource)}`}
        />
        <div className="table-legende essai-legende">
          <span>
            <b>{formaterNumero(curseur)}</b> / {String(images.length).padStart(2, '0')}
            {curseur === indexTemoin && (
              <em className="essai-badge-temoin">
                {mode === 'essai'
                  ? `Témoin : tient ${formaterNumero(indexTemoin - 1)}`
                  : 'Témoin : original'}
              </em>
            )}
          </span>
          <span className="essai-resume-contact">{resumeTiming}</span>
        </div>
      </div>

      {/* Commande principale à portée de pouce : bascule Original / Essai +1 */}
      <div className="essai-comparateur" role="group" aria-label="Version affichée">
        <button
          type="button"
          className="essai-version-btn"
          aria-pressed={mode === 'original'}
          data-testid="essai-btn-original"
          onClick={() => choisirMode('original')}
        >
          <span>Original</span>
          <small>
            {debutContact === analyse.finContact
              ? `Pose ${formaterNumero(debutContact)}`
              : `Contact ${formaterNumero(debutContact)}–${formaterNumero(analyse.finContact)}`}
          </small>
        </button>
        <button
          type="button"
          className="essai-version-btn"
          aria-pressed={mode === 'essai'}
          data-testid="essai-btn-essai"
          onClick={() => choisirMode('essai')}
        >
          <span>Essai +1 image</span>
          <small>Tient jusqu’à {formaterNumero(indexTemoin)}</small>
        </button>
      </div>

      {/* Transport local + navigation cellule par cellule */}
      <div className="essai-transport">
        <div className="table-groupe">
          <button
            type="button"
            disabled={lecture || curseur === 0}
            aria-label="Image précédente de l’essai"
            onClick={() => setCurseur(c => Math.max(0, c - 1))}
          >
            ← Précédente
          </button>
          <button
            type="button"
            className="table-jouer essai-lire-btn"
            disabled={reduit || images.length < 2}
            aria-pressed={lecture}
            data-testid="essai-btn-lire"
            onClick={lancerOuPauseLecture}
          >
            {lecture
              ? 'Ⅱ Pause'
              : mode === 'essai'
                ? '▷ Lire l’essai'
                : '▷ Lire l’original'}
          </button>
          <button
            type="button"
            disabled={lecture || curseur >= images.length - 1}
            aria-label="Image suivante de l’essai"
            onClick={() => setCurseur(c => Math.min(images.length - 1, c + 1))}
          >
            Suivante →
          </button>
        </div>
      </div>

      {reduit && (
        <p className="table-information">
          Mouvement réduit actif : compare l’image {formaterNumero(indexTemoin)} à l’arrêt ou
          déplace-toi image par image.
        </p>
      )}

      {/* Ruban léger indiquant la cellule témoin (soulignée en bleu rough) */}
      <div className="essai-ruban" role="group" aria-label="Cellules du plan d’essai">
        {images.map((img, k) => {
          const estCourante = k === curseur;
          const estTemoin = k === indexTemoin;
          const estContactActif =
            k >= debutContact && k <= (mode === 'essai' ? indexTemoin : analyse.finContact);
          return (
            <button
              key={img.id}
              type="button"
              disabled={lecture}
              aria-pressed={estCourante}
              aria-label={`Aller à l’image ${formaterNumero(k)}${estTemoin ? ' (image témoin)' : ''}`}
              className={[
                'essai-cellule',
                estCourante ? 'est-courante' : '',
                estTemoin ? 'est-temoin' : '',
                estContactActif ? 'est-contact' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setCurseur(k)}
            >
              {formaterNumero(k)}
            </button>
          );
        })}
      </div>

      <p className="essai-note">
        Aucune modification enregistrée : ton dessin reste à l’identique sur l’image{' '}
        {formaterNumero(indexRetour)}.
      </p>
    </div>
  );
}
