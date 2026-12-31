// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_ENTREE_EMERAUDE_MS, ouverture, traverserEmeraude } from './entree-emeraude';

vi.mock('./galerie-emeraude', () => ({ peindreGalerie: () => vi.fn() }));

describe('Entrée de la Chambre d’Émeraude', () => {
  const cadre = { x: 382, y: 112, width: 590, height: 330 };
  const repere = { x: .41, y: .7, rayon: .051 };
  const seuil = () => document.querySelector('.pc-galerie-emeraude');
  const lancer = (fixe = false) => traverserEmeraude(
    document.querySelector('a')!, document.querySelector('canvas'), null, fixe,
  );
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div class="pc-palais"><canvas></canvas><a href="#emeraude">Entrer</a></div>';
    vi.stubGlobal('matchMedia', () => new EventTarget());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, {get: () => () => ({ addColorStop: () => {} })}) as unknown as ReturnType<HTMLCanvasElement["getContext"]>,
    );
  });
  afterEach(() => {
    window.dispatchEvent(new Event('pagehide'));
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.replaceChildren();
    history.replaceState(null, '', '/');
  });
  it('suit la projection de la serrure avant de rejoindre le point de fuite plein écran', () => {
    const debut = ouverture(repere, cadre, 1280, 900, .2);
    expect(debut.x).toBeCloseTo(382 + .41 * 590);
    expect(debut.y).toBeCloseTo(112 + .7 * 330);
    const fin = ouverture(repere, cadre, 390, 844, 1);
    expect(fin.x).toBeCloseTo(195);
    expect(fin.y).toBeCloseTo(844 * .48);
    expect(fin.rayon).toBeGreaterThan(844);
  });
  it('ne monte aucune galerie si la pause ou le mouvement réduit sont activés', () => {
    lancer(true);
    expect(seuil()).toBeNull();
    expect(location.hash).toBe('#emeraude');
  });
  it('attend la première image réelle du monde, même quand son chargement se prolonge', () => {
    lancer();
    vi.advanceTimersByTime(DUREE_ENTREE_EMERAUDE_MS + 400);
    expect(location.hash).toBe('#emeraude');
    expect(seuil()).not.toBeNull();
    window.dispatchEvent(new Event('kami:genesis-frame'));
    vi.advanceTimersByTime(600);
    expect(seuil()).toBeNull();
  });
  it('libère la galerie si le navigateur revient à une autre page', () => {
    lancer();
    location.hash = 'offres';
    window.dispatchEvent(new Event('hashchange'));
    vi.advanceTimersByTime(6800);
    expect(seuil()).toBeNull();
    expect(location.hash).toBe('#offres');
  });
  it('passe sur Échap sans accumuler de traversées au double clic', () => {
    lancer(); lancer();
    expect(document.querySelectorAll('.pc-galerie-emeraude')).toHaveLength(1);
    window.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}));
    expect(location.hash).toBe('#emeraude');
    expect(seuil()).toBeNull();
  });
  it('découvre le plan de repli quand la 3D est indisponible', () => {
    lancer();
    vi.advanceTimersByTime(1300);
    document.body.insertAdjacentHTML('beforeend','<main class="genesis"><nav class="gen-plan"></nav></main>');
    vi.advanceTimersByTime(1200);
    expect(seuil()).toBeNull();
  });
  it('révèle le retour au château en cas d’échec avant le premier rendu', () => {
    lancer();
    vi.advanceTimersByTime(1300);
    document.body.insertAdjacentHTML('beforeend','<section class="seuil-kami"><div role="alert"></div></section>');
    vi.advanceTimersByTime(1200);
    expect(seuil()).toBeNull();
    expect(location.hash).toBe('#emeraude');
  });
  it('libère la galerie après le délai sans masquer le chargement en cours', () => {
    lancer();
    vi.advanceTimersByTime(1300);
    document.body.insertAdjacentHTML('beforeend','<section class="seuil-kami"><div role="status"></div></section>');
    vi.advanceTimersByTime(4800);
    expect(seuil()).not.toBeNull();
    vi.advanceTimersByTime(500);
    expect(seuil()).toBeNull();
    expect(document.querySelector('.seuil-kami [role=status]')).not.toBeNull();
  });
});
