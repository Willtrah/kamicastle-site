// Depuis source après vite build : node scripts/preparer-joanna-mobile.mjs [entrée.glb] [sortie.glb]
// Réduction hors ligne des normales de Joanna V1.3. Les UV, le maillage, la
// couleur et les textures de matière restent strictement identiques.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { resolve } from 'node:path';

const entree = resolve(process.argv[2] ?? 'dist/joanna-v13.glb');
const sortie = resolve(process.argv[3] ?? 'dist/joanna-v13-mobile.glb');
const seuil = 5_050_000;
const tailles = new Map([
  ['joanna_v1_3_head_normal', 1024],
  ['joanna_v1_3_body_normal', 512],
]);

function lireGLB(fichier) {
  assert.equal(fichier.toString('ascii', 0, 4), 'glTF');
  assert.equal(fichier.readUInt32LE(4), 2);
  assert.equal(fichier.readUInt32LE(8), fichier.length);
  assert.equal(fichier.toString('ascii', 16, 20), 'JSON');
  const debut = 20 + fichier.readUInt32LE(12);
  const scene = JSON.parse(fichier.toString('utf8', 20, debut));
  assert.equal(fichier.readUInt32LE(debut + 4), 0x004e4942); // BIN
  const donnees = fichier.subarray(debut + 8);
  assert.equal(donnees.length, fichier.readUInt32LE(debut));
  assert.equal(scene.buffers.length, 1);
  assert.equal(scene.buffers[0].uri, undefined);
  const fin = scene.buffers[0].byteLength;
  assert.ok(donnees.length >= fin && donnees.length - fin < 4);
  const vues = scene.bufferViews.map(vue => {
    const position = vue.byteOffset ?? 0;
    assert.ok(vue.buffer === 0 && position >= 0 && position % 4 === 0);
    assert.ok(vue.byteLength > 0 && position + vue.byteLength <= fin);
    return donnees.subarray(position, position + vue.byteLength);
  });
  return { scene, vues };
}

function assembler(scene, vues) {
  const aligner = n => Math.ceil(n / 4) * 4;
  let taille = 0;
  for (const [i, vue] of vues.entries()) {
    taille = aligner(taille);
    scene.bufferViews[i].byteOffset = taille;
    scene.bufferViews[i].byteLength = vue.length;
    taille += vue.length;
  }
  scene.buffers[0].byteLength = taille;
  const json = Buffer.from(JSON.stringify(scene));
  const debut = 20 + aligner(json.length);
  const fichier = Buffer.alloc(debut + 8 + aligner(taille));
  fichier.write('glTF', 0);
  fichier.writeUInt32LE(2, 4);
  fichier.writeUInt32LE(fichier.length, 8);
  fichier.writeUInt32LE(debut - 20, 12);
  fichier.write('JSON', 16);
  json.copy(fichier, 20);
  fichier.fill(0x20, 20 + json.length, debut);
  fichier.writeUInt32LE(aligner(taille), debut);
  fichier.writeUInt32LE(0x004e4942, debut + 4);
  vues.forEach((v, i) => v.copy(fichier, debut + 8 + scene.bufferViews[i].byteOffset));
  return fichier;
}

// Filtre boîte 2 × 2 en espace tangent. Décoder les composantes signées
// avant la moyenne, sans conversion gamma, puis projeter sur la sphère unité.
async function reduire(png, taille) {
  const { data, info } = await sharp(png, { ignoreIcc: true }).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [2 * taille, 2 * taille, 3]);
  const pixels = Buffer.alloc(3 * taille * taille);
  const pas = 3 * info.width;
  function moyenne(i) {
    return (data[i] + data[i + 3] + data[i + pas] + data[i + pas + 3]) / 510 - 1;
  }
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      const i = 2 * y * pas + 6 * x;
      const nx = moyenne(i), ny = moyenne(i + 1), nz = moyenne(i + 2);
      const longueur = Math.hypot(nx, ny, nz);
      const j = 3 * (y * taille + x);
      if (longueur < 1e-6) {
        pixels.set([128, 128, 255], j);
        continue;
      }
      pixels[j] = Math.round(127.5 * (1 + nx / longueur));
      pixels[j + 1] = Math.round(127.5 * (1 + ny / longueur));
      pixels[j + 2] = Math.round(127.5 * (1 + nz / longueur));
    }
  }
  const raw = { width: taille, height: taille, channels: 3 };
  const nouveau = await sharp(pixels, { raw }).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
  const controle = await sharp(nouveau).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([controle.info.width, controle.info.height, controle.info.channels], [taille, taille, 3]);
  assert.ok(controle.data.equals(pixels), 'La compression a modifié les normales');
  return nouveau;
}

const original = await readFile(entree);
const { scene, vues } = lireGLB(original);
const normales = new Map();
for (const mat of scene.materials) {
  if (!mat.normalTexture) continue;
  const image = scene.images[scene.textures[mat.normalTexture.index].source];
  const taille = tailles.get(image.name);
  if (!taille) continue;
  assert.equal(image.mimeType, 'image/png');
  normales.set(image.bufferView, taille);
}
assert.equal(normales.size, tailles.size, 'Les deux normales de Joanna V1.3 sont requises');
const variantes = vues.slice();
for (const [i, taille] of normales) {
  variantes[i] = await reduire(vues[i], taille);
  console.log('Vue', i, '→', taille, 'px par côté,', vues[i].length, '→', variantes[i].length, 'octets');
}
const resultat = assembler(structuredClone(scene), variantes);
const relu = lireGLB(resultat);
for (const [i, vue] of relu.vues.entries()) {
  assert.ok(vue.equals(normales.has(i) ? variantes[i] : vues[i]), 'Vue altérée ' + i);
  const meta = relu.scene.bufferViews[i];
  meta.byteOffset = scene.bufferViews[i].byteOffset;
  if (normales.has(i)) meta.byteLength = scene.bufferViews[i].byteLength;
}
relu.scene.buffers[0].byteLength = scene.buffers[0].byteLength;
assert.deepEqual(relu.scene, scene, 'Métadonnées modifiées hors longueurs et positions');
console.log(vues.length - normales.size, 'vues intactes, GLB', original.length, '→', resultat.length, 'octets');
assert.ok(resultat.length < seuil, 'Budget mobile dépassé');
await writeFile(sortie, resultat, { flag: 'wx' });
assert.ok((await readFile(sortie)).equals(resultat));
