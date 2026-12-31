import type { WebGLRenderer } from 'three';

// Mesure dans l'appareil, sans télémétrie ni identifiant. Le navigateur
// peut satisfaire des requêtes depuis son cache, d'où les deux poids distincts.
export function mesureLocale(moteur:WebGLRenderer, canvas:HTMLCanvasElement) {
  if(new URLSearchParams(location.search).get('mesure')!=='1')return;
  const panneau=document.createElement('output');
  panneau.className='gen-mesure';
  panneau.setAttribute('aria-live','off');
  panneau.innerText='Mesure de la Chambre…';
  canvas.after(panneau);
  moteur.info.autoReset=false;
  moteur.info.reset();
  let dernier=0,secondes=0,images=0,maximum=0,longues=0,soumis=0,triangles=0,prochain=1;
  const durees:number[]=[];
  return {
    pause(){dernier=0},
    fin(){panneau.remove()},
    image(t:number){
      const dt=t-dernier;
      if(dernier&&dt>0&&secondes<600){
        durees.push(dt);secondes+=dt/1000;images++;
        maximum=Math.max(maximum,dt);if(dt>=100)longues++;
        soumis+=moteur.info.render.calls;triangles+=moteur.info.render.triangles;
        if(secondes>=prochain||secondes>=600){
          const p95=durees.slice().sort((a,b)=>a-b)[Math.ceil(.95*images)-1]!;
          const ressources=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
          const charge=ressources.reduce((a,r)=>a+r.encodedBodySize,0);
          const recu=ressources.reduce((a,r)=>a+r.transferSize,0);
          panneau.innerText=[
            Math.floor(secondes)+' s · '+(images/secondes).toFixed(1)+' FPS · p95 '+p95.toFixed(1)+' ms',
            'Scène 3D · premier rendu en '+canvas.dataset.premierRenduMs+' ms',
            longues+' images ≥ 100 ms · max '+Math.round(maximum)+' ms',
            Math.round(soumis/images)+' appels · '+Math.round(triangles/images)+' triangles / image',
            canvas.width+' × '+canvas.height+' · '+(charge/1e6).toFixed(1)+' Mo de ressources · '+(recu/1e6).toFixed(1)+' Mo transférés',
          ].join('\n');
          prochain=Math.floor(secondes)+1;
        }
      }
      moteur.info.reset();
      dernier=t;
    },
  };
}
