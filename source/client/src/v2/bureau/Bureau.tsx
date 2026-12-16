import { useEffect, useRef, useState, type Ref } from 'react';
import { IndicateursBureau } from './IndicateursBureau';
import { Aura } from '../../renaissance/aura';
import { BoutonPostuler } from '../../components/BoutonPostuler';
import { LettreDialogue } from '../../components/Lettre';
import { LIBELLE_CONTRAT, type OffreAnalysee } from '../../../../shared/types';
import { salaireDeOffre, formaterSalaire } from '../../../../shared/salaires';
import { Dock } from '../../studio/Chambre';
import { useStudio } from '../../studio/Studio';
import { ordrePublication } from '../../ordre-publication';
import './crepuscule.css';

// Échantillonnage du même plan que la photographie, sur les huit pixels du biseau
// seulement. La normale locale dévie le rayon vers le verre puis vers la plaque.
function biseauter(toile: HTMLCanvasElement, photo: HTMLImageElement) {
  const r = toile.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
  const w = Math.round(r.width),
    h = Math.round(r.height);
  if (toile.width !== w || toile.height !== h) {
    toile.width = w;
    toile.height = h;
  }
  const ctx = toile.getContext('2d');
  if (!ctx) return;
  const echelle = Math.max(innerWidth / photo.naturalWidth, innerHeight / photo.naturalHeight);
  const dx = (innerWidth - photo.naturalWidth * echelle) * (innerWidth <= 870 ? 0.8 : 0.5) - r.left;
  const dy = (innerHeight - photo.naturalHeight * echelle) * (innerWidth <= 870 ? 0.5 : 0.55) - r.top;
  ctx.clearRect(0, 0, w, h);
  // Le centre reste transparent. Le texte est composé après le verre.
  for (let i = 0; i < 8; i++) {
    const angle = Math.asin((8 - i - 0.5) / 8);
    const shift = 24 * Math.tan(angle - Math.asin(Math.sin(angle) / 1.49));
    ctx.globalAlpha = 0.68 * (1 - i / 8);
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(direction < 0 ? i : w - 1 - i, i, 1, h - 2 * i);
      ctx.rect(i, direction < 0 ? i : h - 1 - i, w - 2 * i, 1);
      ctx.clip();
      ctx.drawImage(
        photo,
        dx + direction * shift,
        dy + direction * shift,
        photo.naturalWidth * echelle,
        photo.naturalHeight * echelle,
      );
      ctx.restore();
    }
  }
}
function Ligne({ o, candidater }: { o: OffreAnalysee; candidater: boolean }) {
  const salaire = salaireDeOffre(o),
    [lettre, afficher] = useState(false);
  const lien = '#offre/' + encodeURIComponent(o.id);
  return (
    <article className="bureau-fiche bx-verre">
      <canvas aria-hidden />
      <Aura offre={o} />
      <div className="bx-studio">
        {o.entreprise} <b>{o.analyse.score} %</b>
      </div>
      <h2>
        <a href={lien}>{o.titre}</a>
      </h2>
      <p>
        {[o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'Lieu non précisé'} ·{' '}
        {LIBELLE_CONTRAT[o.contrat]} · {salaire ? formaterSalaire(salaire) : 'Salaire non précisé'}
      </p>
      <dl>
        <dt>Atout</dt>
        <dd>{o.analyse.pointsForts[0] || 'Aucun relevé'}</dd>
        <dt>À vérifier</dt>
        <dd>{o.analyse.manques[0]?.message || 'Aucun écart relevé'}</dd>
      </dl>
      <div className="bx-actions">
        <a href={lien}>Ouvrir la fiche ›</a>
        {candidater && <BoutonPostuler offre={o} onLettre={() => afficher(true)} />}
      </div>
      {lettre && <LettreDialogue offre={o} onFermer={() => afficher(false)} />}
    </article>
  );
}
// Liste blanche des éléments du Bureau. Les modules du panorama ne sont
// jamais inclus implicitement. Deux options indépendantes pour la recette.
export default function Bureau({
  offres,
  france,
  nouvelles,
  selection,
  premiere,
  heading,
  sortir,
}: {
  offres: OffreAnalysee[];
  france: number;
  nouvelles: number;
  selection: number;
  premiere: boolean;
  heading: Ref<HTMLHeadingElement>;
  sortir: () => void;
}) {
  const { admin } = useStudio();
  const params = new URLSearchParams(location.search);
  const dock = params.get('dock') === 'ligne',
    candidater = params.get('fiche') === 'postuler';
  const plaque = useRef<HTMLImageElement>(null),
    colonne = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const photo = plaque.current!,
      contenu = colonne.current!;
    if (
      !CSS.supports('backdrop-filter', 'blur(1px)') ||
      matchMedia('(prefers-reduced-transparency:reduce)').matches
    )
      return;
    let id = 0;
    const maj = () => {
      if (!id)
        id = requestAnimationFrame(() => {
          id = 0;
          if (photo.naturalWidth) contenu.querySelectorAll('canvas').forEach((c) => biseauter(c, photo));
        });
    };
    const obs = new ResizeObserver(maj);
    obs.observe(contenu);
    photo.onload = maj;
    maj();
    addEventListener('scroll', maj, { passive: true });
    addEventListener('resize', maj);
    return () => {
      photo.onload = null;
      obs.disconnect();
      cancelAnimationFrame(id);
      removeEventListener('scroll', maj);
      removeEventListener('resize', maj);
    };
  }, []);
  return (
    <div className="bx-studio-jour" ref={colonne}>
      <img ref={plaque} className="bx-photo" src={import.meta.env.BASE_URL + 'media/v2/bureau.webp'} alt="" />
      <div className="bx-verre bx-bilan">
        <canvas aria-hidden />
        <header>
          <span>STUDIO / VEILLE</span>
          <button onClick={sortir}>‹ Château</button>
        </header>
        <h1 tabIndex={-1} ref={heading}>
          Le Bureau
        </h1>
        <IndicateursBureau
          total={offres.length}
          enFrance={france}
          nouvelles={nouvelles}
          selection={selection}
          premiereVisite={premiere}
        />
      </div>
      {dock && (
        <div className="bx-rang">
          {admin ? (
            <Dock />
          ) : (
            <>
              <a href="#chambre">Ma chambre</a>
              <a href="#atelier/table">Table lumineuse</a>
              <a href="#profil">Profil</a>
            </>
          )}
        </div>
      )}
      {[...offres]
        .sort(ordrePublication)
        .slice(0, 4)
        .map((o) => (
          <Ligne key={o.id} o={o} candidater={candidater} />
        ))}
      <a className="bx-toutes" href="#offres">
        Toutes les offres ({offres.length}) ›
      </a>
    </div>
  );
}
