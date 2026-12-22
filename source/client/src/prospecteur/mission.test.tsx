// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import fichier from '../../public/data/offres.json';
import { VeilleLigne } from '../components/VeilleLigne';
import { useVeille } from '../useVeille';
import { demanderRafraichissement } from '../veille';
import type { Offre } from '../../../shared/types';

const offres = fichier.offres.slice(0, 2) as unknown as Offre[];
const source = { id: 'public', nom: 'Test public', statut: 'ok', acces: 'page_publique',
  couverture: '', derniereVerification: null, nbOffres: 1, message: '', prerequis: [] };
const releve = (n: number) => ({
  ok: true, maj: '2026-12-20T14:0'+n+':00Z', ageSec: 1,
  offres: { ...fichier, offres: offres.slice(0,n) },
  sources: { version: 1, origine: 'reelle', genereLe: '2026-12-20T14:00:00Z',
    sources: [source, {...source, id:'indispo', nom:'Test absent', statut:'erreur', nbOffres:0}] }
});
const reponse = (json: unknown) => ({ ok: true, json: async () => json });
function Page() {
  const [catalogue, charger] = useState<Offre[]>([]);
  const veille = useVeille(e => charger(e.offres.offres));
  return <VeilleLigne catalogue={catalogue} {...veille}/>;
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('veille manuelle, double toucher, lecture partielle, lien actif et consultation du journal', async () => {
  location.hash = '#offres';
  vi.useFakeTimers();
  const retour = vi.fn();
  window.addEventListener('kami:ninja-retour', retour, { once: true });
  const api = vi.fn()
    .mockResolvedValueOnce(reponse(releve(1)))
    .mockResolvedValueOnce(reponse({ok:true,demarre:true}))
    .mockResolvedValueOnce(reponse(releve(2)))
    .mockResolvedValueOnce(reponse({ok:true,demarre:false,raison:'frais'}));
  vi.stubGlobal('fetch',api);
  await act(async () => { render(<Page />); });
  const bouton = screen.getByRole('button',{name:'Envoyer le Ninja en mission'});
  await act(async () => { fireEvent.click(bouton); fireEvent.click(bouton); });
  expect(api).toHaveBeenCalledTimes(2);
  expect(api.mock.calls[1]![0]).toContain('rafraichir&force=1');
  expect(bouton.hasAttribute('disabled')).toBe(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(6100); });
  expect(retour).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/1 nouvelle.*1 déjà connue/)).toBeTruthy();
  expect(screen.getByText(/Lectures réussies · Test public/)).toBeTruthy();
  expect(screen.getByText(/Test absent en échec/)).toBeTruthy();
  expect(document.querySelector('a[href="#offre/'+encodeURIComponent(offres[1]!.id)+'"]')).toBeTruthy();
  await act(async () => { fireEvent.click(bouton); });
  expect(screen.getByText(/Aucune nouvelle mission lancée/)).toBeTruthy();
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'1'}});
  expect(screen.getByText(/1 nouvelle.*1 déjà connue/)).toBeTruthy();
  expect(api).toHaveBeenCalledTimes(4);
});
it('une réponse non confirmée ne vaut ni collecte ni veille fraîche',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(reponse({ ok: false, demarre:true })));
  expect(await demanderRafraichissement(true)).toBe('indisponible');
});
