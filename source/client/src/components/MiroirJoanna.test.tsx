// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MiroirJoanna } from './MiroirJoanna';

afterEach(cleanup);

describe('MiroirJoanna', () => {
  it('affiche le médaillon camée de Joanna', () => {
    render(<MiroirJoanna ambiance="nuit" />);
    const btn = screen.getByRole('button', { name: /Miroir des 4 Dimensions de Joanna Albert/ });
    expect(btn).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ouvre le popover des 4 dimensions au clic et affiche les incarnations', () => {
    render(<MiroirJoanna ambiance="nuit" />);
    const btn = screen.getByRole('button', { name: /Miroir des 4 Dimensions de Joanna Albert/ });
    fireEvent.click(btn);

    const dialog = screen.getByRole('dialog', { name: /Miroir des 4 Dimensions · Joanna Albert/ });
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('Original');
    expect(dialog.textContent).toContain('Genesis');
    expect(dialog.textContent).toContain('Paper');
    expect(dialog.textContent).toContain('Nexus');
    expect(dialog.textContent).toContain('Wakfu');

    // Fermeture avec Échap
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
