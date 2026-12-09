import { useState, type FormEvent } from 'react';
import {
  basculerAutoEnrichirMemoire,
  enregistrerSouvenirPlanete,
  exporterMemoireJson,
  LIBELLE_CATEGORIE_SOUVENIR,
  supprimerSouvenirPlanete,
  type CategorieSouvenir,
  type EtatMemoirePlanetes,
  type PersonaPlanete,
} from '../../../shared/renaissance/memoire-planetes';
import './carnet-memoire.css';

interface Props {
  persona: PersonaPlanete;
  memoire: EtatMemoirePlanetes;
  onChange: (prochain: EtatMemoirePlanetes) => void;
  onFermer: () => void;
}

const AJOUTS_RAPIDES: ReadonlyArray<{ categorie: CategorieSouvenir; valeur: string; libelle: string }> = [
  { categorie: 'ville', valeur: 'Lille', libelle: '+ Lille' },
  { categorie: 'ville', valeur: 'Paris', libelle: '+ Paris' },
  { categorie: 'mode_travail', valeur: 'Télétravail', libelle: '+ Télétravail' },
  { categorie: 'contrat', valeur: 'CDI', libelle: '+ CDI' },
  { categorie: 'contrat', valeur: 'Intermittent', libelle: '+ Intermittent' },
  { categorie: 'exclusion', valeur: 'sans stage', libelle: '+ Sans stage' },
  { categorie: 'exclusion', valeur: 'sans 3D', libelle: '+ Sans 3D' },
  { categorie: 'style_reponse', valeur: 'concis', libelle: '+ Réponses courtes' },
];

export function CarnetMemoirePlanete({ persona, memoire, onChange, onFermer }: Props) {
  const estDark = persona === 'dark';
  const [noteLibre, setNoteLibre] = useState('');
  const [message, setMessage] = useState('');

  const ajouterNote = (e: FormEvent) => {
    e.preventDefault();
    const v = noteLibre.trim();
    if (!v) return;
    const r = enregistrerSouvenirPlanete(memoire, {
      categorie: 'note',
      valeur: v,
      extraitSource: `Ajout manuel : ${v}`,
      parPersona: persona,
    });
    if (r.refuseSecret) {
      setMessage('Refusé par sécurité : aucun mot de passe, jeton ou numéro sensible n’est stocké.');
      return;
    }
    if (r.souvenir) {
      setNoteLibre('');
      setMessage('Souvenir enregistré localement sur cet appareil.');
      onChange(r.etat);
    }
  };

  const copierExport = async () => {
    try {
      await navigator.clipboard.writeText(exporterMemoireJson(memoire));
      setMessage('Carnet copié en JSON dans le presse-papiers.');
    } catch {
      setMessage('Export prêt (presse-papiers indisponible dans ce contexte).');
    }
  };

  return (
    <div
      className={`cmp-carnet cmp-carnet--${persona}`}
      role="dialog"
      aria-modal="false"
      aria-label={estDark ? 'Carnet de mémoire de Dark Kami' : 'Carnet de mémoire de Planète Kami'}
    >
      <header className="cmp-tete">
        <div>
          <strong>
            {estDark ? '◈ Carnet d’orbite · Mémoire partagée' : '✿ Carnet de mémoire · Ce que Kami retient'}
          </strong>
          <span>
            {estDark
              ? 'Gardé uniquement dans ce navigateur. Aucune clé ni donnée privée. Effaçable en un clic.'
              : 'Conservé localement sur ton appareil pour personnaliser nos échanges. Tu gardes le contrôle total.'}
          </span>
        </div>
        <button type="button" className="cmp-fermer" onClick={onFermer} aria-label="Fermer le carnet de mémoire">
          ✕
        </button>
      </header>

      <div className="cmp-options">
        <label className="cmp-switch">
          <input
            type="checkbox"
            checked={memoire.autoEnrichir}
            onChange={e => onChange(basculerAutoEnrichirMemoire(memoire, e.target.checked))}
          />
          <span>Tenir compte de mes préférences lors d’une recherche ouverte</span>
        </label>
        <div className="cmp-actions-globales">
          {memoire.souvenirs.length > 0 && (
            <>
              <button type="button" className="cmp-btn-sec" onClick={() => void copierExport()}>
                Exporter JSON
              </button>
              <button
                type="button"
                className="cmp-btn-danger"
                onClick={() => {
                  const r = supprimerSouvenirPlanete(memoire, { tout: true });
                  setMessage('Toute la mémoire a été effacée.');
                  onChange(r.etat);
                }}
              >
                Tout oublier ({memoire.souvenirs.length})
              </button>
            </>
          )}
        </div>
      </div>

      {message && (
        <p className="cmp-statut" role="status">
          {message}
        </p>
      )}

      {memoire.souvenirs.length === 0 ? (
        <p className="cmp-vide">
          {estDark
            ? 'Aucun souvenir enregistré. Dis « souviens-toi que je préfère Lille » dans le chat ou clique un repère ci-dessous.'
            : ' Ton carnet est tout neuf ! Dis-moi « souviens-toi que je préfère le télétravail » ou ajoute un repère rapide.'}
        </p>
      ) : (
        <ul className="cmp-liste" aria-label="Souvenirs enregistrés">
          {memoire.souvenirs.map(s => (
            <li key={s.id} className="cmp-item">
              <div className="cmp-item-corps">
                <span className="cmp-cat">{LIBELLE_CATEGORIE_SOUVENIR[s.categorie]}</span>
                <strong>{s.valeur}</strong>
                {s.extraitSource && <small>Source : « {s.extraitSource} »</small>}
              </div>
              <button
                type="button"
                className="cmp-suppr"
                onClick={() => {
                  const r = supprimerSouvenirPlanete(memoire, { id: s.id });
                  setMessage(`Souvenir « ${s.valeur} » effacé.`);
                  onChange(r.etat);
                }}
                aria-label={`Oublier ${s.valeur}`}
                title="Oublier ce souvenir"
              >
                Oublier
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="cmp-rapides" role="group" aria-label="Repères rapides à mémoriser">
        {AJOUTS_RAPIDES.map(a => (
          <button
            key={`${a.categorie}:${a.valeur}`}
            type="button"
            onClick={() => {
              const r = enregistrerSouvenirPlanete(memoire, {
                categorie: a.categorie,
                valeur: a.valeur,
                extraitSource: `Repère rapide (${a.libelle})`,
                parPersona: persona,
              });
              setMessage(`Repère « ${a.valeur} » mémorisé.`);
              onChange(r.etat);
            }}
          >
            {a.libelle}
          </button>
        ))}
      </div>

      <form className="cmp-form" onSubmit={ajouterNote}>
        <input
          type="text"
          value={noteLibre}
          onChange={e => setNoteLibre(e.target.value)}
          placeholder="Ajouter un souvenir ou une préférence durable…"
          aria-label="Ajouter un souvenir libre"
          maxLength={140}
        />
        <button type="submit" disabled={!noteLibre.trim()}>
          Mémoriser
        </button>
      </form>
    </div>
  );
}
