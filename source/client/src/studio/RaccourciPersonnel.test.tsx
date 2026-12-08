// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RaccourciPersonnel } from './RaccourciPersonnel';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function saisir(adresse: string) {
  fireEvent.click(screen.getByText('Raccourci personnel'));
  const champ = screen.getByLabelText('Adresse du site');
  fireEvent.change(champ, { target: { value: adresse } });
  fireEvent.submit(champ.closest('form')!);
}

describe('Raccourci personnel', () => {
  it('ne propose aucun lien par défaut, puis conserve et retire la destination sur cet appareil', () => {
    const vue = render(<RaccourciPersonnel />);
    expect(screen.queryByRole('link')).toBeNull();
    saisir('https://example.org/');
    const lien = screen.getByRole('link', { name: 'Ouvrir mon site' });
    expect(lien.getAttribute('href')).toBe('https://example.org/');
    expect(lien.getAttribute('target')).toBe('_blank');
    expect(lien.getAttribute('rel')).toBe('noopener noreferrer');
    vue.unmount();
    render(<RaccourciPersonnel />);
    expect(screen.getByRole('link')).toBeTruthy();
    fireEvent.click(screen.getByText('Raccourci personnel'));
    fireEvent.click(screen.getByText('Retirer'));
    expect(screen.queryByRole('link')).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it.each(['javascript:alert(1)', 'http://example.org/', 'https://u:p@example.org/', 'https://example.org/?token=essai'])(
    'ne stocke pas une destination invalide : %s', adresse => {
      render(<RaccourciPersonnel />);
      saisir(adresse);
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.getByRole('status').textContent).toContain('HTTPS');
      expect(localStorage.length).toBe(0);
    },
  );
});
