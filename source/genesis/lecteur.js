const contenu=JSON.parse(document.getElementById('editions').textContent);
const {editions, extraits, variables, paquet}=contenu;
const el=id=>document.getElementById(id), noms=['Fable','Médias'];
const parId=paquet.objets, collection=parId[paquet.racines[0]];
const retenus=new Set();
let resultat, dessin, style, courant=0;
const preuves=Object.entries(parId).filter(([,d])=>d.type==='epreuve');
const ids=editions.map(ed=>Object.keys(parId).find(id=>parId[id].type==='edition' && parId[id].origine.revision===ed.origine.revision));
function essai(g,d) { return preuves.find(([,e])=>e.dessin===ids[g] && e.style===ids[d]); }
function choix() {
  const paire=essai(dessin,style);
  el('retenir').disabled=resultat.etat!=='raccorde' || retenus.has(paire[0]);
  el('retenir').textContent=retenus.has(paire[0])?'Raccord conservé':'Garder ce raccord';
  el('exporter').disabled=!retenus.size || !globalThis.crypto?.subtle;
  el('vider').disabled=!retenus.size;
  el('liste').textContent=retenus.size ? [...retenus].map(id=>{
    const e=parId[id];return noms[ids.indexOf(e.dessin)]+' (dessin) × '+noms[ids.indexOf(e.style)]+' (style)';
  }).join('   /   ') : 'Aucun raccord retenu.';
}
function observerCalque() {
  const tour=++courant;
  dessin=Number(el('dessin').value);style=Number(el('style').value);
  resultat=eprouver(editions[dessin].dessin,editions[style].style);
  const racine=editions[dessin].dessin.racine;
  el('etat').textContent={raccorde:'Raccord établi.',incompatible:'Raccord rompu.',inconnu:'Raccord indéterminé.'}[resultat.etat];
  el('temoin').textContent='.'+racine+' · '+resultat.raison;
  el('avis').textContent=''; el('mesure').textContent='Mesure du calque…';choix();
  const initial=el('cadre'),cadre=initial.cloneNode(false);
  cadre.onload=()=>{
    if(tour!==courant)return;
    try{
      const doc=cadre.contentDocument,r=doc.querySelector('[data-racine]'),s=doc.getElementById('source-css');
      if(!r || !s?.sheet)return;
      let nb=0;
      for(const regle of s.sheet.cssRules) if(regle.selectorText && r.matches(regle.selectorText)) nb++;
      const socle=r.querySelector(dessin===0?'.cp-kraft':'.papier-base');
      const couleur=socle?cadre.contentWindow.getComputedStyle(socle).fill:null;
      el('mesure').textContent=nb+' règle'+(nb===1?'':'s')+' de premier niveau appliquée'+(nb===1?'':'s')+' à la racine.';
      if(couleur){ const puce=document.createElement('span');puce.style.background=couleur; el('mesure').append(' Socle ',puce,couleur+'.'); }
    }catch{el('mesure').textContent='La mesure du rendu est indisponible dans cette visionneuse.';}
  };
  const socle='html{'+variables+'}*{box-sizing:border-box}body{margin:0;height:100vh;display:grid;place-items:center;background:#e2d1af}#calque{max-width:100%;width:min(100%,480px);margin:0;padding:0}svg{display:block;width:100%;max-height:94vh;margin:auto}*{animation:none!important;transition:none!important}';
  cadre.srcdoc='\x3c!doctype html>\x3chtml lang="fr" data-kami-version="beta">\x3chead>\x3cmeta charset="utf-8">\x3cmeta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;">\x3cstyle>'+socle+'\x3c/style>\x3cstyle id="source-css">'+extraits[style].css+'\x3c/style>\x3c/head>\x3cbody>\x3cdiv id="calque" data-racine class="'+racine+'">'+extraits[dessin].svg+'\x3c/div>\x3c/body>\x3c/html>';
  initial.replaceWith(cadre);
}
el('dessin').onchange=observerCalque;el('style').onchange=observerCalque;
el('retenir').onclick=()=>{ if(resultat.etat==='raccorde'){retenus.add(essai(dessin,style)[0]);choix();el('avis').textContent='Raccord ajouté à ta sélection.';} };
el('vider').onclick=()=>{retenus.clear();choix();el('avis').textContent='Sélection vidée.';};
el('exporter').onclick=async()=>{
  try {
    const essais=[...retenus].sort(),tous=new Set(essais);
    for(const a of essais)for(const b of essais)tous.add(essai(ids.indexOf(parId[a].dessin),ids.indexOf(parId[b].style))[0]);
    const montage={v:1,type:'collection',essais,autresEssais:[...tous].filter(id=>!retenus.has(id)).sort(),media:collection.media};
    const octets=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonique(montage)));
    const id=Array.from(new Uint8Array(octets), b=>b.toString(16).padStart(2,'0')).join('');
    const objets={[id]:montage,[montage.media]:parId[montage.media]};
    for(const eid of tous){const e=parId[eid];objets[eid]=e;objets[e.dessin]=parId[e.dessin];objets[e.style]=parId[e.style];}
    const paquet={format:'kami-genesis/1',racines:[id],objets};
    const url=URL.createObjectURL(new Blob([JSON.stringify(paquet,null,2)+'\n'],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='Ma_passation_Genesis.json';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    el('avis').textContent='Fichier préparé · '+Object.keys(objets).length+' objets reliés.';
  }catch{el('avis').textContent='Export indisponible dans ce navigateur.';}
};
editions.forEach((e,i)=>{
  const li=document.createElement('li'),a=document.createElement('a');a.textContent=noms[i]+' · révision '+e.origine.revision.slice(0,8);
  a.href='https://github.com/Willtrah/kamicastle-site/tree/'+e.origine.revision+'/source/client/src/beta';li.append(a);el('sources').append(li);
});
const m=editions[1].catalogue;
el('media').textContent='Le catalogue partagé de l’édition Médias recense '+m.inventoriees+' entrées dans son inventaire et '+m.suivi+' dans son tableau de suivi. La disponibilité des médias externes reste inconnue.';
observerCalque();
