import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { conserverDossier, contexteRecent, lireDossier, lireDossiers, nouveauDossier, serialiserDossier, type EchangeTravail } from './dossierTravail';

const image = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==';
const ref = createHash('sha256').update(image).digest('hex');
const analyse = { objectif: 'Séparer les silhouettes', observations: [], etapes: [{ action: 'Écarter le bras', resultat: 'Un contour lisible' }], timing: [], controles: ['Contrôler la pose'], limites: ['Image fixe'] };
function stockage() { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; }

describe('Dossiers récupérables et contexte', () => {
  it('transfère un dossier avec ou sans image sans restaurer de consentement et préserve la sauvegarde en cas de refus', () => {
    const d = nouveauDossier(); d.question = 'Peux-tu raccourcir le mouvement ?'; d.reference = { id: ref, data: image }; d.referenceId = ref;
    const avec = lireDossier(serialiserDossier(d, true)); assert.deepEqual(avec, d);
    const sans = lireDossier(serialiserDossier(d, false)); assert.equal(sans?.reference, undefined); assert.equal(sans?.referenceId, ref); assert.equal(sans?.question, d.question);
    const hostile = lireDossier(JSON.stringify({ ...d, accord: true, enCours: true, cle: 'aucune-vraie-cle' }));
    assert.equal(Object.hasOwn(hostile!, 'accord'), false); assert.equal(Object.hasOwn(hostile!, 'cle'), false);
    const s = stockage(); conserverDossier(s, d, false); const avant = JSON.stringify(lireDossiers(s));
    assert.throws(() => conserverDossier({ ...s, setItem: () => { throw new Error('quota'); } }, { ...d, titre: 'Changé' }, false));
    assert.equal(JSON.stringify(lireDossiers(s)), avant);
    assert.equal(lireDossier(JSON.stringify({ ...d, v: 99 })), null);
    assert.equal(lireDossier(JSON.stringify({ ...d, reperes: [{ id: 'p', x: 2, y: .5, texte: '' }] })), null);
    assert.equal(lireDossier(JSON.stringify({ ...d, echanges: [{ id: 't', question: '', contexte: d.contexte, referenceId: null, reperes: [], analyse, modele: 'test', cout: -1 }] })), null);
  });
  it('borne le contexte à trois échanges sans réutiliser les conseils associés à une image absente ou différente', () => {
    const d = nouveauDossier(); d.referenceId = ref; d.reference = { id: ref, data: image };
    d.echanges = Array.from({ length: 6 }, (_, n): EchangeTravail => ({ id: 'tour-' + n, question: 'q' + n, contexte: { ...d.contexte }, referenceId: ref, reperes: [], analyse: { ...analyse, objectif: 'a'.repeat(800) }, modele: 'test', cout: .01 }));
    assert.deepEqual(contexteRecent(d).map(x => x.question), ['q3', 'q4', 'q5']);
    assert(contexteRecent(d).reduce((n, x) => n + x.question.length + x.conseil.length, 0) <= 12000);
    d.contexte.ips = 60;
    assert.match(contexteRecent(d)[0]!.conseil, /cadence=24 images\/s/);
    assert.equal(contexteRecent({ ...d, reference: undefined }).length, 0);
    assert.equal(contexteRecent({ ...d, reference: { id: 'a'.repeat(64), data: image } }).length, 0);
    assert.equal(lireDossier(JSON.stringify({ ...d, echanges: [...d.echanges, d.echanges[0]] })), null);
  });
});
