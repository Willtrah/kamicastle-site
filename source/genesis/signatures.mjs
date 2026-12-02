import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import { estId } from './coffre.mjs';

const corps = id => Buffer.from('kami-genesis/attestation/1\0' + id, 'utf8');
export const empreinteCle = publique => createHash('sha256').update(Buffer.from(publique,'base64url')).digest('hex');
export async function creerCle(c) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  await c.garderCle(privateKey.export({format:'der',type:'pkcs8'}));
  return { empreintePublique: empreinteCle(publicKey.export({format:'jwk'}).x) };
}
export async function signer(c, objet) {
  await c.lire(objet);
  const cle = createPrivateKey({key:await c.ouvrirCle(),format:'der',type:'pkcs8'});
  const publique = createPublicKey(cle).export({format:'jwk'}).x;
  const signature = sign(null,corps(objet),cle).toString('base64url');
  return c.mettre({v:1,type:'attestation',objet,publique,signature});
}
export function signatureValide(a) {
  if (!estId(a.objet) || typeof a.publique!=='string' || typeof a.signature!=='string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(a.publique) || !/^[A-Za-z0-9_-]{86}$/.test(a.signature)) return false;
  try {
    const sig = Buffer.from(a.signature,'base64url');
    if(sig.toString('base64url')!==a.signature || Buffer.from(a.publique,'base64url').toString('base64url')!==a.publique) return false;
    const cle = createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:a.publique}});
    return verify(null,corps(a.objet),cle,sig);
  } catch { return false; }
}
export async function controler(c, id, attendue) {
  const a=await c.lire(id);
  if (a.type!=='attestation' || !signatureValide(a)) throw Error('Attestation invalide.');
  await c.lire(a.objet);
  const empreintePublique=empreinteCle(a.publique);
  if (attendue!==undefined && attendue!==empreintePublique) throw Error('Cette clé diffère de celle attendue.');
  return {objet:a.objet, empreintePublique, cleAttendueConfirmee:attendue===undefined ? null : true};
}
