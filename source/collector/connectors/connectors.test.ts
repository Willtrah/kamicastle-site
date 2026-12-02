import { describe,it,expect } from 'vitest';
import { convertirFT,convertirAdzuna,franceTravail,adzuna } from './api';
import { connecteurStudio } from './studios';
import { creerRequete } from './http';
import { collecter } from '../collecter';
import { profil } from '../../shared/profil-joanna';
import { exemples } from '../../shared/exemples';
import type { Connecteur,ContexteCollecte } from './types';
const maintenant='2026-10-07T10:00:00.000Z';
const ctx:ContexteCollecte={maintenant,secrets:{},requete:async()=>{throw new Error('Aucun réseau attendu');}};
const vide={version:1 as const,origine:'reelle' as const,genereLe:maintenant,offres:[]};
describe('connecteurs préparés, tests exclusivement sur fixtures',()=>{
  it('sans clés : zéro requête et état non configuré',async()=>{
    expect((await franceTravail.collecter(ctx)).etat.statut).toBe('non_configuree');expect((await adzuna.collecter(ctx)).etat.statut).toBe('non_configuree');
  });
  it('France Travail : contacts structurés effectivement publiés',()=>{
    const o=convertirFT({id:'TEST',intitule:'Animation cut-out',description:'Harmony demandé.',lieuTravail:{libelle:'Roubaix'},contact:{nom:'Recruteur publié',courriel:'qa@example.invalid'}},maintenant);
    expect(o.lieu.codePays).toBe('FR');expect(o.datePublication).toBeNull();expect(o.contacts).toEqual(expect.arrayContaining([{type:'email',valeur:'qa@example.invalid'},{type:'nom',valeur:'Recruteur publié'}]));
  });
  it('Adzuna : description tronquée signalée, jamais enrichie par invention',()=>{
    const o=convertirAdzuna({id:'test',title:'Video mapping',description:'<p>After Effects &amp; motion design</p>',redirect_url:'https://example.invalid/jobs/test',location:{display_name:'Lyon'}},maintenant);
    expect(o.description).toBe('After Effects & motion design');expect(o.contacts).toEqual([]);expect(o.contactsNote).toContain('tronquée');
  });
  it('Lever EU : uniquement GET du flux configuré et pas de date créée inventée',async()=>{
    const urls:string[]=[];
    const c=connecteurStudio({nom:'Studio QA',ats:'lever',slug:'studio-qa',region:'eu',urlCarriereOfficielle:'https://studio.invalid/carrieres',verificationManuelleLe:'2026-10-07',codePays:'BE'});
    const r=await c.collecter({...ctx,requete:async u=>{urls.push(u);return [{id:'QA',text:'Layout posing artist',hostedUrl:'https://jobs.eu.lever.co/studio-qa/QA',descriptionPlain:'Harmony. Contact qa@example.invalid.',categories:{location:'Bruxelles'},workplaceType:'hybrid'}];}});
    expect(urls).toEqual(['https://api.eu.lever.co/v0/postings/studio-qa?mode=json&limit=100']);expect(r.offres[0]!.datePublication).toBeNull();expect(r.offres[0]!.teletravail).toBe('hybride');
  });
  it('Greenhouse : updated_at n’est pas une date de publication',async()=>{
    const c=connecteurStudio({nom:'Studio QA',ats:'greenhouse',slug:'studio-qa',region:'global',urlCarriereOfficielle:'https://studio.invalid/carrieres',verificationManuelleLe:'2026-10-07',codePays:'FR'});
    const r=await c.collecter({...ctx,requete:async()=>({jobs:[{id:1,title:'Animation cut-out',absolute_url:'https://studio.invalid/jobs/1',content:'<p>Harmony</p>',location:{name:'Paris'},updated_at:maintenant}]})});
    expect(r.offres[0]!.datePublication).toBeNull();
  });
  it('HTTP refuse réseaux non autorisés et tout endpoint de candidature',async()=>{
    const r=creerRequete(0);
    await expect(r('https://www.linkedin.com/jobs')).rejects.toThrow('non autorisée');
    await expect(r('https://api.lever.co/v0/postings/studio/QA',{method:'POST'})).rejects.toThrow('non autorisée');
    await expect(r('https://api.lever.co/v0/postings/studio/QA')).rejects.toThrow('flux public');
    await expect(r('http://api.adzuna.com/')).rejects.toThrow('non autorisée');
  });
  it('une source en erreur préserve les offres déjà connues et signale l’échec sans secret',async()=>{
    const ancienne=convertirFT({id:'OLD',intitule:'Animation cut-out',description:'Harmony'},'2026-10-01T00:00:00Z');
    const c:Connecteur={id:'france-travail',collecter:async()=>{throw new Error('token=SECRET_NE_PAS_AFFICHER');}};
    const r=await collecter([c],ctx,profil,{...vide,offres:[ancienne]});expect(r.offres.offres).toHaveLength(1);expect(r.sources.sources[0]!.statut).toBe('erreur');expect(JSON.stringify(r)).not.toContain('SECRET_NE_PAS_AFFICHER');
  });
  it('première découverte stable, renouvellement du texte et provenance fusionnée',async()=>{
    const ancienne=convertirFT({id:'OLD',intitule:'Animation cut-out',description:'Harmony'},'2026-10-01T00:00:00Z');
    const nouvelle={...ancienne,description:'Harmony et acting',dateCollecte:maintenant,sources:ancienne.sources.map(s=>({...s,vuLe:maintenant}))};
    const c:Connecteur={id:'france-travail',collecter:async()=>({offres:[nouvelle],etat:{id:'france-travail',nom:'France Travail',acces:'api',couverture:'France',statut:'ok',derniereVerification:maintenant,nbOffres:1,message:'Test fixture',prerequis:[]}})};
    const r=await collecter([c],ctx,profil,{...vide,offres:[ancienne]});expect(r.offres.offres).toHaveLength(1);expect(r.offres.offres[0]!.dateCollecte).toBe(ancienne.dateCollecte);expect(r.offres.offres[0]!.description).toBe('Harmony et acting');
  });
  it('un fichier d’exemples ne peut pas être promu en réel',async()=>{await expect(collecter([],ctx,profil,exemples)).rejects.toThrow('EXEMPLE');});
  it('un schéma API inattendu n’est jamais marqué comme succès vide',async()=>{
    const r=await collecter([franceTravail],{...ctx,secrets:{FRANCE_TRAVAIL_CLIENT_ID:'TEST',FRANCE_TRAVAIL_CLIENT_SECRET:'FAUX_SECRET'},requete:async u=>u.includes('access_token')?{access_token:'FAUX_TOKEN'}:{autreFormat:[]} },profil,vide);
    expect(r.sources.sources[0]!.statut).toBe('erreur');expect(r.offres.offres).toHaveLength(0);
    expect(JSON.stringify(r)).not.toContain('FAUX_SECRET');expect(JSON.stringify(r)).not.toContain('FAUX_TOKEN');
  });
  it('France Travail : pagination range, codes ROME, dédoublonnage et ajout sans perte du catalogue',async()=>{
    const appels:string[]=[];
    const page1=Array.from({length:150},(_,i)=>({id:`FT-${i}`,intitule:`Animateur 2D cut-out #${i}`,description:'Toon Boom Harmony et layout posing.',lieuTravail:{libelle:'75 - Paris'}}));
    const page2=[{id:'FT-150',intitule:'Storyboard artist TVPaint',description:'Storyboard série animation 2D.',lieuTravail:{libelle:'16 - Angoulême'}},{id:'FT-0',intitule:'Animateur 2D cut-out #0',description:'Doublon attendu.',lieuTravail:{libelle:'75 - Paris'}}];
    const existante=convertirFT({id:'FT-0',intitule:'Animateur 2D cut-out #0',description:'Toon Boom Harmony et layout posing.'},'2026-10-01T00:00:00Z');
    const autre=convertirAdzuna({id:'ADZ-1',title:'Video mapping',description:'After Effects mapping vidéo.',redirect_url:'https://example.invalid/adz/1',location:{display_name:'Lyon'}},'2026-10-01T00:00:00Z');
    const r=await collecter([franceTravail],{...ctx,secrets:{FRANCE_TRAVAIL_CLIENT_ID:'TEST',FRANCE_TRAVAIL_CLIENT_SECRET:'FAUX_SECRET'},requete:async u=>{
      appels.push(u);
      if(u.startsWith('https://authentification-partenaire.francetravail.io/connexion/oauth2/access_token'))return{access_token:'FAUX_TOKEN',expires_in:1500};
      if(u.includes('codeROME=L1510')&&u.includes('range=0-149'))return{resultats:page1};
      if(u.includes('codeROME=L1510')&&u.includes('range=150-299'))return{resultats:page2};
      return null;
    }},profil,{...vide,offres:[existante,autre]});
    expect(appels[0]).toContain('authentification-partenaire.francetravail.io');
    expect(appels.some(u=>u.includes('codeROME=L1510')&&u.includes('range=150-299'))).toBe(true);
    expect(appels.some(u=>u.includes('motsCles=Toon+Boom+Harmony'))).toBe(true);
    expect(r.sources.sources[0]!.statut).toBe('ok');
    expect(r.offres.offres).toHaveLength(152);
    expect(r.offres.offres.find(o=>o.id===existante.id)?.dateCollecte).toBe('2026-10-01T00:00:00Z');
  });
  it('France Travail en HTTP 403 préserve intégralement le catalogue existant',async()=>{
    const existante=convertirAdzuna({id:'ADZ-KEEP',title:'Layout posing artist',description:'Toon Boom Harmony',redirect_url:'https://example.invalid/keep',location:{display_name:'Paris'}},'2026-10-01T00:00:00Z');
    const r=await collecter([franceTravail],{...ctx,secrets:{FRANCE_TRAVAIL_CLIENT_ID:'TEST',FRANCE_TRAVAIL_CLIENT_SECRET:'FAUX_SECRET'},requete:async u=>{
      if(u.includes('access_token'))return{access_token:'FAUX_TOKEN'};
      throw new Error('HTTP 403');
    }},profil,{...vide,offres:[existante]});
    expect(r.sources.sources[0]!.statut).toBe('erreur');
    expect(r.offres.offres).toHaveLength(1);
    expect(r.offres.offres[0]!.id).toBe(existante.id);
  });
});
