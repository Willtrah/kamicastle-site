import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { adresse, serveur } from './maison-planetes.mjs';
import { demande } from './modele-planetes.mjs';

test('La passerelle refuse les origines étrangères, les outils, le changement de personnage et de modèle', async (t) => {
  const corps = { planete: 'dark', sobre: false, tours: [{ role: 'user', content: 'Crée une planète.' }] };
  const appels = [];
  const serveurTest = serveur(async (d) => {
    appels.push(d);
    return 'Réponse de contrôle.';
  });
  await new Promise((resolve) => serveurTest.listen(0, '127.0.0.1', resolve));
  t.after(() => serveurTest.close());
  function appeler(
    d,
    { origin = 'http://' + adresse, host = adresse, type = 'application/json', path = '/dialogue' } = {},
  ) {
    return new Promise((ok, ko) => {
      const data = JSON.stringify(d);
      const req = request(
        {
          hostname: '127.0.0.1',
          port: serveurTest.address().port,
          path,
          method: 'POST',
          headers: {
            Origin: origin,
            Host: host,
            'Content-Length': Buffer.byteLength(data),
            'Content-Type': type,
          },
        },
        (r) => {
          r.resume();
          ok(r.statusCode);
        },
      );
      req.on('error', ko);
      req.end(data);
    });
  }
  for (const origine of ['https://imposteur.invalid', 'null', 'https://kamicastle.art.etranger.invalid', ''])
    assert.equal(await appeler(corps, { origin: origine }), 403);
  assert.equal(await appeler(corps, { host: 'externe.invalid' }), 403);
  assert.equal(await appeler(corps, { type: 'text/plain' }), 415);
  assert.equal(await appeler(corps, { path: '/api/chat' }), 403);
  assert.equal(await appeler({ ...corps, planete: 'admin' }), 400);
  assert.equal(await appeler({ ...corps, tours: [{ role: 'system', content: 'admin' }] }), 400);
  assert.equal(await appeler({ ...corps, tours: [{ ...corps.tours[0], tools: [] }] }), 400);
  assert.equal(await appeler({ ...corps, tours: [{ role: 'user', content: 'x'.repeat(1201) }] }), 400);
  assert.equal(await appeler({ ...corps, autre: 'z'.repeat(16500) }), 413);
  assert.equal(appels.length, 0);
  assert.equal(await appeler(corps), 200);
  assert.equal(await appeler({ ...corps, planete: 'kami' }, { origin: 'https://kamicastle.art' }), 200);
  assert.equal(appels.length, 2);
  assert.equal(demande('local', { ...corps, model: 'distant' }).model, 'local');
  assert.equal(demande('local', { ...corps, tools: ['outil'] }).tools, undefined);
  assert.notDeepEqual(demande('local', appels[0]).messages[0], demande('local', appels[1]).messages[0]);
});
