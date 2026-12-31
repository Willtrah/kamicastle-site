// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { offreSchema } from '../../shared/types';
import { catalogueHorsArchives, conserverParId, fichesHorsCatalogue, indexHistorique } from './historique';
import { HistoriqueOffres } from './components/HistoriqueOffres';
import { chargerVeille } from './veille';

const date = '2026-12-29T10:00:00Z';
const url = 'https://example.org/offres/1';
const offre = offreSchema.parse({
  id:'active', origine:'reelle', titre:'Animation de test', entreprise:'Studio fictif',
  lieu:{ ville:'Genève', pays:'Suisse', codePays:'CH' }, teletravail:'inconnu',
  contrat:'Inconnu', datePublication:null, dateCollecte:date, description:'Test',
  urlOrigine:url, sources:[{sourceId:'test',nom:'Source de test',url,vuLe:date}], contacts:[],
});
const archive = {...offre, id:'ancien/accent', motifArchive:'Doublon', fusionneeAvec:offre.id};
const ninja = {date, activesAvant:2, activesApres:1, totalConserve:2, baisse:1, entrees:0, sorties:1, motifs:{Doublon:1}};

afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it.each(['secours', 'prospecteur', 'quotidien'])('le canal %s conserve les fiches classées dans la recherche historique uniquement', canal=>{
  const ancienne = {...offre, id:archive.id};
  const lot = [ancienne, offre]; // même URL : le premier identifiant gagnerait sans filtrage
  const secours = canal==='secours' ? lot : [];
  const prospecteur = canal==='prospecteur' ? lot : [];
  const quotidien = canal==='quotidien' ? lot : [];
  const manuel = {...offre, id:'manuel', titre:'Test import manuel', urlOrigine:url+'-import'};
  const actives = catalogueHorsArchives({
    veille:[], donnees:{version:1,origine:'reelle',genereLe:date,offres:secours},
    imports:[manuel], prospecteur, quotidien, idsArchives:new Set([archive.id]),
  });
  expect(actives.map(o=>o.id).sort()).toEqual([offre.id,manuel.id]);
  const fiches = fichesHorsCatalogue(actives,[archive],[...prospecteur,...quotidien],secours);
  expect(fiches).toEqual([archive]);
  expect(indexHistorique(fiches)[0]?.texte).toContain('doublon');
});

it('conserve deux anciennes références ayant le même titre et la même URL, sans répéter la même ID',()=>{
  const seconde = {...archive,id:'autre'};
  const lot = conserverParId([archive, seconde], [{...archive,motifArchive:'Ancienne raison'},offre]);
  expect(lot).toHaveLength(3);
  const archives = fichesHorsCatalogue([offre],lot,[offre,archive],[seconde]);
  expect(archives).toEqual([archive,seconde]);
  expect(indexHistorique(archives)[0]?.texte).toContain('geneve');
  expect(fichesHorsCatalogue([offre,archive],lot,[],[])).toEqual([seconde]);
});

it('conserve les motifs du Ninja et laisse les annonces à revérifier dans la liste active',async()=>{
  const fichier = {version:1,origine:'reelle',genereLe:date};
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({
    ok:true,maj:date,offres:{...fichier,offres:[{...offre,statutFraicheur:'a_reverifier'}]},
    historique:{...fichier,offres:[archive]},qualite:{ninja},
  })}));
  const e=await chargerVeille();
  expect(e?.offres.offres.map(o=>o.id)).toEqual(['active']);
  expect(e?.aReverifier?.has('active')).toBe(true);
  expect(e?.ninja).toEqual(ninja);
  expect(e?.historique?.offres).toEqual([archive]);
});

it('recherche une ancienne fiche sans accents et conserve son ID dans le lien',()=>{
  render(<HistoriqueOffres fiches={[archive,{...offre,id:'autre',lieu:{...offre.lieu,ville:'Lausanne'}}]}
    recherche="GenEve doublon" chercher={()=>{}} chargement={false} ninja={ninja}/>);
  expect(screen.getByRole('status').textContent).toContain('1 fiche sur 2');
  expect(screen.getByRole('link',{name:/Animation de test/}).getAttribute('href')).toBe('#offre/ancien%2Faccent');
  expect(screen.getByText('−1 en veille active')).toBeTruthy();
});
