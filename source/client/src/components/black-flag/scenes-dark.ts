import type { Reaction } from './personnages';

export const ARRIVEE: Reaction = {
  scene: 'contact', immobile: 'demi-sourire',
  texte: 'Dark Kami. Tu peux rester. Mais si on te demande, j’étais en pleine sieste.',
  poses: [
    { pose:'arrive', ms:580, replique:'… Tu as choisi ma planète ?' },
    { pose:'jauge', ms:620 }, { pose:'baille', ms:1050 },
    { pose:'ecoute', ms:620, conclusion:true }, { pose:'demi-sourire', ms:670 }, { pose:'repos' },
  ],
};

export function complimentDark(insiste: boolean): Reaction {
  return {
    scene:'compliment', immobile:'rose',
    texte: insiste ? 'Tu recommences ? C’est un phénomène astronomique parfaitement normal. Voilà.' : 'C’est la température de mon atmosphère ! … Voilà. On parlait de quoi ?',
    poses: [
      { pose:'fige', ms:530, replique:insiste?'… Encore ?':'Adorable. Moi ?' },
      { pose:'lateral', ms:530 }, { pose:'vexe', ms:650 },
      { pose:'pudique', ms:680, replique:'Regarde ailleurs deux secondes.' },
      { pose:'rose', ms:1840, conclusion:true }, { pose:'retour', ms:950 }, { pose:'repos' },
    ],
  };
}

export type GestePorte = 'frapper' | 'poignee' | 'marche' | 'partir';
export function porteDark(geste: GestePorte, deuxieme = false): Reaction {
  if (geste==='partir') return {scene:'conversation', immobile:'demi-sourire', texte:'Merci. Enfin… le paillasson te remercie. On retourne à ton affaire ?', poses:[{pose:'demi-sourire',ms:840},{pose:'repos'}]};
  const textes = {
    frapper: deuxieme?'J’ai compté les coups. Toujours la même porte. Toujours fermée.':'Tu peux frapper. Ça lui fait sa sortie de la journée. Pour entrer… non.',
    poignee:'La poignée fonctionne très bien. C’est le portier qui dit non.',
    marche:'Deux semaines de tranquillité ? Tentant. Trois ? … Non. Je garde ma porte.',
  };
  return {scene:'porte', immobile:'garde', texte:textes[geste], poses:[
    {pose:geste==='marche'?'jauge':'toc', ms:460, replique:geste==='marche'?'Je t’écoute. Un marché, tu dis ?':'… J’ai entendu ça.'},
    {pose:'lateral',ms:430}, {pose:'garde',ms:1550,conclusion:true}, {pose:'porte'},
  ]};
}
