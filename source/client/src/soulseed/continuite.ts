import { CATALOGUES, lienDate, CONSERVATION, LIMITE, MOTIFS, PHASES, Coeur, coeurReel, type Trace } from './coeur';
import { LIENS } from './registre';
import { sontExtremites } from './parcours';
const CLE='kami-soulseed-onglet-v1';
const identifiant=(v:unknown):v is string=>typeof v==='string' && /^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(v);
type Support=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
interface Etat { conserve:boolean; avis:string }
function decoder(brut:string,maintenant:number) {
  if(brut.length>24000) throw Error('Taille');
  const paquet=JSON.parse(brut);
  if(paquet?.version!==1 || paquet.accord!==true || !Array.isArray(paquet.traces) || paquet.traces.length>LIMITE) throw Error('Enveloppe');
  const traces:Trace[]=[]; let repare=false;
  const dernieres=new Map<string,Trace>();
  for(const t of paquet.traces) {
    if(!t || !identifiant(t.op) || typeof t.lien!=='string' || !Object.hasOwn(LIENS,t.lien) || !PHASES.includes(t.phase) ||
      !Number.isSafeInteger(t.date) || t.date<0 || t.date>maintenant ||
      (t.motif!==undefined && !MOTIFS.includes(t.motif)) ||
      (t.nombre!==undefined && (!Number.isSafeInteger(t.nombre)||t.nombre<0||t.phase!=='resolution')) ||
      (t.precedente!==undefined && (!identifiant(t.precedente)||t.precedente===t.op)) ||
      (t.publication!==undefined && (!Number.isSafeInteger(t.publication) || t.publication<0 || t.publication>8.64e15 || !lienDate(t.lien))) ||
      (t.catalogue!==undefined && (t.lien!=='filtre'||t.phase!=='resolution'||!CATALOGUES.includes(t.catalogue))) ||
      (t.lecture!==undefined && (t.lien!=='filtre'||t.phase!=='resolution'||!identifiant(t.lecture)||t.lecture===t.op||!t.catalogue||t.catalogue==='imports')) ||
      (t.extremites!==undefined && (t.lien!=='chemin' || !sontExtremites(t.extremites))) ||
      Object.keys(t).some(k=>!['op','lien','phase','date','nombre','motif','precedente','publication','catalogue','extremites','lecture'].includes(k))) { repare=true;continue; }
    if(maintenant-t.date>=CONSERVATION)continue;
    const avant=dernieres.get(t.op);
    if(avant && (avant.lien!==t.lien || avant.date>t.date || (avant.phase!=='debut'&&avant.phase!=='circulation') || t.phase==='debut' || avant.phase===t.phase)) {repare=true;continue;}
    traces.push(t);dernieres.set(t.op,t);
  }
  return {traces,repare};
}
export function ouvrirContinuite(coeur:Coeur, stock:()=>Support, heure=Date.now) {
  let etat:Etat={conserve:false,avis:''}; const abonnes=new Set<()=>void>();
  let timer:ReturnType<typeof setTimeout>|undefined;
  const annoncer=(conserve:boolean,avis:string)=>{etat={conserve,avis};abonnes.forEach(f=>f());};
  const retirer=()=>{try{stock().removeItem(CLE);return true;}catch{return false;}};
  function sauver() {
    if(!etat.conserve)return;
    try {
      const traces=coeur.lire().traces.filter(t=>heure()-t.date<CONSERVATION).map(({relue,...t})=>t);
      stock().setItem(CLE,JSON.stringify({version:1,accord:true,traces}));
    } catch {
      const retire=retirer();
      annoncer(false,retire?'Sauvegarde indisponible. Le journal continue en mémoire.':'Stockage bloqué. Une copie antérieure peut subsister dans cet onglet.');
    }
  }
  function planifier() {
    clearTimeout(timer);
    const dates=coeur.lire().traces.map(t=>t.date);
    if(dates.length) timer=setTimeout(()=>coeur.perimer(),Math.max(1,Math.min(...dates)+CONSERVATION-heure()+1));
  }
  if(coeur.lire().mode==='reel') {
    try {
      const brut=stock().getItem(CLE);
      if(brut!==null) {
        try {
          const {traces,repare}=decoder(brut,heure());coeur.reprendre(traces);
          annoncer(true,repare?'Journal récupéré. Entrées invalides écartées.':'Journal de cet onglet restauré.');sauver();
        } catch { annoncer(false,retirer()?'Copie illisible écartée. Le journal repart en mémoire.':'Copie illisible. Suppression bloquée par le navigateur.'); }
      }
    } catch { annoncer(false,'Stockage de session inaccessible. Le journal fonctionne en mémoire.'); }
  }
  const desabonner=coeur.ecouter(()=>{sauver();planifier();});
  planifier();
  return {
    lire:()=>etat,
    ecouter:(f:()=>void)=>{abonnes.add(f);return ()=>{abonnes.delete(f);};},
    autoriser:(oui:boolean)=>{
      if(coeur.lire().mode!=='reel')return;
      if(oui){annoncer(true,'Reprise activée pour cet onglet.');sauver();}
      else annoncer(false,retirer()?'Copie de session effacée.':'Suppression bloquée. Vérifier les données du navigateur.');
    },
    effacer:()=>{coeur.effacer();if(etat.conserve)sauver();else if(!retirer())annoncer(false,'Historique vidé en mémoire. Suppression de la copie indisponible.');},
    fermer:()=>{clearTimeout(timer);desabonner();abonnes.clear();},
  };
}
export const continuite=ouvrirContinuite(coeurReel,()=>window.sessionStorage);
