export type Famille = 'Système' | 'Métier' | 'Dimension' | 'Personnage';
function entite(nom:string, famille:Famille, fonction:string, source:string) { return {nom,famille,fonction,source}; }
const DEFINITIONS = {
  coeur: entite('SoulSeed','Système','Relie les opérations observées dans cette fenêtre.','soulseed/coeur.ts'),
  registre: entite('Registre','Système','Décrit les relations versionnées et vérifie les fragments proposés.','soulseed/registre.ts'),
  indexeur: entite('Indexeur','Système','Construit un index dans un Web Worker lancé à la demande.','soulseed/releve/indexeur.worker.ts'),
  comparateur: entite('Comparateur','Système','Reçoit l’index sur un port et vérifie le lot indépendamment.','soulseed/releve/comparateur.worker.ts'),
  portail: entite('Portail','Système','Applique la dimension choisie au site.','App.tsx · choisirAmbiance'),
  catalogue: entite('Catalogue','Métier','Lit et valide le fichier des offres disponible dans le navigateur.','shared/types.ts · offresFichierSchema'),
  sources: entite('Sources','Métier','Lit le bulletin publié des connecteurs de veille.','shared/types.ts · sourcesFichierSchema'),
  veille: entite('Veille emploi','Métier','Lit le dernier état disponible du service de veille. Une lecture réussie indique ce que ce navigateur a reçu.','veille.ts · chargerVeille'),
  recherche: entite('Recherche','Métier','Filtre les annonces chargées dans le tableau de bord.','App.tsx · visibles / shared/offres.ts · filtrer'),
  nuit: entite('Nuit étoilée','Dimension','Ambiance de départ du tableau de bord.','App.tsx · ambianceV2'),
  nexus: entite('Nexus','Dimension','Accueille les planètes et l’hologramme de fusion.','App.tsx · sceneMode / components/NexusCanvas.tsx'),
  glace: entite('Glace','Dimension','Ouvre le décor de glace et donne accès à l’igloo.','App.tsx · basculerGlace'),
  sakura: entite('Sakura','Dimension','Donne accès au sanctuaire et à son arbre.','App.tsx · basculerEden'),
  bureau: entite('Bureau','Dimension','Présente les indicateurs professionnels dans le bureau.','App.tsx · enBureau'),
  planete: entite('Planète Kami','Personnage','Accompagne la recherche avec ses expressions et son carnet.','components/PlaneteKami.tsx'),
  dark: entite('Dark Kami','Personnage','Travaille sur les offres et la relecture locale des CV.','components/black-flag/Atelier.tsx'),
};
function relation<D extends string,V extends string>(de:D, vers:V, nom:string, source:string) { return {de,vers,nom,source}; }
export const LIENS = {
  registreIndex: relation('registre','indexeur','Indexation du registre','soulseed/releve/projection.ts · fichesRegistre'),
  catalogueIndex: relation('catalogue','indexeur','Indexation des annonces publiées','soulseed/releve/catalogue.ts · projeterOffres'),
  transmission: relation('indexeur','comparateur','Remise du relevé','soulseed/releve/execution.ts · MessageChannel'),
  montage: relation('coeur','portail','Interface montée','App.tsx · effet de montage'),
  index: relation('coeur','registre','Vérification des relations','soulseed/registre.ts · verifierRegistre'),
  chemin: relation('coeur','registre','Recherche d’un chemin','soulseed/parcours.ts · chercherChemin'),
  fragment: relation('coeur','registre','Lecture du fragment','soulseed/registre.ts · verifierFragment'),
  offres: relation('coeur','catalogue','Lecture du catalogue','soulseed/lectures.ts · lireCatalogue → data/offres.json → offresFichierSchema'),
  bulletin: relation('coeur','sources','Lecture du bulletin','soulseed/lectures.ts · lireBulletin → data/sources_status.json → sourcesFichierSchema'),
  veille: relation('catalogue','veille','Lecture de la veille emploi','veille.ts · chargerVeille → veille/veille.php?a=etat → lireOffres'),
  filtre: relation('catalogue','recherche','Filtrage des offres','App.tsx · filtre → visibles'),
  nuit: relation('portail','nuit','Entrée en Nuit étoilée','App.tsx · ambianceV2'),
  nexus: relation('portail','nexus','Entrée dans le Nexus','App.tsx · ambianceV2'),
  glace: relation('portail','glace','Entrée dans Glace','App.tsx · ambianceV2'),
  sakura: relation('portail','sakura','Entrée dans Sakura','App.tsx · ambianceV2'),
  bureau: relation('portail','bureau','Entrée dans le Bureau','App.tsx · ambianceV2'),
  planete: relation('nexus','planete','Choix de Planète Kami','App.tsx · ChoixInterlocuteur'),
  dark: relation('nexus','dark','Choix de Dark Kami','App.tsx · ChoixInterlocuteur'),
};
export type Lien = keyof typeof LIENS;
export type Entite = keyof typeof DEFINITIONS | (typeof LIENS)[Lien]['de'|'vers'];
type Fiche=ReturnType<typeof entite>&{manquante?:true};
export function projeterRegistre(definitions:Readonly<Record<string,Fiche>>, liens:Readonly<Record<string,{de:string;vers:string;source:string}>>) {
  const resultat:Record<string,Fiche>={...definitions};
  for(const lien of Object.values(liens)) for(const id of [lien.de,lien.vers]) {
    if(!Object.hasOwn(resultat,id)) resultat[id]={nom:id,famille:'Système',fonction:'Définition absente. Cette référence subsiste dans une relation versionnée.',source:lien.source,manquante:true};
  }
  return resultat;
}
export const ENTITES=projeterRegistre(DEFINITIONS,LIENS) as Record<Entite,Fiche>;
export const NOMS = Object.keys(ENTITES) as Entite[];
export const ROUTES = Object.keys(LIENS) as Lien[];
export function verifierRegistre(entites:Readonly<Record<string,unknown>>=DEFINITIONS, liens:Readonly<Record<string,{de:string;vers:string}>>=LIENS) {
  return Object.values(liens).every(r=>Object.hasOwn(entites,r.de) && Object.hasOwn(entites,r.vers));
}
export function verifierFragment(texte:string):'confirme'|'absent'|'invalide' {
  try {
    const v:unknown=JSON.parse(texte);
    if (!v || typeof v!=='object' || Array.isArray(v) || !('de' in v) || !('vers' in v) ||
      typeof v.de!=='string' || typeof v.vers!=='string' || Object.keys(v).length!==2) return 'invalide';
    return Object.values(LIENS).some(r=>r.de===v.de && r.vers===v.vers)?'confirme':'absent';
  } catch { return 'invalide'; }
}
