import { ASTRES, DEPART, PORTE } from './moteur.mjs';

function generateur(graine) {
  return () => { graine = (Math.imul(1664525, graine) + 1013904223) >>> 0; return graine / 4294967296; };
}
function ellipse(c, x, y, a, b, rotation, couleur, epaisseur = 1, debut = 0, fin = Math.PI * 2) {
  c.beginPath(); c.ellipse(x, y, a, b, rotation, debut, fin);
  c.strokeStyle = couleur; c.lineWidth = epaisseur; c.stroke();
}
function trait(c, points, couleur, largeur = 1) {
  c.beginPath(); c.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
  c.strokeStyle = couleur; c.lineWidth = largeur; c.stroke();
}
function etincelle(c, x, y, r, couleur) {
  c.beginPath(); c.moveTo(x, y-r); c.quadraticCurveTo(x+.12*r,y-.14*r,x+.72*r,y);
  c.quadraticCurveTo(x+.13*r,y+.13*r,x,y+r); c.quadraticCurveTo(x-.13*r,y+.13*r,x-.72*r,y);
  c.quadraticCurveTo(x-.14*r,y-.13*r,x,y-r); c.fillStyle=couleur; c.fill();
}
function halo(c,x,y,r,couleur) {
  const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,couleur);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function relief(c,base,amplitude,couleur,graine) {
  const rand=generateur(graine);c.beginPath();c.moveTo(-5,400);
  for(let x=-5;x<900;x+=15)c.lineTo(x,base-Math.sin(x/75)*amplitude*.42-rand()*amplitude);
  c.lineTo(900,410);c.closePath();c.fillStyle=couleur;c.fill();
}
function fond(c) {
  const g=c.createLinearGradient(0,0,880,366);
  g.addColorStop(0,'#241e36');g.addColorStop(.44,'#3b2e47');g.addColorStop(1,'#1d2236');
  c.fillStyle=g;c.fillRect(0,0,880,366);
  halo(c,357,132,238,'#9d738538');halo(c,707,242,215,'#60848932');
  const rand=generateur(711);
  for(let i=0;i<480;i++){
    const x=rand()*880,y=rand()*362,r=rand();
    c.fillStyle='rgba(249,232,208,'+(.14+rand()*.54)+')';
    c.fillRect(x,y,r<.92?.85:1.9,r<.92?.85:1.9);
    if(i<19)etincelle(c,x,y,1.8+rand()*2,'#e4cab493');
  }
  for(let n=0;n<8;n++)ellipse(c,409,202,145+38*n,48+16*n,-.18,'#d4b8ba1f',.8);
  c.setLineDash([2,9]);trait(c,[{x:28,y:273},{x:850,y:103}],'#d4c5ac32');c.setLineDash([]);
  relief(c,359,26,'#332d44',624);relief(c,371,17,'#232434',90);
  c.strokeStyle='#d9c3a588';c.lineWidth=1;
  for(const x of [14,866]) for(const y of [14,352]) {
    c.beginPath();c.moveTo(x,y+(y===14?9:-9));c.lineTo(x,y);c.lineTo(x+(x===14?11:-11),y);c.stroke();
  }
}
function planete(c,a,sombre,expression) {
  const {x,y,rayon:r}=a;
  halo(c,x,y,r*2.05,sombre?'#967da64a':'#e5a18c45');
  const angle=sombre?-.24:-.38;
  ellipse(c,x,y,r*1.68,r*.42,angle,sombre?'#bbabb8':'#e7c1a5',2.5);
  ellipse(c,x,y,r*1.76,r*.47,angle,'#d6b7a866',.9);
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
  const g=c.createRadialGradient(x-r*.47,y-r*.52,4,x,y,r*1.14);
  for(const [pos,col] of (sombre?[[0,'#65596a'],[.32,'#3f384c'],[.69,'#242131'],[1,'#0d0e18']]:[[0,'#ffeac9'],[.36,'#eac2ad'],[.76,'#bf8288'],[1,'#76556a']]))g.addColorStop(pos,col);
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  const rand=generateur(sombre?957:945);
  for(let i=0;i<1450;i++) {
    const px=x+(rand()*2-1)*r,py=y+(rand()*2-1)*r;
    c.fillStyle=i%3?'#fff1dc28':'#31202b21';c.fillRect(px,py,.8+rand(),.8);
  }
  for(let i=0;i<12;i++)ellipse(c,x-r*.45,y+r*(.54+i*.075),r*1.45,r*(.22+i*.023),-.20,sombre?'#93819930':'#82475536',.65);
  c.strokeStyle=sombre?'#e9d7c9':'#5e3a48';c.lineWidth=2.3;c.lineCap='round';
  const yeux=y-r*.06, ecart=r*.29;
  for(const sens of [-1,1]){
    const e=x+ecart*sens;
    c.beginPath();
    if(sombre){c.moveTo(e-4,yeux-2);c.lineTo(e+4,yeux+(sens<0?-4:1));}
    else{c.moveTo(e-3.2,yeux+1);c.quadraticCurveTo(e,yeux-5,e+3.2,yeux+1);}
    c.stroke();
    if(sombre && (sens>0||expression==='pk')){c.fillStyle='#ece0ce';c.fillRect(e,yeux,2,3);}
  }
  if(sombre && expression==='rose'){
    for(const sens of [-1,1]){
      const joue=x+sens*r*.40;
      halo(c,joue,y+r*.14,r*.21,'#fd92a4ba');
      for(let i=0;i<3;i++)trait(c,[{x:joue-5+i*4,y:y+r*.18},{x:joue-3+i*4,y:y+r*.10}],'#ffd0c399',.8);
    }
    c.strokeStyle='#ead5d4';c.lineWidth=2;
  }
  c.beginPath();c.moveTo(x-4,y+r*.13);c.quadraticCurveTo(x,y+r*(sombre?.12:.24),x+4,y+r*.11);c.stroke();
  c.restore();
  ellipse(c,x,y,r,r,0,sombre?'#9b89a1':'#f0d5be',1);
  ellipse(c,x,y,r*1.68,r*.42,angle,sombre?'#bfaabc':'#f2cfb7',2.8,.04,Math.PI-.04);
  etincelle(c,x-r*.79,y-r*.62,sombre?4:6,'#ffe9bf');
}
function inscription(c,x,y,nom,align,taille) {
  c.font='600 '+taille+'px Georgia,serif';c.textAlign=align;c.fillStyle='#f5e2d0';c.fillText(nom,x,y);
}
function porte(c) {
  const {x,y,rayon:r}=PORTE;
  halo(c,x,y,r*2.8,'#ffa75c66');
  c.save();c.translate(x,y);c.rotate(.12);
  ellipse(c,0,0,r*.68,r,0,'#ffdc8f',2.5);
  ellipse(c,0,0,r*.95,r*1.22,0,'#efb779aa',1);
  for(const k of [-1,1])etincelle(c,0,k*(r+5),5,'#ffe7ac');
  c.restore();
}
export function construireCarte(canvas) {
  const c=canvas.getContext('2d');
  if(!c)return {dessiner(){}};
  const fondFixe=document.createElement('canvas');
  fondFixe.width=880;fondFixe.height=366;fond(fondFixe.getContext('2d'));
  const calques=new Map();
  function personnages(expression) {
    const cle=expression==='rose'?'rose':expression==='dk'?'dk':'pk';
    if(!calques.has(cle)){
      const calque=document.createElement('canvas');
      calque.width=880;calque.height=366;
      const pinceau=calque.getContext('2d');
      planete(pinceau,ASTRES[0],false,cle);planete(pinceau,ASTRES[1],true,cle);porte(pinceau);
      calques.set(cle,calque);
    }
    return calques.get(cle);
  }
  return { dessiner(vol,indice,expression) {
    const largeur=canvas.clientWidth, hauteur=canvas.clientHeight;
    if(!largeur||!hauteur)return;
    const dpr=Math.min(window.devicePixelRatio||1,largeur<600?1.5:2);
    const w=Math.round(largeur*dpr),h=Math.round(hauteur*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#282336';c.fillRect(0,0,w,h);
    const z=Math.min(w/880,h/366);c.setTransform(z,0,0,z,(w-880*z)/2,(h-366*z)/2);
    c.drawImage(fondFixe,0,0);
    const mobile=largeur<540, fs=mobile?22:14;
    c.setLineDash([3,6]);trait(c,vol.points,'#ddbd9a',1.6);c.setLineDash([]);
    c.drawImage(personnages(expression),0,0);
    inscription(c,ASTRES[0].x,ASTRES[0].y-58,'Planète Kami','center',fs);
    inscription(c,ASTRES[1].x,ASTRES[1].y-70,'Dark Kami','center',fs);
    inscription(c,PORTE.x-6,PORTE.y-36,'Porte','center',fs);
    inscription(c,DEPART.x,DEPART.y+38,'Joanna','center',fs);
    ellipse(c,DEPART.x,DEPART.y,13,13,0,'#c9d8d6aa');
    const n=Math.max(0,Math.min(vol.points.length-1,indice));
    if(n>0)trait(c,vol.points.slice(0,n+1),'#ffe2a6',2.8);
    const grain=vol.points[n];halo(c,grain.x,grain.y,19,'#ffb96599');etincelle(c,grain.x,grain.y,8,'#fff4cd');
  }};
}
