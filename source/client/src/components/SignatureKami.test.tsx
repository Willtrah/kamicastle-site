// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { SignatureKami } from './SignatureKami';

afterEach(cleanup);

describe('SignatureKami', () => {
  it('affiche le SVG avec les pièces de papier K-A-M-I et l’origami d’hirondelle', () => {
    const { container } = render(<SignatureKami poseCle={false} animation={false} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-label')).toBe('Kami');

    // Présence des lettres découpées
    expect(container.querySelector('.signature-kami__k')).toBeTruthy();
    expect(container.querySelector('.signature-kami__a')).toBeTruthy();
    expect(container.querySelector('.signature-kami__m')).toBeTruthy();
    expect(container.querySelector('.signature-kami__i')).toBeTruthy();

    // Présence de l'origami d'hirondelle
    expect(container.querySelector('.signature-kami__hirondelle')).toBeTruthy();
    expect(container.querySelector('.signature-kami__origami-aile')).toBeTruthy();
  });

  it('applique la classe signature-kami--cle lorsque poseCle est vrai', () => {
    const { container } = render(<SignatureKami poseCle={true} animation={false} />);
    const span = container.querySelector('.signature-kami');
    expect(span?.classList.contains('signature-kami--cle')).toBe(true);
    expect(span?.classList.contains('signature-kami--attente')).toBe(false);
  });

  it('applique la classe signature-kami--attente lorsque poseCle est faux', () => {
    const { container } = render(<SignatureKami poseCle={false} animation={false} />);
    const span = container.querySelector('.signature-kami');
    expect(span?.classList.contains('signature-kami--attente')).toBe(true);
    expect(span?.classList.contains('signature-kami--cle')).toBe(false);
  });
});
