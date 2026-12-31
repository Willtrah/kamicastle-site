// Les deux battants s'écartent sur la première image de Genesis.
// Les nervures, le sol et les sceaux utilisent le même point de fuite.
export function peindreGalerie(c:CanvasRenderingContext2D){
  const tau=Math.PI*2;
  function trait(x:number,y:number,a:number,b:number,teinte:string,largeur:number){
    c.strokeStyle=teinte;c.lineWidth=largeur;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function gemme(x:number,y:number,r:number){
    c.save();c.translate(x,y);c.scale(r,r);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=a+Math.PI/4;
      c.beginPath();c.moveTo(-.12,-.16);c.lineTo(Math.cos(a)*.74,Math.sin(a));c.lineTo(Math.cos(b)*.74,Math.sin(b));c.closePath();
      c.fillStyle=['#116459','#00a389','#a8feda','#086255','#034137','#68ffcf','#23c39d','#07504e'][i]!;c.fill();
      c.lineWidth=.014;c.strokeStyle='#e3ffde99';c.stroke();
    }
    c.restore();
  }
  return (w:number,h:number,avance:number,temps:number)=>{
    const r=Math.max(w*.6,h*.53);
    c.save();c.translate(w/2,h*.48);
    const fond=c.createRadialGradient(0,0,0,0,0,r);
    fond.addColorStop(0,'#426962');fond.addColorStop(.38,'#103736');fond.addColorStop(1,'#060d20');
    c.fillStyle=fond;c.fillRect(-w,-h,w*2,h*2);
    const course=avance*5.25;
    for(let i=-6;i<=6;i++)trait(0,0,i*r*.39,r,'#c7ab7266',1);
    for(let i=6;i>=0;i--){
      const z=6.4-(6-i)*.94-course;
      if(z<=.11)continue;
      const d=r/z;
      c.save();c.scale(d,d);
      c.lineWidth=.009;c.strokeStyle='#ebc58690';
      c.beginPath();c.ellipse(0,.84,1,.08,0,0,tau);c.stroke();
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        c.beginPath();c.moveTo(.76,.84);c.lineTo(.76,-.38);
        c.bezierCurveTo(.76,-.84,.22,-.86,0,-1.23);
        c.lineTo(0,-1.47);c.bezierCurveTo(.31,-1,1,-1.14,1,-.38);c.lineTo(1,.84);c.closePath();
        const colonne=c.createLinearGradient(.76,0,1,0);
        colonne.addColorStop(0,'#235458');colonne.addColorStop(.23,'#0a1a2e');colonne.addColorStop(.72,'#0f303b');colonne.addColorStop(1,'#071224');
        c.fillStyle=colonne;c.fill();c.stroke();
        trait(.82,-.38,.82,.82,'#e5bf83',.006);
        for(const y of [-.38,.69,.8])trait(.725,y,1.04,y,'#b19161',.033);
        const halo=c.createRadialGradient(.75,-.24,0,.75,-.24,.43);
        halo.addColorStop(0,'#b7ffe2ee');halo.addColorStop(.2,'#24e9a968');halo.addColorStop(1,'#00998800');
        c.fillStyle=halo;c.fillRect(.3,-.68,.9,.9);gemme(.75,-.24,.085);
        c.restore();
      }
      c.restore();
    }
    const rayon=r/(6.56-course);
    c.save();c.scale(rayon,rayon);
    for(const cote of [-1,1]){
      c.save();c.scale(cote,1);
      const fondPorte=c.createLinearGradient(0,0,.7,0);
      fondPorte.addColorStop(0,'#235451');fondPorte.addColorStop(.09,'#102b33');fondPorte.addColorStop(1,'#09162a');
      c.fillStyle=fondPorte;c.fillRect(0,-1.07,.72,1.91);
      for(const largeur of [.62,.67,.71]){
        trait(largeur,-1.07,largeur,.84,'#bd9664',.009);
        trait(.01,-1.07,largeur,-.59,'#bd9664',.009);
        trait(.01,.84,largeur,.41,'#bd9664',.009);
      }
      trait(0,-1.07,0,.84,'#b2ffdd',.015);
      c.restore();
    }
    for(let j=0;j<3;j++){
      c.save();c.rotate((j%2?1:-1)*temps*.25);
      c.lineWidth=.008;c.strokeStyle='#e9cd97';c.setLineDash(j===1?[.009,.034]:[1.16,.11]);
      c.beginPath();c.arc(0,0,.31+.055*j,0,tau);c.stroke();c.restore();
    }
    gemme(0,0,.255);c.restore();
    for(let i=0;i<68;i++){
      const a=i*2.39+temps*.17,t=(i*.618+temps*.14+avance*.76)%1;
      c.globalAlpha=Math.sin(t*Math.PI);c.fillStyle=i%2?'#fce5a4':'#75ffd6';
      c.fillRect(Math.cos(a)*t*r,Math.sin(a)*t*r,1.7,t*5);
    }
    c.restore();
  };
}
