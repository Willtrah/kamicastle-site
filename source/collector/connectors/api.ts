import { z } from 'zod';
import type { Connecteur, ContexteCollecte, ResultatSource } from './types';
import { normaliserSource } from './normaliser-offre';
import { detecterContrat,extraireContacts } from '../scoring/extraire';
import type { SourceEtat, Offre } from '../../shared/types';
const MOTS=['animation cut out','layout posing','video mapping'];
const FT_CODES_ROME=['L1510','E1205','E1104','L1509','L1504'];
const FT_MOTS=['animateur 2D','animateur cut-out','layout artist','layout posing','storyboard','illustrateur','character designer','motion designer','video mapping','Toon Boom Harmony','TVPaint','After Effects'];
const FT_PAGE_TAILLE=150;
const FT_MAX_PAGES=5;
export const FT_OAUTH_URL='https://authentification-partenaire.francetravail.io/connexion/oauth2/access_token?realm=%2Fpartenaire';
export const ftAnnonce=z.object({id:z.string(),intitule:z.string(),description:z.string().default(''),dateCreation:z.string().optional(),lieuTravail:z.object({libelle:z.string().optional()}).optional(),entreprise:z.object({nom:z.string().optional()}).optional(),typeContrat:z.string().optional(),typeContratLibelle:z.string().optional(),origineOffre:z.object({urlOrigine:z.string().optional()}).optional(),contact:z.object({nom:z.string().optional(),courriel:z.string().optional(),telephone:z.string().optional()}).optional()});
export function convertirFT(brut:unknown, maintenant:string):Offre {
  const a=ftAnnonce.parse(brut);
  const contacts=extraireContacts(`${a.contact?.courriel??''}\n${a.contact?.telephone??''}`);
  if(a.contact?.nom)contacts.push({type:'nom',valeur:a.contact.nom});
  return normaliserSource({id:a.id,sourceId:'france-travail',sourceNom:'France Travail',titre:a.intitule,entreprise:a.entreprise?.nom??'',texte:a.description,lieuTexte:a.lieuTravail?.libelle??'France',url:a.origineOffre?.urlOrigine??`https://candidat.francetravail.fr/offres/recherche/detail/${encodeURIComponent(a.id)}`,datePublication:a.dateCreation??null,contrat:detecterContrat(a.typeContratLibelle??a.typeContrat??''),contacts,codePays:'FR'},maintenant);
}
export const adzunaAnnonce=z.object({id:z.string(),title:z.string(),description:z.string(),redirect_url:z.string(),created:z.string().optional(),company:z.object({display_name:z.string().optional()}).optional(),location:z.object({display_name:z.string().optional()}).optional(),contract_type:z.string().optional()});
export function convertirAdzuna(brut:unknown, maintenant:string, codePays='FR'):Offre {
  const a=adzunaAnnonce.parse(brut);
  return normaliserSource({id:a.id,sourceId:'adzuna',sourceNom:'Adzuna',titre:a.title,entreprise:a.company?.display_name??'',texte:a.description,url:a.redirect_url,lieuTexte:a.location?.display_name??'',datePublication:a.created??null,codePays,contrat:detecterContrat(a.contract_type==='permanent'?'CDI':a.contract_type==='contract'?'Contrat non précisé':''),contactsNote:'Description Adzuna potentiellement tronquée. Consulter la source pour les contacts et exigences complètes.'},maintenant);
}
const etat=(id:string,nom:string):SourceEtat=>({id,nom,acces:'api',couverture:'France (extension Europe à configurer après vérification)',statut:'non_configuree',derniereVerification:null,nbOffres:0,message:'Connecteur préparé, identifiants absents ou non chargés.',prerequis:['Identifiants dans .env','Test API réel avant toute déclaration de fonctionnement']});
export const franceTravail:Connecteur={id:'france-travail',async collecter(ctx:ContexteCollecte):Promise<ResultatSource>{
  const e=etat('france-travail','France Travail'),s=ctx.secrets;
  if(!s.FRANCE_TRAVAIL_CLIENT_ID||!s.FRANCE_TRAVAIL_CLIENT_SECRET)return{offres:[],etat:e};
  const obtenirJeton=async()=>z.object({access_token:z.string().min(1),expires_in:z.number().optional()}).parse(await ctx.requete(FT_OAUTH_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials',client_id:s.FRANCE_TRAVAIL_CLIENT_ID!,client_secret:s.FRANCE_TRAVAIL_CLIENT_SECRET!,scope:'api_offresdemploiv2 o2dsoffre'})}));
  let token=await obtenirJeton();
  let expireLe=Date.now()+(token.expires_in??1500)*1000;
  const offres:Offre[]=[],vus=new Set<string>();
  const requetes:[string,string][]=[...FT_CODES_ROME.map(c=>['codeROME',c] as [string,string]),...FT_MOTS.map(m=>['motsCles',m] as [string,string])];
  for(const [param,val] of requetes){
    for(let page=0;page<FT_MAX_PAGES;page++){
      if(Date.now()>=expireLe-60_000){token=await obtenirJeton();expireLe=Date.now()+(token.expires_in??1500)*1000;}
      const debut=page*FT_PAGE_TAILLE,fin=debut+FT_PAGE_TAILLE-1;
      const u=new URL('https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search');
      u.searchParams.set(param,val);u.searchParams.set('range',`${debut}-${fin}`);u.searchParams.set('publieeDepuis','31');
      const brut=await ctx.requete(u.toString(),{headers:{Authorization:`Bearer ${token.access_token}`}});
      const annonces=brut===null?[]:z.object({resultats:z.array(ftAnnonce)}).parse(brut).resultats;
      for(const a of annonces){if(!vus.has(a.id)){vus.add(a.id);offres.push(convertirFT(a,ctx.maintenant));}}
      if(annonces.length<FT_PAGE_TAILLE)break;
    }
  }
  return{offres,etat:{...e,statut:'ok',derniereVerification:ctx.maintenant,nbOffres:offres.length,message:'Lecture API réussie (ROME + mots-clés, pagination range et dédoublonnage par ID). Aucun envoi.',prerequis:[]}};
}};
export const adzuna:Connecteur={id:'adzuna',async collecter(ctx){
  const e=etat('adzuna','Adzuna'),s=ctx.secrets;if(!s.ADZUNA_APP_ID||!s.ADZUNA_APP_KEY)return{offres:[],etat:e};
  const offres:Offre[]=[];
  for(const mots of MOTS){const u=new URL('https://api.adzuna.com/v1/api/jobs/fr/search/1');u.searchParams.set('app_id',s.ADZUNA_APP_ID);u.searchParams.set('app_key',s.ADZUNA_APP_KEY);u.searchParams.set('what',mots);u.searchParams.set('results_per_page','50');const r=z.object({results:z.array(adzunaAnnonce)}).parse(await ctx.requete(u.toString()));for(const a of r.results)offres.push(convertirAdzuna(a,ctx.maintenant));}
  return{offres,etat:{...e,statut:'ok',derniereVerification:ctx.maintenant,nbOffres:offres.length,message:'Lecture API France réussie, première page de 50 résultats par recherche. Description partielle ; vérifier l’origine.',prerequis:[]}};
}};
