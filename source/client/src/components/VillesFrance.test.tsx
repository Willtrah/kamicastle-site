// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { VillesFrance } from './VillesFrance';

afterEach(cleanup);

const villes = [
  { ville: 'Paris', cle: 'paris', nombre: 55 },
  { ville: 'Angoulême', cle: 'angouleme', nombre: 3 },
  { ville: 'Marseille', cle: 'marseille', nombre: 7 },
  { ville: 'Lyon', cle: 'lyon', nombre: 8 },
  { ville: 'Lille', cle: 'lille', nombre: 6 },
  { ville: 'Nantes', cle: 'nantes', nombre: 4 },
  { ville: 'Avignon', cle: 'avignon', nombre: 2 },
];

it('chaque ville affiche son compte et un lien partageable vers ses annonces', () => {
  render(<VillesFrance villes={villes} sansVille={5} selection={null}/>);
  expect(screen.getByRole('heading', { name: 'Villes en France' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Paris, 55 offres — voir les annonces' }).getAttribute('href')).toBe('#offres/france/Paris');
  expect(screen.getByRole('link', { name: 'Angoulême, 3 offres — voir les annonces' }).getAttribute('href')).toBe('#offres/france/Angoul%C3%AAme');
  expect(screen.getByRole('link', { name: /5 offres en France sans ville précisée/ }).getAttribute('href')).toBe('#offres/france/sans-ville');
  expect(screen.queryByRole('link', { name: /Avignon, 2 offres/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Voir toutes/ }));
  expect(screen.getByRole('link', { name: 'Avignon, 2 offres — voir les annonces' })).toBeTruthy();
});

it('marque la ville choisie et permet de revenir à toutes les offres françaises', () => {
  render(<VillesFrance villes={villes} sansVille={0} selection="angouleme" />);
  const angouleme = screen.getByRole('link', { name: 'Angoulême, 3 offres — voir les annonces' });
  expect(angouleme.getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('link', { name: 'Toutes les offres françaises' }).getAttribute('href')).toBe('#offres/france');
});
