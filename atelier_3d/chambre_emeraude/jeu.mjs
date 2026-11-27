import { anneaux, ouvrir, tourner, total, cibleSuivante, indice } from './accords.mjs';
import { monterScene } from './maquette.mjs';

const $=id=>document.getElementById(id);
const tous=selecteur=>[...document.querySelectorAll(selecteur)];
const cle='kami.chambre-emeraude.v1';
function reprendre(){try{return ouvrir(JSON.parse(localStorage.getItem(cle)));}catch{return ouvrir();}}
let etat=reprendre(), index=cibleSuivante(etat), vue=0, reaction=0;
let scene, modePlan=false, son=false, contexte=null;
const noms={planete:'Planète Kami',dark:'Dark Kami'};
const paroles={
  planete:{
    bonjour:'Oh, tu veux plier la lumière avec moi ? Regarde la petite pierre sur l’anneau.',
    retour:'Tu te souviens de son premier vol ? J’ai gardé une place pour toi près du pupitre.',
    accord:'Ça y est ! Regarde, un pétale de la verrière vient de s’allumer.',
    approche:'Tout près… On dirait qu’elle écoute déjà.',
    envol:'Ses ailes ! Viens sur la passerelle, on la verra traverser la verrière.',
    indice:'Approche-toi, je compte les crans avec toi.'
  },
  dark:{
    bonjour:'Bon, tu veux quoi ? Fais vite. Et tiens l’anneau par le bord, il pince.',
    retour:'Encore toi. J’ai laissé le mécanisme huilé. Pure coïncidence.',
    accord:'Un de calé. Je desserre le suivant… Je n’ai rien dit.',
    approche:'Tu chauffes. Oui, j’ai regardé. Juste une seconde.',
    envol:'Pas mal. Baisse la tête, elle passe près de toi. Quoi ? C’est juste de la mécanique.',
    indice:'Bon. Une indication, puisque tu le demandes.'
  }
};
function garder(){try{localStorage.setItem(cle,JSON.stringify(etat));}catch{}}
function dire(texte,parler=true){
  $('locuteur').textContent=noms[etat.guide]||'Le pupitre';$('replique').textContent=texte;
  reaction=performance.now()+2200;
  if(!son||!etat.guide||!parler||!window.speechSynthesis)return;
  const registre=etat.guide==='dark'?/thomas|nicolas|henri|paul|claude|antoine|daniel/i:/amelie|amélie|audrey|marie|hortense|denise|julie|aurélie|aurelie/i;
  const voix=speechSynthesis.getVoices().find(v=>v.localService && /^fr([-_]|$)/i.test(v.lang) && registre.test(v.name));
  if(!voix)return;
  const mot=new SpeechSynthesisUtterance(texte);mot.voice=voix;mot.lang=voix.lang;
  mot.pitch=etat.guide==='dark'?.83:1.13;mot.rate=etat.guide==='dark'?.92:1.02;
  speechSynthesis.cancel();speechSynthesis.speak(mot);
}
function carillon(niveau){
  if(!son||!contexte)return;
  const t=contexte.currentTime,notes=niveau===3?[392,493.88,587.33,783.99]:[293.66+49*niveau];
  for(const [i,hz] of notes.entries()){
    const oscillateur=contexte.createOscillator(),gain=contexte.createGain();
    const depart=t+.10*i;oscillateur.type='sine';oscillateur.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,depart);gain.gain.exponentialRampToValueAtTime(.075,depart+.02);
    gain.gain.exponentialRampToValueAtTime(.0001,depart+.58);oscillateur.connect(gain);
    if(contexte.createStereoPanner){const pan=contexte.createStereoPanner();pan.pan.value=etat.guide==='dark'?.52:etat.guide==='planete'?-.52:0;gain.connect(pan);pan.connect(contexte.destination);}
    else gain.connect(contexte.destination);
    oscillateur.start(depart);oscillateur.stop(depart+.61);
  }
}
function dessiner(){
  const n=total(etat),fini=n===3;
  $('compte').textContent=n+' accord'+(n>1?'s':'')+' sur 3';$('jauge').style.width=n/3*100+'%';
  $('objectif').textContent=fini?'L’hirondelle a pris son envol. Depuis la passerelle, suis-la jusqu’à la verrière.':'Ramène chaque éclat sous l’aiguille d’or pour libérer l’hirondelle de papier.';
  tous('[data-anneau]').forEach((b,i)=>{const fixe=etat.positions[i]===0;b.setAttribute('aria-pressed',String(i===index));b.dataset.fixe=fixe;
    b.querySelector('b').textContent=fixe?'✓':anneaux[i].signe;b.setAttribute('aria-label',anneaux[i].nom+(fixe?', accordé':', anneau à tourner'));});
  tous('.orbite').forEach((o,i)=>{o.style.setProperty('--angle',etat.positions[i]*45+'deg');o.classList.toggle('active',i===index);});
  tous('[data-guide]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.guide||null)===etat.guide)));
  tous('button[data-vue]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.vue)===vue)));
  $('gauche').disabled=$('droite').disabled=etat.positions[index]===0;
  $('rejouer').hidden=!fini;$('indice').hidden=fini;$('planche').dataset.vue=String(vue);$('planche').classList.toggle('envol',fini);
}
function choixAnneau(i){
  index=i;dessiner();
  dire(etat.positions[i]===0?anneaux[i].nom+' est déjà accordé.':anneaux[i].nom+' est devant toi. Son éclat se trouve au cran '+(etat.positions[i]+1)+' sur 8. L’aiguille marque le premier cran.',false);
}
function agir(sens){
  const nom=anneaux[index].nom,action=tourner(etat,index,sens);
  if(action==='immobile')return;
  const voix=paroles[etat.guide];
  if(action==='envol'){carillon(3);dire(voix?.envol||'Les trois accords résonnent. L’hirondelle déplie ses ailes et s’envole.');}
  else if(action==='accord'){carillon(total(etat));index=cibleSuivante(etat);dire((voix?.accord||nom+' est accordé.')+' Au tour de '+anneaux[index].nom+' !');}
  else {const position=etat.positions[index];dire((voix&&[1,7].includes(position)?voix.approche+' ':'')+nom+' · cran '+(position+1)+' sur 8.',false);}
  garder();dessiner();
}
tous('[data-anneau]').forEach(b=>b.addEventListener('click',()=>choixAnneau(Number(b.dataset.anneau))));
$('gauche').onclick=()=>agir(-1);$('droite').onclick=()=>agir(1);
tous('[data-guide]').forEach(b=>b.onclick=()=>{
  if(window.speechSynthesis)speechSynthesis.cancel();
  etat.guide=b.dataset.guide||null;garder();dessiner();
  const voix=paroles[etat.guide];dire(voix?(etat.souvenirs[etat.guide]?voix.retour:voix.bonjour):'Le pupitre est à toi. Les repères restent allumés.');
});
tous('button[data-vue]').forEach(b=>b.onclick=()=>{vue=Number(b.dataset.vue);scene?.recadrer();dessiner();});
$('indice').onclick=()=>dire((paroles[etat.guide]?.indice||'Lis la graduation sous l’aiguille.')+' '+indice(etat,index));
$('rejouer').onclick=()=>{etat.positions=anneaux.map(a=>a.depart);index=0;vue=0;scene?.recadrer();garder();dessiner();dire('L’hirondelle se replie. Le premier anneau est prêt.',false);};
$('scene').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')agir(e.key==='ArrowLeft'?-1:1);
  else choixAnneau((index+(e.key==='ArrowUp'?2:1))%3);
});
$('son').onclick=async()=>{
  son=!son;$('son').setAttribute('aria-pressed',String(son));$('son').textContent=son?'Son actif':'Son coupé';
  if(!son){if(window.speechSynthesis)speechSynthesis.cancel();if(contexte)await contexte.suspend().catch(()=>{});return;}
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){contexte||=new Audio();await contexte.resume();carillon(1);}}catch{}
  if(window.speechSynthesis)speechSynthesis.getVoices();
};
function appliquerMode(){
  const plan=modePlan||!scene;
  $('planche').hidden=!plan;$('plan-mode').setAttribute('aria-pressed',String(plan));scene?.afficher(!plan);
}
$('plan-mode').onclick=()=>{modePlan=!modePlan;appliquerMode();};
function planSeul(){
  modePlan=true;appliquerMode();$('plan-mode').disabled=true;$('plan-mode').textContent='Planche 2D';
}
dessiner();
if(total(etat)===3)dire(paroles[etat.guide]?.retour||'L’hirondelle a retrouvé la verrière.',false);
else if(etat.guide)dire(etat.souvenirs[etat.guide]?paroles[etat.guide].retour:paroles[etat.guide].bonjour,false);
monterScene($('scene'),()=>({etat,index,vue,reaction}),planSeul).then(resultat=>{scene=resultat;appliquerMode();}).catch(planSeul);
