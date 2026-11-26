import { Chronique, TYPES, simuler, sonder } from './moteur.mjs';
import { construireCarte } from './carte.mjs';

const el = id => document.getElementById(id);
const angle = el('angle'), force = el('force');
const carte = construireCarte(el('ciel'));
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const cle = 'kami.genesis-v.marees.v1';
let chronique = new Chronique(), vol, proposition, expression = 'pk';
let phase = 'pret', indice = 0, image = null, precedent = null, ecoule = 0;
const textes = {
  avis: 'a lu la prévision du réglage', calcul: 'a comparé les trajectoires',
  adoption: 'a repris le réglage de Dark', depart: 'a lancé la graine',
  rappel: 'a rappelé la graine', arrivee: 'a mesuré la fin du vol'
};
function resultat(fin) {
  switch (fin) {
    case 'porte': return 'Porte traversée';
    case 'bord': return 'Sortie de la carte';
    case 'temps': return 'Fin de la fenêtre de vol';
    default: return 'Contact avec ' + fin;
  }
}
function signe(a) { return (a > 0 ? '+' : '') + a + '°'; }
function afficherCarnet() {
  const faits = chronique.pour(el('temoin').value);
  el('compte').textContent = chronique.faits.length + ' événement' + (chronique.faits.length > 1 ? 's' : '');
  el('vide').hidden = faits.length > 0;
  el('vide').textContent = chronique.faits.length ? 'Ce témoin n’a encore observé aucun geste.' : 'Le premier geste ouvrira la chronologie.';
  el('faits').replaceChildren(...faits.slice().reverse().map(f => {
    const ligne = document.createElement('li'), nom = document.createElement('strong'), texte = document.createElement('span');
    nom.textContent = TYPES[f.type].auteur;
    ligne.dataset.auteur = TYPES[f.type].auteur;
    const action = f.type === 'calcul' && f.essais ? 'a comparé ' + f.essais + ' trajectoires' : textes[f.type];
    texte.textContent = action + ' · ' + signe(f.angle) + ' / ' + f.force + (f.fin ? ' · ' + resultat(f.fin) : '');
    const date = document.createElement('time');
    date.dateTime=f.date;date.textContent=new Date(f.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
    nom.append(document.createElement('br'),date);ligne.append(nom, texte);return ligne;
  }));
}
function ecrire() {
  try { localStorage.setItem(cle, chronique.exporter()); return true; }
  catch { el('notice').textContent = 'Écriture locale indisponible. Tu peux exporter la chronique.'; return false; }
}
function inscrire(type, fin = null, reglage = vol) {
  chronique.inscrire(type, reglage.angle, reglage.force, fin, type === 'calcul' ? reglage.essais : undefined);
  if (el('garder').checked) ecrire();
  afficherCarnet();
}
function parler(nom, phrase) {
  el('auteur').textContent = nom; el('replique').textContent = phrase;
  expression = nom === 'Dark Kami' ? 'dk' : 'pk';
}
function peindre() { carte.dessiner(vol, indice, expression); }
function commandes() {
  const enVol = phase === 'vol';
  for (const e of [angle,force,el('lancer'),el('pk'),el('dk'),el('adopter'),el('importer')]) e.disabled = enVol;
  el('rappel').hidden = !enVol;
  el('adopter').hidden = !proposition || enVol;
  el('lancer').firstChild.textContent = phase === 'termine' ? 'Relancer la graine ' : 'Lancer la graine ';
}
function preparer() {
  phase = 'pret'; indice = 0; proposition = null;
  vol = simuler(Number(angle.value), Number(force.value));
  el('v-angle').textContent = signe(vol.angle);el('v-force').textContent = String(vol.force);
  el('etat').textContent = 'En préparation';
  el('mesure').textContent = 'Prévision · ' + resultat(vol.fin);
  commandes();peindre();
}
function clore() {
  indice = vol.points.length - 1;phase = 'termine'; image = null; precedent = null;
  inscrire('arrivee', vol.fin); el('etat').textContent = resultat(vol.fin);
  el('mesure').textContent = 'Vol simulé · ' + vol.duree.toLocaleString('fr-FR',{maximumFractionDigits:2}) + ' s';
  parler(vol.fin === 'porte' ? 'Dark Kami' : 'Planète Kami', vol.fin === 'porte'
    ? 'Pile dans la porte. C’est la température de mon atmosphère, ces joues. Rien à voir avec ton lancer.'
    : 'Je l’ai vue jusqu’au bout. On essaie un autre angle, Joanna ?');
  if(vol.fin==='porte')expression='rose';
  el('annonce').textContent = resultat(vol.fin);commandes();peindre();
}
function avancer(maintenant) {
  image=null;
  if(phase!=='vol'||document.hidden)return;
  if(precedent!==null)ecoule+=Math.min(90,maintenant-precedent);
  precedent=maintenant;
  const nouveau=Math.floor(ecoule*60/1000*1.5);
  if(nouveau>=vol.points.length-1){clore();return;}
  if(nouveau!==indice){indice=nouveau;peindre();}
  image=requestAnimationFrame(avancer);
}
function arreterImage(){if(image!==null)cancelAnimationFrame(image);image=null;precedent=null;}
function mouvement(){if(phase==='vol'&&calme.matches){arreterImage();clore();}}
el('lancer').addEventListener('click',()=>{
  if(phase==='vol')return;
  proposition=null;phase='vol';indice=0;ecoule=0;precedent=null;
  inscrire('depart');el('etat').textContent='Graine en vol';el('mesure').textContent='Trajectoire en cours';
  el('annonce').textContent='La graine part.';commandes();peindre();
  if(calme.matches)clore();else image=requestAnimationFrame(avancer);
});
el('rappel').addEventListener('click',()=>{
  if(phase!=='vol')return;
  arreterImage();inscrire('rappel');preparer();el('etat').textContent='Graine rappelée';
  parler('Planète Kami','Reçue. Elle est revenue entière, tu peux reprendre la main.');
  el('annonce').textContent='La graine est revenue au départ.';el('lancer').focus();
});
el('pk').addEventListener('click',()=>{
  proposition=null;inscrire('avis');
  parler('Planète Kami',vol.fin==='porte'?'Regarde le pointillé. Il entre déjà dans l’anneau ! À toi de jouer.'
    : 'J’ai suivi ton pointillé. '+resultat(vol.fin)+'. Essaie de déplacer un peu le curseur et regarde le dernier point.');
  commandes();peindre();
});
el('dk').addEventListener('click',()=>{
  proposition=sonder(vol.angle,vol.force);inscrire('calcul',null,proposition);
  parler('Dark Kami','J’ai comparé '+proposition.essais+' chemins. '+signe(proposition.angle)+' et '+proposition.force+
    ' d’impulsion. Oui, j’ai vérifié. Tu gardes le dernier mot.');commandes();peindre();
});
el('adopter').addEventListener('click',()=>{
  if(!proposition)return;
  angle.value=String(proposition.angle);force.value=String(proposition.force);preparer();inscrire('adoption');
  parler('Dark Kami','Voilà. C’est toi qui lances, je surveille la porte.');peindre();el('lancer').focus();
});
for(const curseur of [angle,force])curseur.addEventListener('input',preparer);
el('temoin').addEventListener('change',afficherCarnet);
el('garder').addEventListener('change',()=>{
  if(el('garder').checked){if(ecrire())el('notice').textContent='Ce carnet est enregistré sur cet appareil.';else el('garder').checked=false;return;}
  try{localStorage.removeItem(cle);el('notice').textContent='Copie locale effacée. La séance reste ouverte.';}
  catch{el('garder').checked=true;el('notice').textContent='L’appareil a refusé l’effacement de la copie locale.';}
});
el('exporter').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([chronique.exporter()],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Carnet_des_marees.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
});
el('importer').addEventListener('click',()=>el('fichier').click());
el('fichier').addEventListener('change',async()=>{
  const fichier=el('fichier').files[0];if(!fichier)return;
  try{
    if(fichier.size>32768)throw new Error();
    const nouvelle=Chronique.restaurer(await fichier.text());
    if(phase==='vol')throw new Error();
    if(chronique.faits.length&&!window.confirm('Remplacer les '+chronique.faits.length+' événements du carnet ouvert par ceux de cette archive ?'))return;
    chronique=nouvelle;if(el('garder').checked&&!ecrire()){afficherCarnet();return;}
    afficherCarnet();el('notice').textContent='Chronique restaurée · '+chronique.faits.length+' événements.';
  } catch{el('notice').textContent='Import refusé. Le carnet ouvert est conservé.';}
  finally{el('fichier').value='';}
});
try{
  const copie=localStorage.getItem(cle);
  if(copie){chronique=Chronique.restaurer(copie);el('garder').checked=true;}
}catch{el('notice').textContent='Lecture du carnet local indisponible.';}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)arreterImage();
  else if(phase==='vol'&&image===null)image=requestAnimationFrame(avancer);
});
calme.addEventListener('change',mouvement);
if(typeof ResizeObserver==='function')new ResizeObserver(peindre).observe(el('ciel'));
else window.addEventListener('resize',peindre);
preparer();afficherCarnet();

if (location.protocol === 'https:' || location.protocol === 'http:') {
  const passage = document.getElementById('passage-serre');
  if (passage) passage.hidden = false;
}
