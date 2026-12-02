import type { RequeteJson } from './types';
const AUTORISES=new Set(['authentification-partenaire.francetravail.io','entreprise.francetravail.fr','api.francetravail.io','api.adzuna.com','api.lever.co','api.eu.lever.co','boards-api.greenhouse.io']);
/** Aucun navigateur, cookie ou endpoint d'envoi ; OAuth FT est l'unique POST. */
export function creerRequete(delai=1200):RequeteJson {
  let precedent=0;
  return async(url,init={})=>{
    const u=new URL(url), methode=init.method??'GET';
    const auth=(u.hostname==='authentification-partenaire.francetravail.io'||u.hostname==='entreprise.francetravail.fr')&&u.pathname==='/connexion/oauth2/access_token';
    if(u.protocol!=='https:'||u.username||u.password||u.port||!AUTORISES.has(u.hostname)||(methode!=='GET'&&!(auth&&methode==='POST')))throw new Error('Destination ou méthode non autorisée.');
    if((u.hostname.includes('lever.co')&&!/^\/v0\/postings\/[a-z0-9_-]+\/?$/i.test(u.pathname))||(u.hostname==='boards-api.greenhouse.io'&&!/^\/v1\/boards\/[a-z0-9_-]+\/jobs$/i.test(u.pathname)))throw new Error('Lecture du flux public uniquement.');
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,precedent+delai-Date.now())));precedent=Date.now();
    try {
      const r=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json','User-Agent':'KamiJobWatch/0.1 (local personal job monitoring)',...init.headers}});
      if(!r.ok)throw new Error(`HTTP ${r.status}`);
      if(r.status===204)return null;
      const texte=await r.text();if(texte.length>5_000_000)throw new Error('Réponse trop volumineuse');return JSON.parse(texte) as unknown;
    } catch(e) { // Ne jamais recopier l'URL Adzuna, un token ni le corps d'une réponse.
      const m=e instanceof Error&&/^HTTP \d+$/.test(e.message)?e.message:'Erreur réseau ou réponse JSON invalide';throw new Error(m);
    }
  };
}
