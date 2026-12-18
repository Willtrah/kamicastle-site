import type { Demande, Generer } from '../../../shared/renaissance/dialogue-planetes';

export const surLePC = location.origin === 'http://127.0.0.1:4147';
async function appel(parametres: Demande | { etat: true }, signal: AbortSignal) {
  const reponse = await fetch('http://127.0.0.1:4147/dialogue', {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parametres),
    signal,
  });
  if (!reponse.ok) throw Error('ModÃ¨le du PC indisponible');
  return reponse.json();
}
export async function verifierPC(signal: AbortSignal) {
  const r = await appel({ etat: true }, signal);
  if (typeof r?.model !== 'string' || !/^[-a-z0-9:.]{1,48}$/i.test(r.model)) throw Error('ModÃ¨le inconnu');
  return r.model as string;
}
export const genererPC: Generer = async (d, signal) => {
  const r = await appel(d, signal);
  if (typeof r?.texte !== 'string') throw Error('RÃ©ponse vide');
  return r.texte;
};

export const parisDisponible = location.origin === 'https://kamicastle.art';
export const paris = 'Paris Â· Gemma 4 26B';
export const genererParis: Generer = async (d, signal) => {
  if (!parisDisponible) throw Error('Paris indisponible');
  const r = await fetch('/planete/paris.php', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Kami-Paris': '1' },
    body: JSON.stringify(d),
    signal,
  });
  if (!r.ok) throw Error('Paris indisponible');
  const data = await r.json();
  if (typeof data.texte !== 'string') throw Error('RÃ©ponse vide');
  return data.texte;
};
