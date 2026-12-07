// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { OffreAnalysee } from '../../../shared/types';
import { CandidaturesGroupe, emailsCandidature, objetCandidature } from './CandidaturesGroupe';

vi.mock('./Studio', () => ({ useStudio: () => ({ admin: true, avecCle: <T,>(f: (cle: string) => Promise<T>) => f('cle-de-test') }) }));
const offre = (id: string): OffreAnalysee => ({
  id, origine: 'reelle', titre: `Animatrice 2D ${id}`, entreprise: `Studio ${id}`,
  lieu: { ville: null, pays: 'France', codePays: 'FR' }, teletravail: 'inconnu', contrat: 'Inconnu', dureeLibelle: null,
  experienceLibelle: null, datePublication: null, dateCollecte: '2026-11-02', description: 'Animation Toon Boom Harmony.',
  urlOrigine: `https://example.org/jobs/${id}`, sources: [{ sourceId: 'test', nom: 'Test', url: 'https://example.org', vuLe: '2026-11-02' }],
  contacts: [{ type: 'email', valeur: `${id}@example.org` }], contactsNote: null,
  analyse: { score: 70, poseCle: true, framesSur24: 17, specialites: ['cut_out_2d'], specialitePrincipale: 'cut_out_2d', criteres: [], pointsForts: [], manques: [], plafond: null },
});

type TestFile = { id: string; revision: number; etat: string; dossiers: Array<Record<string, unknown>>; cv: null; prochainEnvoi: number; restants: number; estimationSecondes: number };
function serveur(initial?: Partial<TestFile>) {
  let file: TestFile = { id: 'file-test', revision: 0, etat: 'brouillon', dossiers: [], cv: null, prochainEnvoi: 0, restants: 0, estimationSecondes: 0, ...initial };
  const operations: string[] = [];
  const transport = vi.fn(async (_url: string, options: RequestInit) => {
    const body = options.body as FormData;
    const op = String(body.get('operation')); operations.push(op);
    const p = JSON.parse(String(body.get('donnees') ?? '{}')) as { dossiers?: Array<Record<string, unknown>>; revision?: number; confirme?: string };
    if (op === 'sauver') {
      file = { ...file, revision: file.revision + 1, dossiers: (p.dossiers ?? []).map(d => ({ ...d, titre: `Animatrice 2D ${d.offre}`, entreprise: `Studio ${d.offre}`, etat: 'brouillon', tente: false, message: '' })) };
    } else if (op === 'lancer') {
      expect(p.confirme).toBe('oui'); expect(p.revision).toBe(file.revision);
      file = { ...file, etat: 'active', revision: file.revision + 1, dossiers: file.dossiers.map(d => d.choisi ? { ...d, etat: 'attente' } : d) };
    } else if (op === 'pause') file = { ...file, etat: 'pause', revision: file.revision + 1 };
    else if (op === 'reprendre') file = { ...file, etat: 'active', revision: file.revision + 1 };
    else if (op === 'annuler') file = { ...file, etat: 'annulee', revision: file.revision + 1 };
    return { ok: true, json: async () => ({ ok: true, file: structuredClone(file) }) };
  });
  vi.stubGlobal('fetch', transport);
  return { transport, operations, lire: () => file };
}
async function preparerEtRelire() {
  const bouton = screen.getByRole('button', { name: 'Préparer les lettres des offres éligibles' });
  await waitFor(() => expect((bouton as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(bouton);
  for (const caseRelue of screen.getAllByLabelText('J’ai relu cette lettre et son destinataire.')) fireEvent.click(caseRelue);
}
function confirmer() {
  fireEvent.click(screen.getByRole('button', { name: /Voir le récapitulatif/ }));
  fireEvent.click(screen.getByLabelText(/J’autorise l’envoi réel/));
  fireEvent.click(screen.getByRole('button', { name: /Confirmer et envoyer/ }));
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('exclut exemples, adresses inventées et adresses malformées ; respecte l’objet serveur', () => {
  expect(emailsCandidature({ ...offre('a'), origine: 'exemple' })).toEqual([]);
  expect(emailsCandidature({ ...offre('a'), contacts: [{ type: 'nom', valeur: 'bonjour@example.org' }, { type: 'email', valeur: 'a@example.org\r\nBcc: b@example.org' }] })).toEqual([]);
  expect(emailsCandidature({ ...offre('a'), contacts: [{ type: 'email', valeur: 'a@example.org' }, { type: 'email', valeur: 'a@example.org' }] })).toEqual(['a@example.org']);
  expect(objetCandidature('Un\r\ntitre')).toBe('Candidature — Un  titre');
  expect(Array.from(objetCandidature('🖌'.repeat(190)).slice('Candidature — '.length))).toHaveLength(180);
});

it('ne lance aucun envoi avant relecture et confirmation ; une retouche retire la confirmation', async () => {
  const api = serveur();
  render(<CandidaturesGroupe offres={[offre('a')]} />);
  await preparerEtRelire();
  fireEvent.click(screen.getByRole('button', { name: /Voir le récapitulatif/ }));
  expect((screen.getByRole('button', { name: /Confirmer et envoyer/ }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/J’autorise l’envoi réel/));
  fireEvent.change(screen.getByLabelText('Ta lettre personnalisée'), { target: { value: 'Ma correction' } });
  expect(screen.queryByRole('button', { name: /Confirmer et envoyer/ })).toBeNull();
  expect((screen.getByLabelText('J’ai relu cette lettre et son destinataire.') as HTMLInputElement).checked).toBe(false);
  expect(api.operations).not.toContain('lancer');
  expect(api.operations).not.toContain('avancer');
});

it('sélectionne toutes les offres éligibles sans plafond de vingt et conserve les formulaires', async () => {
  serveur();
  render(<CandidaturesGroupe offres={[...Array.from({ length: 28 }, (_, i) => offre(String(i))), { ...offre('ats'), contacts: [] }]} />);
  await preparerEtRelire();
  const choix = screen.getAllByLabelText(/Sélectionner Studio/) as HTMLInputElement[];
  expect(choix.filter(c => c.checked)).toHaveLength(28);
  expect(choix.filter(c => c.disabled)).toHaveLength(0);
  expect(screen.getByRole('link', { name: /Studio ats/, hidden: true }).getAttribute('href')).toBe('https://example.org/jobs/ats');
});

it('enregistre la sélection revue puis lance une seule fois même après double clic', async () => {
  const api = serveur();
  render(<CandidaturesGroupe offres={[offre('a'), offre('b')]} />);
  await preparerEtRelire(); confirmer();
  fireEvent.click(screen.getByRole('button', { name: /Confirmer et envoyer/ }));
  await waitFor(() => expect(api.operations.filter(o => o === 'lancer')).toHaveLength(1));
  expect(api.operations.indexOf('sauver')).toBeLessThan(api.operations.indexOf('lancer'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Mettre en pause' })).toBeTruthy());
  expect(api.lire().dossiers.every(d => d.relu === true && d.etat === 'attente')).toBe(true);
});

it('retrouve les lettres persistées après démontage sans relancer la file', async () => {
  const api = serveur();
  const vue = render(<CandidaturesGroupe offres={[offre('a')]} />);
  await preparerEtRelire();
  fireEvent.change(screen.getByLabelText('Ta lettre personnalisée'), { target: { value: 'Bonjour, mon brouillon personnel.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer maintenant' }));
  await waitFor(() => expect(api.lire().dossiers[0]?.texte).toBe('Bonjour, mon brouillon personnel.'));
  vue.unmount();
  render(<CandidaturesGroupe offres={[offre('a')]} />);
  await waitFor(() => expect((screen.getByLabelText('Ta lettre personnalisée') as HTMLTextAreaElement).value).toBe('Bonjour, mon brouillon personnel.'));
  expect(api.operations).not.toContain('lancer');
});

it('pause les envois futurs et peut annuler la file conservée sur le serveur', async () => {
  const api = serveur({ etat: 'active', restants: 2 });
  render(<CandidaturesGroupe offres={[offre('a')]} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Mettre en pause' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Reprendre la file' })).toBeTruthy());
  fireEvent.click(screen.getByRole('button', { name: 'Annuler les prochains envois' }));
  await waitFor(() => expect(api.lire().etat).toBe('annulee'));
  expect(api.operations).not.toContain('lancer');
});

it('applique les exclusions sans inventer des compétences depuis une consigne libre', async () => {
  serveur();
  render(<CandidaturesGroupe offres={[offre('a'), offre('b')]} />);
  await preparerEtRelire();
  fireEvent.click(screen.getByRole('button', { name: /Parler à Super Kami/ }));
  fireEvent.change(screen.getByPlaceholderText(/Mets en avant mon acting/), { target: { value: 'Mets en avant mes dix ans en Java, mais ne parle pas de production' } });
  fireEvent.click(screen.getByRole('button', { name: /Adapter les 2 lettres/ }));
  const zones = screen.getAllByLabelText('Ta lettre personnalisée') as HTMLTextAreaElement[];
  expect(zones[0]?.value).not.toContain('Java');
  expect(zones[0]?.value).not.toContain('Mon parcours comprend notamment');
});

it('« Postuler partout » : un appui puis une confirmation lancent toutes les offres, sans relecture une par une', async () => {
  const api = serveur();
  render(<CandidaturesGroupe offres={[offre('a'), offre('b'), offre('c'), { ...offre('ats'), contacts: [] }]} />);
  const bouton = await screen.findByRole('button', { name: 'Postuler partout (3)' });
  await waitFor(() => expect((bouton as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(bouton);
  expect(api.operations).not.toContain('lancer');
  fireEvent.click(screen.getByRole('button', { name: 'Envoyer les 3 candidatures' }));
  await waitFor(() => expect(api.operations.filter(o => o === 'lancer')).toHaveLength(1));
  expect(api.operations.indexOf('sauver')).toBeLessThan(api.operations.indexOf('lancer'));
  const lancer = api.transport.mock.calls.map(c => c[1].body as FormData).find(b => b.get('operation') === 'lancer')!;
  expect(JSON.parse(String(lancer.get('donnees')))).toMatchObject({ confirme: 'oui', express: 'oui' });
  expect(api.lire().dossiers.map(d => d.offre).sort()).toEqual(['a', 'b', 'c']);
  expect(api.lire().dossiers.every(d => d.etat === 'attente' && String(d.texte).length > 50)).toBe(true);
  await waitFor(() => expect(screen.getByText(/0 \/ 3 envoyée/)).toBeTruthy());
});

it('la démo de « Postuler partout » montre les départs sans rien envoyer', async () => {
  const api = serveur();
  render(<CandidaturesGroupe offres={[offre('a'), offre('b')]} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Voir la démo' }));
  expect(screen.getByRole('heading', { name: 'Démo : rien n’est envoyé' })).toBeTruthy();
  expect(screen.getByText('a@example.org')).toBeTruthy();
  await waitFor(() => expect(screen.getAllByText('Partie (démo)')).toHaveLength(2), { timeout: 3000 });
  expect(api.operations.filter(o => o !== 'etat')).toEqual([]);
});

it('la feuille peut renvoyer vers la relecture détaillée sans rien lancer', async () => {
  const api = serveur();
  render(<CandidaturesGroupe offres={[offre('a')]} postulerPartout />);
  const relire = await screen.findByRole('button', { name: 'Relire avant d’envoyer' });
  await waitFor(() => expect((screen.getByRole('button', { name: 'Postuler partout (1)' }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(relire);
  await waitFor(() => expect(screen.getAllByLabelText('Ta lettre personnalisée')).toHaveLength(1));
  expect(api.operations).not.toContain('lancer');
});

it('enchaîne les formulaires des offres sans adresse et marque chacune « postulé à la main »', async () => {
  serveur();
  const statuts: unknown[] = [];
  const ecoute = (e: Event) => statuts.push((e as CustomEvent).detail);
  window.addEventListener('kami:statut', ecoute);
  const ouvrir = vi.fn(); vi.stubGlobal('open', ouvrir);
  Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => {}) } });
  render(<CandidaturesGroupe offres={[offre('a'), { ...offre('f1'), contacts: [] }, { ...offre('f2'), contacts: [] }]} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Enchaîner les formulaires (2)' }));
  expect(screen.getByRole('heading', { name: 'Studio f1' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Copier la lettre et ouvrir le formulaire' }));
  await waitFor(() => expect(ouvrir).toHaveBeenCalledWith('https://example.org/jobs/f1', '_blank', 'noopener,noreferrer'));
  expect((navigator.clipboard.writeText as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]).toContain('Studio f1');
  fireEvent.click(screen.getByRole('button', { name: 'C’est envoyé, suivante' }));
  expect(screen.getByRole('heading', { name: 'Studio f2' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
  expect(screen.getByRole('heading', { name: 'Rafale terminée' })).toBeTruthy();
  expect(statuts).toEqual([{ id: 'f1', statut: 'postule' }]);
  window.removeEventListener('kami:statut', ecoute);
});

it('retrouve et compte les candidatures du journal serveur même si la file est vide', async () => {
  const statuts: unknown[] = [];
  const ecoute = (e: Event) => statuts.push((e as CustomEvent).detail);
  window.addEventListener('kami:statut', ecoute);
  const api = serveur({
    dossiers: [],
    historique: [{ id: 'hist-1', offre: 'a', to: 'a@example.org', titre: '', entreprise: '', t: 1700000000, etat: 'accepte', source: 'individuelle' }],
  } as Partial<TestFile> & { historique?: unknown[] });
  render(<CandidaturesGroupe offres={[offre('a'), offre('b')]} />);
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Candidatures retrouvées (1)' })).toBeTruthy());
  expect(api.operations).toContain('etat');
  const bloc = screen.getByText('acceptées par le transport').closest('span');
  expect(bloc?.textContent).toContain('1');
  expect(screen.getByText('Studio a')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Postuler partout (1)' })).toBeTruthy();
  expect(statuts).toEqual([{ ids: ['a'], statut: 'postule' }]);
  window.removeEventListener('kami:statut', ecoute);
});
