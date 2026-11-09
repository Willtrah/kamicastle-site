import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { creerImage, debutDessin, dessinAuTemps, dureeFilm, exporterExposition, lireProjet } from './tableModel';

describe('Projets et temps d’exposition', () => {
  it('rouvre les projets v1 sans perdre les dessins et leur donne une image de durée', () => {
    const ancien = { v: 1, titre: 'Ancien film', ips: 24, date: '', images: [{ id: 'pose', traits: [] }] };
    const lu = lireProjet(JSON.stringify(ancien));
    assert.equal(lu?.v, 2); assert.equal(lu?.titre, 'Ancien film');
    assert.deepEqual(lu?.images, [{ id: 'pose', traits: [], exposition: 1 }]);
  });
  it('transfère les traits, la pression et le timing sans dépendre du stockage local', () => {
    const image = creerImage([{ outil: 'stylo', couleur: '#123456', taille: 4, points: [{ x: 12, y: 30, p: .5 }] }], 12);
    const projet = { v: 2, titre: 'Pose tenue', ips: 24, date: '2026-11-09', images: [image] };
    assert.deepEqual(lireProjet(JSON.stringify(projet)), projet);
  });
  it('respecte les frontières des poses tenues en lecture et dans la feuille d’exposition', () => {
    const poses = [creerImage([], 12), creerImage([], 2), creerImage([], 10)];
    assert.equal(dureeFilm(poses), 24); assert.equal(debutDessin(poses, 1), 12);
    assert.deepEqual([0, 11, 12, 13, 14, 23].map(t => dessinAuTemps(poses, t)), [0, 0, 1, 1, 2, 2]);
    assert.equal(dureeFilm(poses) / 24, 1);
    assert.match(exporterExposition(poses, 24), /1;1;12;12;24\r\n2;13;14;2;24\r\n3;15;24;10;24$/);
  });
  it('refuse les fichiers non conformes plutôt que charger des poses ou durées invalides', () => {
    const image = creerImage();
    const projet = { v: 2, titre: 'Test', ips: 24, date: '', images: [image] };
    for (const exposition of [0, -1, 1.5, 241, null, '12']) {
      assert.equal(lireProjet(JSON.stringify({ ...projet, images: [{ ...image, exposition }] })), null);
    }
    assert.equal(lireProjet(JSON.stringify({ ...projet, images: [image, image] })), null);
    assert.equal(lireProjet(JSON.stringify({ ...projet, v: 99 })), null);
    assert.equal(lireProjet('pas du JSON'), null);
  });
});
