// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import ReferenceAnnotee from './ReferenceAnnotee';
import type { RepereTravail } from './dossierTravail';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('place un repère dans le rectangle réel de l’image et permet de le déplacer au clavier', () => {
  function Cadre() { const [p, setP] = useState<RepereTravail[]>([]); return <><ReferenceAnnotee reference={{ id: 'a'.repeat(64), data: '/9j/AA==' }} reperes={p} disabled={false} onChange={setP} /><output aria-label="coordonnées">{JSON.stringify(p.map(x => [x.x, x.y]))}</output></>; }
  render(<Cadre />);
  vi.spyOn(screen.getByAltText('Référence de travail à annoter'), 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50, width: 200, height: 100, right: 300, bottom: 150, x: 100, y: 50, toJSON: () => ({}) });
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter un repère sur la référence' }), { detail: 1, clientX: 150, clientY: 75 });
  expect(screen.getByLabelText('coordonnées').textContent).toBe('[[0.25,0.25]]');
  expect(document.querySelector<HTMLElement>(".reference-repere")?.style.left).toBe('50px');
  fireEvent.click(screen.getByText('Régler sa position'));
  fireEvent.change(screen.getByLabelText('Position horizontale du repère 1'), { target: { value: '80' } });
  expect(screen.getByLabelText('coordonnées').textContent).toBe('[[0.8,0.25]]');
  fireEvent.click(screen.getByRole('button', { name: 'Retirer le repère 1' }));
  expect(screen.getByLabelText('coordonnées').textContent).toBe('[]');
});
