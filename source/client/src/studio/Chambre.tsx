import { lazy, Suspense, useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type RefObject } from 'react';
import { CATEGORIES, PALETTES, apercuVideo, nomCategorie, preparerImage, urlMedia, type CatId, type EtatPlanete, type MurItem, type Note } from './api';
import { useStudio } from './Studio';
import type { OffreAnalysee } from '../../../shared/types';
import SuperKamiAvatar, { SuperKamiEvolution } from './SuperKamiAvatar';
const CandidaturesGroupe = lazy(() => import('./CandidaturesGroupe').then(m => ({ default: m.CandidaturesGroupe })));
import { CLES_PERSO, ROLES_PERSO, type PalettePerso } from '../../../shared/palette-perso';
import { TEINTES_NEXUS } from '../nexus';
import { DECORS } from '../../../shared/decors';
import { FeuxDeFee, Sceau } from './Decors';
import { TiroirIdees } from './BoiteIdees';
import { MemoireKami, ReglageGithub, ReglageHiggsfield } from './Pouvoirs';
import { TiroirComptes } from './Comptes';
const Courrier = lazy(() => import('./Courrier'));
const TableLumineuse = lazy(() => import('./TableLumineuse'));
const RetouchePSD = lazy(() => import('./RetouchePSD'));
const MonTravail = lazy(() => import('./MonTravail'));
const TiroirAssistante = lazy(() => import('./Assistante'));
import { playPorteChambreSound } from '../utils/sound';

const aleatoire = () => (Math.random().toString(36) + '00000000').slice(2, 10);

export function EtatSauvegarde({ compact = false }: { compact?: boolean }) {
  const { etat, derniereSauvegarde } = useStudio();
  const heure = derniereSauvegarde ? new Date(derniereSauvegarde).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const texte = etat === 'envoi' ? 'Enregistrement…' : etat === 'erreur' ? 'Pas enregistré — vérifie ta connexion' : etat === 'ok' ? `Enregistré${heure ? ` à ${heure}` : ''}` : 'Tout est enregistré automatiquement';
  return <span className={`etat-sauvegarde est-${etat}${compact ? ' compact' : ''}`} role="status" aria-live="polite"><i aria-hidden="true" />{texte}</span>;
}

// ─── La porte ────────────────────────────────────────────────────────────────
function Porte({ headingRef }: { headingRef: RefObject<HTMLHeadingElement | null> }) {
  const { ouvrir, indisponible } = useStudio();
  const [cle, setCle] = useState('');
  const [voir, setVoir] = useState(false);
  const [durable, setDurable] = useState(true);
  const [etat, setEtat] = useState<'attente' | 'essai' | 'refus' | 'patience' | 'ailleurs'>('attente');
  const [attente, setAttente] = useState(0);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => { champ.current?.focus(); }, []);

  const tourner = async (e: FormEvent) => {
    e.preventDefault();
    if (!cle.trim() || etat === 'essai') return;
    setEtat('essai');
    const r = await ouvrir(cle, durable);
    if (r.ok) return;
    if (r.err === 'cle') setEtat('refus');
    else if (r.err === 'patience') { setEtat('patience'); setAttente(Math.ceil((r.attente ?? 900) / 60)); }
    else setEtat('ailleurs');
    champ.current?.focus();
  };

  return (
    <section className="porte" aria-label="Entrée privée">
      <div className="porte-ciel" aria-hidden="true"><i /><i /><i /><i /><i /><i /><b /></div>
      <FeuxDeFee className="porte-guirlande" />
      <div className={`porte-arche${etat === 'refus' ? ' secoue' : ''}`} aria-hidden="true">
        <span className="porte-planche" /><span className="porte-planche" /><span className="porte-planche" />
        <span className="porte-poignee" />
        <Sceau className="porte-serrure" />
      </div>
      <form className="porte-formulaire" onSubmit={tourner}>
        <div className="porte-kami-apercu"><SuperKamiAvatar evolue={false} actif={etat === 'essai'} compact /></div>
        <p className="porte-kicker">Entrée privée</p>
        <h1 tabIndex={-1} ref={headingRef}>Et si Kami évoluait ?</h1>
        <p className="porte-texte">Entre la clé de ta chambre. Super Kami retrouve ton courrier, prépare tes lettres et t’accompagne pour candidater.</p>
        <label className="porte-champ">
          <span className="sr-only">La clé</span>
          <input ref={champ} type={voir ? 'text' : 'password'} value={cle} onChange={e => { setCle(e.target.value); if (etat !== 'essai') setEtat('attente'); }}
            placeholder="la clé" autoComplete="current-password" autoCapitalize="none" spellCheck={false} aria-invalid={etat === 'refus'} />
          <button type="button" onClick={() => setVoir(v => !v)} aria-pressed={voir} aria-label={voir ? 'Cacher la clé' : 'Montrer la clé'}>{voir ? '◉' : '○'}</button>
        </label>
        <label className="porte-souvenir"><input type="checkbox" checked={durable} onChange={e => setDurable(e.target.checked)} /> Rester ouverte sur cet appareil</label>
        <button type="submit" className="btn primary porte-bouton" disabled={etat === 'essai' || !cle.trim()}>{etat === 'essai' ? 'La serrure tourne…' : 'Faire évoluer Kami'}</button>
        <p className={`porte-message${etat === 'attente' ? '' : ' visible'}`} role="alert">
          {etat === 'refus' && 'Cette clé n’ouvre rien. Essaie encore — les majuscules et les accents ne comptent pas.'}
          {etat === 'patience' && `Trop d’essais. Reprends dans ${attente} minute${attente > 1 ? 's' : ''}.`}
          {etat === 'ailleurs' && (indisponible ? 'La chambre est injoignable depuis ici (elle vit sur le site en ligne).' : 'La porte ne répond pas. Réessaie dans un instant.')}
        </p>
        <a className="porte-retour" href="#today">← Retourner dans le site</a>
      </form>
    </section>
  );
}

// ─── Tiroir « Le mur » ───────────────────────────────────────────────────────
interface Envoi { id: string; nom: string; p: number; statut: 'prepare' | 'envoi' | 'ok' | 'erreur'; msg?: string }
const MESSAGES: Record<string, string> = {
  trop_gros: 'Fichier trop lourd.', type_refuse: 'Ce format n’est pas pris en charge.', quota: 'La place sur le serveur est pleine.',
  mur_plein: 'Le mur est plein (400 pièces).', image_invalide: 'Image illisible.', image_illisible: 'Image illisible.', cle: 'La clé n’est plus valable : rouvre la porte.',
  reseau: 'Connexion perdue.', indisponible: 'Serveur indisponible.',
};

function TiroirMur() {
  const { contenu, ajouterOeuvre, modifierOeuvres, retirerOeuvre } = useStudio();
  const [envois, setEnvois] = useState<Envoi[]>([]);
  const [survol, setSurvol] = useState(false);
  const [cat, setCat] = useState<CatId>('dessin');
  const [publicDefaut, setPublicDefaut] = useState(true);
  const [glisse, setGlisse] = useState<string | null>(null);
  const [cible, setCible] = useState<string | null>(null);
  const [confirmer, setConfirmer] = useState<string | null>(null);
  const entree = useRef<HTMLInputElement>(null);
  const mur = contenu.mur;

  const traiter = useCallback(async (liste: File[]) => {
    for (const f of liste) {
      const id = aleatoire();
      const maj = (p: Partial<Envoi>) => setEnvois(e => e.map(x => (x.id === id ? { ...x, ...p } : x)));
      setEnvois(e => [...e, { id, nom: f.name, p: 0, statut: 'prepare' }]);
      const estVideo = f.type.startsWith('video/');
      const estImage = f.type.startsWith('image/');
      if (!estVideo && !estImage) { maj({ statut: 'erreur', msg: 'Seules les images, GIF et vidéos sont acceptés.' }); continue; }
      if (estVideo && f.size > 60 * 1024 * 1024) { maj({ statut: 'erreur', msg: 'Vidéo trop lourde (60 Mo maximum).' }); continue; }
      let blob: Blob = f, nom = f.name, extra: { mini?: Blob; w?: number; h?: number } = {};
      if (estImage) { const r = await preparerImage(f); blob = r.blob; nom = r.nom; }
      else { const a = await apercuVideo(f); extra = { mini: a.mini ?? undefined, w: a.w, h: a.h }; }
      maj({ statut: 'envoi' });
      const r = await ajouterOeuvre(blob, nom, { titre: '', cat, public: publicDefaut }, extra, p => maj({ p }));
      if (r.ok) maj({ statut: 'ok', p: 1 }); else maj({ statut: 'erreur', msg: MESSAGES[r.err] ?? 'Échec de l’envoi.' });
    }
    window.setTimeout(() => setEnvois(e => e.filter(x => x.statut !== 'ok')), 2500);
  }, [ajouterOeuvre, cat, publicDefaut]);

  const deposer = (e: DragEvent) => {
    e.preventDefault(); setSurvol(false);
    if (e.dataTransfer.files.length) void traiter(Array.from(e.dataTransfer.files));
  };
  const survolFichier = (e: DragEvent) => { if (Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); setSurvol(true); } };

  const deplacer = (id: string, vers: number) => {
    const ids = mur.map(m => m.id);
    const de = ids.indexOf(id);
    if (de < 0 || vers < 0 || vers >= ids.length) return;
    ids.splice(vers, 0, ids.splice(de, 1)[0]!);
    void modifierOeuvres({ ordre: ids });
  };
  const lacher = (e: DragEvent, idCible: string) => {
    const id = e.dataTransfer.getData('text/kami-oeuvre');
    setGlisse(null); setCible(null);
    if (!id || id === idCible) return;
    e.preventDefault();
    deplacer(id, mur.findIndex(m => m.id === idCible));
  };

  return (
    <div className="tiroir">
      <h2>Ton mur</h2>
      <p className="tiroir-intro">Épingle ici tes dessins, tes cosplays, tes essais d’animation. Ils apparaissent tout de suite sur ton atelier.</p>
      <div className={`depot${survol ? ' est-survole' : ''}`} onDragOver={survolFichier} onDragLeave={() => setSurvol(false)} onDrop={deposer}>
        <div className="depot-texte">
          <strong>Dépose tes fichiers ici</strong>
          <span>Images, GIF animés ou vidéos (60 Mo max). Les photos sont allégées automatiquement et leurs infos cachées (lieu, appareil) sont retirées.</span>
        </div>
        <div className="depot-reglages">
          <label>Rangé dans
            <select value={cat} onChange={e => setCat(e.target.value as CatId)}>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.signe} {c.nom}</option>)}</select>
          </label>
          <label className="depot-case"><input type="checkbox" checked={publicDefaut} onChange={e => setPublicDefaut(e.target.checked)} /> Visible par tout le monde</label>
          <button type="button" className="btn primary" onClick={() => entree.current?.click()}>Choisir des fichiers</button>
          <input ref={entree} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden onChange={e => { if (e.target.files?.length) void traiter(Array.from(e.target.files)); e.target.value = ''; }} />
        </div>
      </div>
      {envois.length > 0 && (
        <ul className="envois" aria-live="polite">
          {envois.map(e => (
            <li key={e.id} className={`envoi est-${e.statut}`}>
              <span className="envoi-nom">{e.nom}</span>
              <span className="envoi-etat">{e.statut === 'prepare' ? 'Préparation…' : e.statut === 'envoi' ? `${Math.round(e.p * 100)} %` : e.statut === 'ok' ? 'Épinglé ✓' : e.msg}</span>
              <span className="envoi-barre"><i style={{ width: `${Math.round((e.statut === 'ok' ? 1 : e.p) * 100)}%` }} /></span>
            </li>
          ))}
        </ul>
      )}
      {mur.length === 0 && envois.length === 0 && (
        <div className="mur-vide petit"><Sceau className="mur-vide-sceau" /><p>Rien d’épinglé pour l’instant. Glisse ta première œuvre dans le cadre ci-dessus.</p></div>
      )}
      <ol className="cartes" aria-label="Œuvres épinglées">
        {mur.map((m, i) => (
          <li key={m.id} className={`carte${glisse === m.id ? ' est-glisse' : ''}${cible === m.id ? ' est-cible' : ''}${m.public ? '' : ' est-prive'}`}
            draggable onDragStart={e => { e.dataTransfer.setData('text/kami-oeuvre', m.id); e.dataTransfer.effectAllowed = 'move'; setGlisse(m.id); }}
            onDragEnd={() => { setGlisse(null); setCible(null); }}
            onDragOver={e => { if (glisse && glisse !== m.id) { e.preventDefault(); setCible(m.id); } }} onDrop={e => lacher(e, m.id)}>
            <div className="carte-image">
              <img src={urlMedia(m.mini || m.fichier)} alt="" draggable={false} loading="lazy" />
              {m.type !== 'image' && <span className="polaroid-badge">{m.type === 'gif' ? 'GIF' : '▶ vidéo'}</span>}
              {!m.public && <span className="carte-prive">Privé</span>}
            </div>
            <input className="carte-titre" defaultValue={m.titre} placeholder="Un titre…" maxLength={120} aria-label="Titre"
              onBlur={e => { if (e.target.value.trim() !== m.titre) void modifierOeuvres({ items: { [m.id]: { titre: e.target.value.trim() } } }); }}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
            <div className="carte-ligne">
              <select value={m.cat} aria-label="Univers" onChange={e => void modifierOeuvres({ items: { [m.id]: { cat: e.target.value as CatId } } })}>
                {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.signe} {c.nom}</option>)}
              </select>
              <button type="button" className="carte-bouton" aria-pressed={m.public} onClick={() => void modifierOeuvres({ items: { [m.id]: { public: !m.public } } })} title={m.public ? 'Visible par tout le monde' : 'Seule toi la vois'}>{m.public ? 'Public' : 'Privé'}</button>
            </div>
            <div className="carte-ligne carte-actions">
              <button type="button" className="carte-bouton" onClick={() => deplacer(m.id, i - 1)} disabled={i === 0} aria-label="Avancer">‹</button>
              <button type="button" className="carte-bouton" onClick={() => deplacer(m.id, i + 1)} disabled={i === mur.length - 1} aria-label="Reculer">›</button>
              {confirmer === m.id
                ? <span className="carte-confirmation">Retirer ? <button type="button" onClick={() => { setConfirmer(null); void retirerOeuvre(m.id); }}>Oui</button><button type="button" onClick={() => setConfirmer(null)}>Non</button></span>
                : <button type="button" className="carte-bouton danger" onClick={() => setConfirmer(m.id)} aria-label="Retirer du mur">Retirer</button>}
            </div>
          </li>
        ))}
      </ol>
      {mur.length > 1 && <p className="tiroir-note">Glisse une carte sur une autre pour changer l’ordre. Les œuvres retirées gardent une copie de secours 60 jours.</p>}
    </div>
  );
}

// ─── Tiroir « Mes mots » ─────────────────────────────────────────────────────
function Champ({ nom, aide, children }: { nom: string; aide?: string; children: React.ReactNode }) {
  return <label className="champ"><span className="champ-nom">{nom}</span>{children}{aide && <small>{aide}</small>}</label>;
}

function TiroirMots() {
  const { contenu, patcher } = useStudio();
  const s = contenu.site;
  const liens = (k: keyof typeof s.liens, v: string) => patcher({ site: { liens: { [k]: v } } });
  return (
    <div className="tiroir">
      <h2>Tes mots</h2>
      <p className="tiroir-intro">Ce que le monde lit sur ton atelier. Tout s’enregistre pendant que tu écris.</p>
      <div className="champs">
        <Champ nom="Ton nom d’artiste"><input value={s.nom} maxLength={60} onChange={e => patcher({ site: { nom: e.target.value } })} /></Champ>
        <Champ nom="Ta phrase d’accroche" aide="Une ligne : ce que tu fais, en quelques mots."><input value={s.accroche} maxLength={160} onChange={e => patcher({ site: { accroche: e.target.value } })} /></Champ>
        <Champ nom="Ta présentation" aide="Raconte-toi comme tu veux. Une ligne vide sépare les paragraphes."><textarea rows={8} value={s.bio} maxLength={3000} onChange={e => patcher({ site: { bio: e.target.value } })} /></Champ>
        <Champ nom="Ta disponibilité" aide="Par exemple : « Disponible immédiatement — séries TV, cut-out Harmony »."><input value={s.dispo} maxLength={200} onChange={e => patcher({ site: { dispo: e.target.value } })} /></Champ>
      </div>
      <h3 className="tiroir-sous">Tes liens</h3>
      <div className="champs deux">
        <Champ nom="Instagram"><input value={s.liens.instagram} placeholder="https://www.instagram.com/…" onChange={e => liens('instagram', e.target.value)} /></Champ>
        <Champ nom="Portfolio"><input value={s.liens.portfolio} placeholder="https://…" onChange={e => liens('portfolio', e.target.value)} /></Champ>
        <Champ nom="LinkedIn"><input value={s.liens.linkedin} placeholder="https://www.linkedin.com/in/…" onChange={e => liens('linkedin', e.target.value)} /></Champ>
        <Champ nom="Adresse e-mail"><input type="email" value={s.liens.email} placeholder="toi@exemple.fr" onChange={e => liens('email', e.target.value)} /></Champ>
        <Champ nom="Showreel" aide="Un lien YouTube ou Vimeo : la vidéo se lance au clic sur ton mur."><input value={s.liens.reel} placeholder="https://www.youtube.com/watch?v=…" onChange={e => liens('reel', e.target.value)} /></Champ>
      </div>
    </div>
  );
}

// ─── Tiroir « L'ambiance » ───────────────────────────────────────────────────
/** La palette sur mesure proposée la première fois : les couleurs de la Nuit étoilée, à retoucher. */
const PERSO_DEPART: PalettePerso = { nom: 'Sur mesure', cool: '#38bdf8', hot: '#ff4d8d', warm: '#f2d59b', violet: '#a78bfa' };

function TiroirAmbiance() {
  const { contenu, patcher } = useStudio();
  const perso = contenu.theme.perso ?? PERSO_DEPART;
  return (
    <div className="tiroir">
      <h2>L’ambiance</h2>
      <p className="tiroir-intro">Choisis la lumière de ton site. Le changement est immédiat, pour toi comme pour tous ceux qui passent.</p>
      <div className="palettes" role="radiogroup" aria-label="Palette">
        {PALETTES.map(p => (
          <button key={p.id} type="button" role="radio" aria-checked={contenu.theme.palette === p.id} className={`palette${contenu.theme.palette === p.id ? ' est-choisie' : ''}`}
            onClick={() => patcher({ theme: { palette: p.id } }, true)}>
            <span className="palette-puces">{p.puces.map(c => <i key={c} style={{ background: c }} />)}</span>
            <strong>{p.nom}</strong><small>{p.mot}</small>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={contenu.theme.palette === 'perso'} className={`palette${contenu.theme.palette === 'perso' ? ' est-choisie' : ''}`}
          onClick={() => patcher({ theme: { perso: perso, palette: 'perso' } }, true)}>
          <span className="palette-puces">{CLES_PERSO.map(k => <i key={k} style={{ background: perso[k] }} />)}</span>
          <strong>{contenu.theme.perso ? perso.nom : 'Sur mesure'}</strong><small>{contenu.theme.perso ? 'Tes quatre couleurs' : 'Choisis tes quatre couleurs'}</small>
        </button>
      </div>
      {contenu.theme.palette === 'perso' && (
        <fieldset className="palette-perso">
          <legend>Ta palette sur mesure</legend>
          <p className="tiroir-note">Kami peut aussi la composer : dis-lui par exemple « fais-moi une palette vert sapin et or ». Chaque couleur est ajustée pour rester lisible.</p>
          <div className="perso-couleurs">
            {CLES_PERSO.map(k => (
              <label key={k} className="perso-couleur">
                <input type="color" value={perso[k]} onChange={e => patcher({ theme: { perso: { ...perso, [k]: e.target.value } } })} />
                <span>{ROLES_PERSO[k]}</span>
              </label>
            ))}
          </div>
          <Champ nom="Son nom"><input value={perso.nom} maxLength={40} onChange={e => patcher({ theme: { perso: { ...perso, nom: e.target.value } } })} /></Champ>
        </fieldset>
      )}
      <h3 className="tiroir-sous">Le décor</h3>
      <div className="palettes palettes-nexus" role="radiogroup" aria-label="Décor derrière le site">
        {DECORS.map(({ id, nom, mot, puces }) => (
          <button key={id} type="button" role="radio" aria-checked={contenu.theme.fond === id} className={`palette${contenu.theme.fond === id ? ' est-choisie' : ''}`}
            onClick={() => patcher({ theme: { fond: id } }, true)}>
            <span className="palette-puces">{puces.map(c => <i key={c} style={{ background: c }} />)}</span>
            <strong>{nom}</strong><small>{mot}</small>
          </button>
        ))}
      </div>
      <h3 className="tiroir-sous">Le Nexus</h3>
      <div className="palettes palettes-nexus" role="radiogroup" aria-label="Teinte du Nexus">
        {TEINTES_NEXUS.map(t => (
          <button key={t.id} type="button" role="radio" aria-checked={contenu.theme.nexus === t.id} className={`palette${contenu.theme.nexus === t.id ? ' est-choisie' : ''}`}
            onClick={() => patcher({ theme: { nexus: t.id } }, true)}>
            <span className="palette-puces">{t.puces.map(c => <i key={c} style={{ background: c }} />)}</span>
            <strong>{t.nom}</strong><small>{t.mot}</small>
          </button>
        ))}
      </div>
      <h3 className="tiroir-sous">À la première visite</h3>
      <div className="modes" role="radiogroup" aria-label="Mode d’affichage">
        {([['', 'Selon l’appareil du visiteur'], ['dark', 'Salle noire'], ['light', 'Papier clair']] as const).map(([v, nom]) => (
          <button key={v} type="button" role="radio" aria-checked={contenu.theme.mode === v} className={contenu.theme.mode === v ? 'est-choisi' : ''} onClick={() => patcher({ theme: { mode: v } }, true)}>{nom}</button>
        ))}
      </div>
      <p className="tiroir-note">Le mode Glace garde toujours ses couleurs. Le mode Nexus prend la teinte choisie ici, pour tout le site.</p>
    </div>
  );
}

// ─── Tiroir « Commissions » ──────────────────────────────────────────────────
function TiroirCommissions() {
  const { contenu, patcher } = useStudio();
  const c = contenu.commissions;
  const majTarifs = (tarifs: typeof c.tarifs) => patcher({ commissions: { tarifs } });
  return (
    <div className="tiroir">
      <h2>Commissions</h2>
      <p className="tiroir-intro">Ouvre ou ferme tes commandes d’un geste. L’onglet « Commissions » de ton atelier se met à jour tout seul.</p>
      <button type="button" className={`interrupteur${c.ouvert ? ' est-ouvert' : ''}`} role="switch" aria-checked={c.ouvert} onClick={() => patcher({ commissions: { ouvert: !c.ouvert } }, true)}>
        <span className="interrupteur-piste"><i /></span>
        <span><strong>{c.ouvert ? 'Commissions ouvertes' : 'Commissions fermées'}</strong><small>{c.ouvert ? 'Les visiteurs voient le voyant allumé.' : 'Le voyant est éteint pour l’instant.'}</small></span>
      </button>
      <div className="champs">
        <Champ nom="Places disponibles" aide="Par exemple : « 3 places pour novembre »."><input value={c.places} maxLength={60} onChange={e => patcher({ commissions: { places: e.target.value } })} /></Champ>
        <Champ nom="Mot d’accueil"><textarea rows={3} value={c.intro} maxLength={800} onChange={e => patcher({ commissions: { intro: e.target.value } })} /></Champ>
      </div>
      <h3 className="tiroir-sous">Tes tarifs</h3>
      <ul className="tarifs-edition">
        {c.tarifs.map((t, i) => (
          <li key={t.id}>
            <input value={t.titre} placeholder="Ex. Chibi" maxLength={80} aria-label="Formule" onChange={e => majTarifs(c.tarifs.map((x, j) => (j === i ? { ...x, titre: e.target.value } : x)))} />
            <input value={t.prix} placeholder="25 €" maxLength={30} aria-label="Prix" onChange={e => majTarifs(c.tarifs.map((x, j) => (j === i ? { ...x, prix: e.target.value } : x)))} />
            <input value={t.note} placeholder="Précision (facultatif)" maxLength={160} aria-label="Précision" onChange={e => majTarifs(c.tarifs.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} />
            <button type="button" className="carte-bouton danger" onClick={() => majTarifs(c.tarifs.filter((_, j) => j !== i))} aria-label="Supprimer cette formule">✕</button>
          </li>
        ))}
      </ul>
      {c.tarifs.length < 20 && <button type="button" className="btn" onClick={() => majTarifs([...c.tarifs, { id: aleatoire(), titre: 'Nouvelle formule', prix: '', note: '' }])}>+ Ajouter une formule</button>}
      <div className="champs">
        <Champ nom="Avant de commander" aide="Délais, paiement, droits d’usage…"><textarea rows={4} value={c.conditions} maxLength={1500} onChange={e => patcher({ commissions: { conditions: e.target.value } })} /></Champ>
      </div>
    </div>
  );
}

// ─── Tiroir « Carnet » ───────────────────────────────────────────────────────
function TiroirCarnet() {
  const { carnet, enregistrerCarnet } = useStudio();
  const [brouillon, setBrouillon] = useState('');
  const notes = carnet.notes;
  const ajouter = (e: FormEvent) => {
    e.preventDefault();
    const t = brouillon.trim();
    if (!t) return;
    setBrouillon('');
    void enregistrerCarnet([{ id: aleatoire(), texte: t, fait: false, maj: new Date().toISOString() }, ...notes]);
  };
  const maj = (id: string, p: Partial<Note>) => void enregistrerCarnet(notes.map(n => (n.id === id ? { ...n, ...p } : n)));
  return (
    <div className="tiroir">
      <h2>Ton carnet</h2>
      <p className="tiroir-intro">Idées, listes, rappels. Seule toi vois cette page : rien de tout ça n’apparaît sur le site.</p>
      <form className="carnet-ajout" onSubmit={ajouter}>
        <input value={brouillon} onChange={e => setBrouillon(e.target.value)} placeholder="Une idée, une envie, quelque chose à ne pas oublier…" maxLength={4000} aria-label="Nouvelle note" />
        <button type="submit" className="btn primary" disabled={!brouillon.trim()}>Noter</button>
      </form>
      {notes.length === 0 && <p className="muted">Ton carnet est vide — c’est le moment des premières idées.</p>}
      <ul className="carnet">
        {notes.map(n => (
          <li key={n.id} className={n.fait ? 'est-fait' : ''}>
            <button type="button" className="carnet-case" role="checkbox" aria-checked={n.fait} onClick={() => maj(n.id, { fait: !n.fait })} aria-label={n.fait ? 'Marquer à faire' : 'Marquer fait'}>{n.fait ? '✓' : ''}</button>
            <textarea defaultValue={n.texte} rows={Math.max(1, Math.min(6, Math.ceil(n.texte.length / 60)))} maxLength={4000} aria-label="Note"
              onBlur={e => { const t = e.target.value.trim(); if (t === '') void enregistrerCarnet(notes.filter(x => x.id !== n.id)); else if (t !== n.texte) maj(n.id, { texte: t }); }} />
            <button type="button" className="carte-bouton danger" onClick={() => void enregistrerCarnet(notes.filter(x => x.id !== n.id))} aria-label="Supprimer la note">✕</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Tiroir « La clé » ───────────────────────────────────────────────────────
function TiroirCle() {
  const { nouvelleCle, fermer } = useStudio();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);
  const valider = async (e: FormEvent) => {
    e.preventDefault();
    if (a !== b) { setMsg({ ok: false, texte: 'Les deux phrases ne sont pas identiques.' }); return; }
    if (a.trim().length < 8) { setMsg({ ok: false, texte: 'Choisis une phrase d’au moins 8 caractères.' }); return; }
    const ok = await nouvelleCle(a);
    setMsg(ok ? { ok: true, texte: 'C’est fait. Seule cette nouvelle clé ouvre la porte, maintenant.' } : { ok: false, texte: 'Le serveur n’a pas pu changer la clé. Réessaie.' });
    if (ok) { setA(''); setB(''); }
  };
  return (
    <div className="tiroir">
      <h2>La clé</h2>
      <p className="tiroir-intro">Cette clé est la seule façon d’entrer dans ta chambre. Choisis une phrase que toi seule connais — trois mots ou plus, c’est parfait.</p>
      <form className="champs" onSubmit={valider}>
        <Champ nom="Ta nouvelle clé"><input type="password" value={a} onChange={e => setA(e.target.value)} autoComplete="new-password" /></Champ>
        <Champ nom="Une seconde fois"><input type="password" value={b} onChange={e => setB(e.target.value)} autoComplete="new-password" /></Champ>
        <div><button type="submit" className="btn primary" disabled={!a || !b}>Changer la clé</button></div>
        {msg && <p className={`message ${msg.ok ? 'bon' : 'mauvais'}`} role="status">{msg.texte}</p>}
      </form>
      <ReglagePlanete />
      <ReglageGithub />
      <ReglageHiggsfield />
      <MemoireKami />
      <h3 className="tiroir-sous">Quitter la chambre</h3>
      <p className="tiroir-intro">Referme la porte sur cet appareil. Il faudra la clé pour rentrer à nouveau.</p>
      <button type="button" className="btn" onClick={fermer}>Verrouiller la porte</button>
    </div>
  );
}

// ─── Raisonnement avancé de la Planète Kami ─────────────────────────────────
const EFFORTS: Array<[EtatPlanete['effort'], string]> = [['low', 'Rapide'], ['medium', 'Équilibré'], ['high', 'Approfondi']];
const ERREURS_PLANETE: Record<string, string> = {
  cle_format: 'Ce n’est pas une clé Anthropic : elle commence par « sk-ant- ».',
  cle_refusee: 'Anthropic refuse cette clé. Vérifie-la, ou crée-en une nouvelle dans la console.',
  cle: 'La porte a été refermée : rouvre la chambre avec ta clé.',
  patience: 'Trop d’essais d’affilée : réessaie dans quelques minutes.',
  ecriture: 'Le serveur n’a pas pu enregistrer. Réessaie.',
  non_configure: 'La clé de la chambre n’est pas réglée sur le serveur.',
  espace_format: 'L’identifiant d’espace de travail commence par « wrkspc_ ».',
};
function ReglagePlanete() {
  const { planete } = useStudio();
  const [etat, setEtat] = useState<EtatPlanete | null>(null);
  const [cleApi, setCleApi] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texte: string } | null>(null);
  useEffect(() => {
    let actif = true;
    void planete().then(r => { if (actif && r.ok) setEtat(r.planete); });
    return () => { actif = false; };
  }, [planete]);
  const regler = async (corps: Parameters<typeof planete>[0], reussite: string) => {
    setOccupe(true); setMsg(null);
    const r = await planete(corps);
    setOccupe(false);
    if (r.ok) { setEtat(r.planete); setMsg({ ok: true, texte: reussite }); setCleApi(''); }
    else setMsg({ ok: false, texte: ERREURS_PLANETE[r.err] ?? 'Le serveur ne répond pas. Réessaie dans un moment.' });
  };
  const poser = (e: FormEvent) => { e.preventDefault(); void regler({ cle_api: cleApi.trim() }, 'Clé enregistrée sur le serveur. La planète raisonne maintenant avec Claude.'); };
  const cout = etat ? etat.jour.cout.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : '';
  return (
    <>
      <h3 className="tiroir-sous">Planète Kami : raisonnement avancé</h3>
      <p className="tiroir-intro">
        Avec une clé API Anthropic, la planète demande à Claude de raisonner sur les annonces (« chevalier », « quelque chose pour enfants près de Lille »).
        La clé reste sur le serveur et n’est jamais réaffichée. Chaque question envoie la demande, un résumé des annonces et le profil du CV, sans coordonnées.
        Modèle Claude Opus 5.5 : environ 9 centimes par question, 60 questions par jour au plus.
      </p>
      {etat && (
        <p className="message" role="status">
          {etat.actif
            ? `Actif : clé terminant par ${etat.fin}${etat.verifiee === false ? ' (refusée par Anthropic)' : etat.verifiee === null ? ' (non vérifiée)' : ''}, modèle ${etat.modele}. Aujourd’hui : ${etat.jour.questions} question${etat.jour.questions > 1 ? 's' : ''}, environ ${cout} $.`
            : 'Inactif : la planète répond avec son moteur local.'}
          {etat.erreur ? ` Dernier souci : ${etat.erreur}` : ''}
        </p>
      )}
      <form className="champs" onSubmit={poser}>
        <Champ nom={etat?.actif ? 'Remplacer la clé API' : 'Clé API Anthropic'} aide="Elle commence par sk-ant-. Elle se crée sur console.anthropic.com, rubrique API keys.">
          <input type="password" value={cleApi} onChange={e => setCleApi(e.target.value)} autoComplete="off" spellCheck={false} placeholder="sk-ant-…" />
        </Champ>
        <div><button type="submit" className="btn primary" disabled={!cleApi.trim() || occupe}>{occupe ? 'Vérification…' : etat?.actif ? 'Remplacer la clé' : 'Activer le raisonnement avancé'}</button></div>
      </form>
      {etat?.actif && (
        <div className="champs" style={{ marginTop: 22 }}>
          <Champ nom="Réflexion" aide="Approfondi réfléchit plus longtemps : réponses plus fines, un peu plus lentes.">
            <select value={etat.effort} disabled={occupe} onChange={e => void regler({ effort: e.target.value as EtatPlanete['effort'] }, 'Réglage enregistré.')}>
              {EFFORTS.map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
            </select>
          </Champ>
          <EspaceTravail actuel={etat.espace} occupe={occupe} regler={e => void regler({ espace: e }, e ? 'Espace de travail enregistré.' : 'Espace de travail retiré.')} />
          <div><button type="button" className="btn" disabled={occupe} onClick={() => void regler({ retirer: true }, 'Clé retirée du serveur. La planète repasse sur son moteur local.')}>Retirer la clé</button></div>
        </div>
      )}
      {msg && <p className={`message ${msg.ok ? 'bon' : 'mauvais'}`} role="status">{msg.texte}</p>}
    </>
  );
}

/** Pour une clé Anthropic qui n'appartient à aucun espace de travail : l'identifiant wrkspc_… de la console. */
function EspaceTravail({ actuel, occupe, regler }: { actuel: string; occupe: boolean; regler: (e: string) => void }) {
  const [v, setV] = useState(actuel);
  return (
    <form onSubmit={e => { e.preventDefault(); regler(v.trim()); }}>
      <Champ nom="Espace de travail (si Anthropic le demande)" aide="Console Anthropic, menu Espaces de travail : l’identifiant commence par wrkspc_.">
        <input value={v} onChange={e => setV(e.target.value)} placeholder="wrkspc_…" spellCheck={false} autoComplete="off" />
      </Champ>
      <div style={{ marginTop: 10 }}><button type="submit" className="btn" disabled={occupe || v.trim() === actuel}>Enregistrer l’espace</button></div>
    </form>
  );
}

// ─── La chambre ──────────────────────────────────────────────────────────────
const TIROIRS_PRINCIPAUX = [
  ['assistante', 'Super Kami', ''],
  ['courrier', 'Mon courrier', '✉'],
  ['candidatures', 'Mes candidatures', '↗'],
  ['ambiance', 'L’ambiance', '☾'],
] as const;

const TIROIRS_ATELIER = [
  ['mur', 'Le mur', '❖'],
  ['mots', 'Mes mots', '✎'],
  ['dessin', 'Dessiner', '✐'],
  ['psd', 'Retouche PSD', ''],
  ['travail', 'Mon travail', ''],
  ['idees', 'Boîte à idées', '☁'],
  ['commissions', 'Commissions', '✦'],
  ['comptes', 'Mes comptes emploi', '✉'],
  ['carnet', 'Carnet', '❡'],
  ['cle', 'La clé', '⚷'],
] as const;

const TIROIRS = [...TIROIRS_PRINCIPAUX, ...TIROIRS_ATELIER] as const;
type TiroirId = (typeof TIROIRS)[number][0];

const estRaccourciBeta = (id: TiroirId) => id === 'travail' || id === 'dessin' || id === 'psd';
const TIROIRS_DIRECTS_BETA = TIROIRS_ATELIER.filter(([id]) => estRaccourciBeta(id));
const TIROIRS_SECONDAIRES_BETA = TIROIRS_ATELIER.filter(([id]) => !estRaccourciBeta(id));

/** Un tiroir demandé depuis une autre page (le panneau Kami) : la chambre s'ouvre dessus. */
let tiroirDemande: TiroirId | null = null;
export function ouvrirTiroirChambre(t: TiroirId) {
  tiroirDemande = t;
  location.hash = 'chambre';
  window.dispatchEvent(new CustomEvent('kami:tiroir', { detail: t }));
}
/** « Postuler partout » depuis la liste des offres : la chambre s'ouvre sur la feuille de confirmation. */
let partoutDemande = false;
export function ouvrirPostulerPartout() {
  partoutDemande = true;
  ouvrirTiroirChambre('candidatures');
}

/** La petite planète de l'assistante, à la taille des signes du menu. */
function SignePlanete() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{ verticalAlign: '-4px' }}>
      <circle cx="12" cy="12" r="6.4" fill="currentColor" />
      <path d="M2.6 13.2c1.6 2.2 18 0 18.8-3.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".75" transform="rotate(-8 12 12)" />
      <circle cx="10" cy="11.6" r=".9" fill="#2b1236" /><circle cx="14" cy="11.6" r=".9" fill="#2b1236" />
    </svg>
  );
}

function Piece({ headingRef, offres = [], beta }: { headingRef: RefObject<HTMLHeadingElement | null>; offres?: readonly OffreAnalysee[]; beta: boolean }) {
  const { contenu, setEdition, idees, fermer } = useStudio();
  const secondaires = beta ? TIROIRS_SECONDAIRES_BETA : TIROIRS_ATELIER;
  const directs = beta ? [...TIROIRS_DIRECTS_BETA, ...TIROIRS_PRINCIPAUX] : TIROIRS_PRINCIPAUX;
  const [tiroir, setTiroir] = useState<TiroirId>(() => { const t = tiroirDemande ?? (beta ? 'travail' : 'assistante'); tiroirDemande = null; return t; });
  const [preparerTout, setPreparerTout] = useState(false);
  const [partout, setPartout] = useState(() => { const p = partoutDemande; partoutDemande = false; return p; });
  const [autresOutilsOuverts, setAutresOutilsOuverts] = useState(() => secondaires.some(([id]) => id === tiroir));
  useEffect(() => { playPorteChambreSound(); }, []);
  useEffect(() => {
    const recevoir = (event: Event) => {
      const cible: unknown = (event as CustomEvent<unknown>).detail;
      if (TIROIRS.some(([id]) => id === cible)) {
        if (cible === 'candidatures' && partoutDemande) { partoutDemande = false; setPartout(true); }
        setTiroir(cible as TiroirId);
        if (secondaires.some(([id]) => id === cible)) setAutresOutilsOuverts(true);
        tiroirDemande = null;
      }
    };
    window.addEventListener('kami:tiroir', recevoir);
    return () => window.removeEventListener('kami:tiroir', recevoir);
  }, [secondaires]);
  const changerTiroir = (cible: TiroirId) => {
    setPreparerTout(false); setPartout(false);
    setTiroir(cible);
    if (secondaires.some(([id]) => id === cible)) setAutresOutilsOuverts(true);
  };
  const nbPublic = contenu.mur.filter(m => m.public).length;
  const tiroirSecondaireActif = secondaires.find(([id]) => id === tiroir);
  return (
    <section className="piece" aria-label="Chambre de Kami">
      <FeuxDeFee className="piece-guirlande" />
      <header className="piece-tete">
        <div>
          <p className="piece-kicker">{beta ? 'La chambre · espace de travail privé' : 'Super Kami · Espace compagnon privé'}</p>
          <h1 tabIndex={-1} ref={headingRef}>Ta chambre, {contenu.site.nom || 'Kami'}</h1>
          <p className="piece-texte">{beta ? 'Reprends ton travail, dessine un plan ou prépare une référence.' : 'Parle à Super Kami : elle lit ton courrier du jour, prépare tes candidatures pour chaque offre et façonne ton site avec toi.'}</p>
        </div>
        <div className="piece-actions">
          <a className="btn primary" href="#atelier">Voir mon atelier{nbPublic ? ` (${nbPublic})` : ''}</a>
          <button type="button" className="btn" onClick={() => { setEdition(true); location.hash = 'today'; }}>✎ Écrire sur le site</button>
          {beta && <button type="button" className="btn" onClick={fermer}>Verrouiller la chambre</button>}
          <EtatSauvegarde />
        </div>
      </header>
      <div className="piece-corps">
        <nav className="tiroirs" aria-label="Tiroirs de la chambre">
          {directs.map(([id, nom, signe]) => (
            <button key={id} type="button" aria-current={tiroir === id ? 'true' : undefined} onClick={() => changerTiroir(id)}>
              <span aria-hidden="true">{id === 'assistante' ? <SignePlanete /> : signe}</span>
              {nom}
            </button>
          ))}
          <button
            type="button"
            className={`tiroir-toggle-outils${autresOutilsOuverts || tiroirSecondaireActif ? ' est-ouvert' : ''}`}
            aria-expanded={autresOutilsOuverts}
            onClick={() => setAutresOutilsOuverts(v => !v)}
          >
            <span aria-hidden="true">✦</span>
            {tiroirSecondaireActif && !autresOutilsOuverts ? `Atelier : ${tiroirSecondaireActif[1]}` : `Outils de l’atelier (${secondaires.length})`}
          </button>
          {autresOutilsOuverts && secondaires.map(([id, nom, signe]) => (
            <button key={id} type="button" aria-current={tiroir === id ? 'true' : undefined} onClick={() => changerTiroir(id)}>
              <span aria-hidden="true">{signe}</span>
              {nom}
              {id === 'idees' && idees.some(i => !i.fait) && <b className="tiroir-pastille">{idees.filter(i => !i.fait).length}</b>}
            </button>
          ))}
        </nav>
        <div className="tiroir-zone">
          {tiroir === 'assistante' && (
            <Suspense fallback={<p className="muted">La planète arrive…</p>}>
              <TiroirAssistante
                ouvrirTiroir={changerTiroir}
                offres={offres}
                onPreparerToutesCandidatures={() => {
                  setPartout(true);
                  setTiroir('candidatures');
                }}
              />
            </Suspense>
          )}
          {tiroir === 'mur' && <TiroirMur />}
          {tiroir === 'idees' && <TiroirIdees />}
          {tiroir === 'mots' && <TiroirMots />}
          {tiroir === 'dessin' && <Suspense fallback={<p className="muted">Allumage de la table…</p>}><TableLumineuse /></Suspense>}
          {tiroir === 'travail' && <Suspense fallback={<p>Ouverture du dossier de travail…</p>}><MonTravail ouvrirCle={() => changerTiroir('cle')} /></Suspense>}
          {tiroir === 'psd' && <Suspense fallback={<p>Préparation de l’espace de retouche…</p>}><RetouchePSD /></Suspense>}
          {tiroir === 'ambiance' && <TiroirAmbiance />}
          {tiroir === 'commissions' && <TiroirCommissions />}
          {tiroir === 'carnet' && <TiroirCarnet />}
          {tiroir === 'cle' && <TiroirCle />}
          {tiroir === 'courrier' && <Suspense fallback={<p>Ouverture du courrier…</p>}><Courrier /></Suspense>}
          {tiroir === 'candidatures' && (
            <Suspense fallback={<p>Préparation des candidatures…</p>}>
              <CandidaturesGroupe key={partout ? 'partout' : 'liste'} offres={offres} preparerAuMontage={preparerTout} postulerPartout={partout} />
            </Suspense>
          )}
          {tiroir === 'comptes' && <TiroirComptes />}
        </div>
      </div>
    </section>
  );
}

export function Chambre({ headingRef, offres = [], beta = false }: { headingRef: RefObject<HTMLHeadingElement | null>; offres?: readonly OffreAnalysee[]; beta?: boolean }) {
  const { admin } = useStudio();
  const avant = useRef(admin);
  const [evolution, setEvolution] = useState(false);
  // L'effet accompagne une authentification réussie ; il ne confère aucun droit au navigateur.
  useEffect(() => { if (admin && !avant.current) setEvolution(true); if (!admin) setEvolution(false); avant.current = admin; }, [admin]);
  return <>{admin ? <Piece headingRef={headingRef} offres={offres} beta={beta} /> : <Porte headingRef={headingRef} />}
    {admin && evolution && <SuperKamiEvolution onTerminee={() => setEvolution(false)} />}</>;
}

/**
 * Bandeau flottant quand Joanna est entrée : Kami (sur toutes les pages), retour à la chambre, édition en direct,
 * verrouillage. La planète de l'accueil peut confier une demande à Kami (événement « kami:demande ») : le panneau
 * s'ouvre et la lui envoie.
 */
export function Dock() {
  const { admin, edition, setEdition, fermer } = useStudio();
  const [kami, setKami] = useState(false);
  const [demande, setDemande] = useState<{ texte: string; n: number } | null>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const confier = (e: Event) => {
      const t = (e as CustomEvent<unknown>).detail;
      if (typeof t !== 'string' || !t.trim()) return;
      setKami(true);
      setDemande(d => ({ texte: t.trim(), n: (d?.n ?? 0) + 1 }));
    };
    window.addEventListener('kami:demande', confier);
    return () => window.removeEventListener('kami:demande', confier);
  }, []);
  useEffect(() => {
    if (!kami) return;
    const echap = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { setKami(false); bouton.current?.focus(); } };
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [kami]);
  if (!admin) return null;
  return (
    <>
      {kami && (
        <div className="kami-panneau" role="dialog" aria-modal="false" aria-label="Kami">
          <button type="button" className="kami-panneau-fermer" onClick={() => { setKami(false); bouton.current?.focus(); }} aria-label="Fermer Kami">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <Suspense fallback={<p className="muted">La planète arrive…</p>}>
            <TiroirAssistante flottante demandeInitiale={demande} ouvrirTiroir={t => { setKami(false); ouvrirTiroirChambre(t); }} />
          </Suspense>
        </div>
      )}
      <aside className={`dock${edition ? ' est-edition' : ''}`} aria-label="Outils de Kami">
        <button type="button" ref={bouton} className="dock-bouton dock-kami" aria-expanded={kami} onClick={() => setKami(!kami)}><SuperKamiAvatar evolue compact />Super Kami</button>
        <a href="#chambre" className="dock-bouton">Ma chambre</a>
        <button type="button" className="dock-bouton" aria-pressed={edition} aria-label={edition ? undefined : 'Écrire sur le site'} onClick={() => setEdition(!edition)}>{edition ? 'Terminer' : <>Écrire<span className="dock-long"> sur le site</span></>}</button>
        <EtatSauvegarde compact />
        <button type="button" className="dock-bouton discret" onClick={fermer} aria-label="Verrouiller la chambre">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </aside>
    </>
  );
}

export { nomCategorie };
export type { MurItem };
