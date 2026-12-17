import * as T from 'three';
import { useEffect, useRef, useState } from 'react';
type Etat = {
  pression: number;
  masse: number;
  parle: string | null;
  choix: string;
  humeur: string;
  pause: boolean;
};
const couleur = (c: string) => new T.MeshBasicMaterial({ color: c });
export function astre(genre: 'kami' | 'dark' | 'super') {
  const rose = genre === 'kami',
    supernova = genre === 'super',
    sombre = genre === 'dark';
  const corps = new T.Group(),
    face = new T.Group();
  const or = couleur('#ffda85'),
    encre = couleur('#23112f'),
    neige = couleur('#fffdea'),
    lilas = couleur('#dab5ff');
  function forme(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = corps,
  ) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function perle(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    parent: T.Object3D = face,
  ) {
    const o = forme(new T.SphereGeometry(1, 18, 14), m, x, y, z, parent);
    o.scale.set(w, h, d);
    return o;
  }
  const sphere = new T.ShaderMaterial({
    uniforms: {
      base: { value: new T.Color(rose ? '#ff8baf' : sombre ? '#453585' : '#af83fc') },
      bord: { value: new T.Color(rose ? '#ffebae' : sombre ? '#74daff' : '#ffb753') },
      phase: { value: 0 },
    },
    vertexShader:
      'varying vec3 N;varying vec3 P;void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 N;varying vec3 P;uniform vec3 base,bord;uniform float phase;
  void main(){vec3 n=normalize(N);float l=dot(n,normalize(vec3(-.34,.72,.68)));float r=pow(1.-max(0.,n.z),2.);
   float v=sin(P.y*23.+sin(3.*P.x+phase)+.47*sin(11.*P.x-2.*phase));
   vec3 c=base*(.24+.84*smoothstep(-.45,1.,l)+.12*v*smoothstep(.22,.65,abs(P.y)));
   c+=bord*(1.9*r+.18*pow(max(0.,1.-abs(n.y+.68)),6.))+vec3(.95,.83,.88)*pow(max(0.,l),21.);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
  });
  forme(new T.SphereGeometry(1, 56, 36), sphere, 0, 0, 0);
  const orbite = new T.Group();
  corps.add(orbite);
  orbite.rotation.set(1.34, 0, rose ? -0.32 : 0.31, 'ZXY');
  for (const [rayon, e, m] of [
    [1.3, 0.042, rose ? neige : or],
    [1.41, 0.016, rose ? or : lilas],
    [1.48, 0.006, neige],
  ] as const)
    forme(new T.TorusGeometry(rayon, e, 6, 96), m, 0, 0, 0, orbite);
  const lune = perle(or, 1.4, 0, 0, 0.095, 0.095, 0.095, orbite);
  corps.add(face);
  face.position.y = 0.075;
  const yeux: T.Group[] = [];
  for (const d of [-1, 1]) {
    const oeil = new T.Group();
    oeil.position.set(0.344 * d, 0.07, 0.927);
    oeil.rotation.y = d * 0.335;
    face.add(oeil);
    yeux.push(oeil);
    if (supernova) {
      const verre = forme(new T.CylinderGeometry(0.285, 0.285, 0.085, 6), encre, 0, 0, 0, oeil);
      verre.rotation.x = Math.PI / 2;
      forme(new T.TorusGeometry(0.284, 0.024, 6, 6), or, 0, 0, 0.044, oeil);
      forme(new T.BoxGeometry(0.046, 0.32, 0.018), lilas, -0.066, 0, 0.05, oeil).rotation.z = -0.42;
    } else {
      perle(sombre ? neige : encre, 0, 0, 0, 0.105, 0.17, 0.055, oeil);
      perle(sombre ? encre : neige, -0.023, 0.053, 0.051, 0.041, 0.045, 0.02, oeil);
      perle(sombre ? or : neige, 0.037, -0.055, 0.052, 0.017, 0.021, 0.011, oeil);
      if (sombre)
        forme(new T.CapsuleGeometry(0.032, 0.19, 4, 8), or, 0, 0.222, -0.06, oeil).rotation.z = -d * 1.14;
    }
    perle(couleur(rose ? '#f84d81' : '#fa84ac'), d * 0.55, -0.155, 0.806, 0.115, 0.049, 0.043);
  }
  if (supernova) forme(new T.BoxGeometry(0.22, 0.036, 0.035), or, 0, 0.08, 1.01, face);
  const bouche = perle(encre, 0, -0.139, 1.004, 0.095, 0.033, 0.024);
  const langue = perle(couleur('#ff83a3'), 0, -0.17, 1.026, 0.061, 0.012, 0.008);
  if (rose) {
    const fleur = new T.Group();
    fleur.position.set(-0.56, 0.79, 0.43);
    corps.add(fleur);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      perle(neige, 0.16 * Math.sin(a), 0.16 * Math.cos(a), 0, 0.115, 0.19, 0.078, fleur).rotation.z = -a;
    }
    perle(or, 0, 0, 0.083, 0.103, 0.103, 0.09, fleur);
  } else {
    const couronne = new T.Group();
    couronne.position.set(0.29, 1, 0.1);
    couronne.rotation.z = -0.22;
    corps.add(couronne);
    forme(new T.CylinderGeometry(0.325, 0.265, 0.165, 14), or, 0, 0, 0, couronne);
    for (let i = 0; i < 6; i++)
      forme(
        new T.ConeGeometry(0.15, 0.303, 4),
        or,
        0.274 * Math.sin((i * Math.PI) / 3),
        0.19,
        0.274 * Math.cos((i * Math.PI) / 3),
        couronne,
      );
    forme(new T.OctahedronGeometry(0.086), lilas, 0, 0.012, 0.326, couronne);
  }
  return {
    corps,
    anime(t: number, enVoix: boolean, focus: boolean, force: boolean, pose = '') {
      sphere.uniforms.phase!.value = t * 0.35;
      const a = t * 0.56 + (rose ? 0 : 3);
      lune.position.set(1.4 * Math.cos(a), 1.4 * Math.sin(a), 0);
      face.rotation.y = (rose ? 0.21 : sombre ? -0.21 : 0) + 0.07 * Math.sin(a);
      corps.rotation.z = (rose ? -1 : 1) * (0.05 + 0.055 * Math.sin(t * 1.7) + (force ? 0.13 : 0));
      yeux.forEach((o, i) => {
        const ferme = pose === 'dort' || pose === 'baille' || (pose === 'clin' && i === 1);
        o.scale.y = ferme || (!supernova && (t + (rose ? 2 : 0)) % 4.54 > 4.4) ? 0.12 : 1;
      });
      bouche.scale.y = enVoix ? 0.06 + 0.05 * Math.sin(t * 25) : 0.03;
      langue.visible = enVoix;
      orbite.rotation.x = 1.84 + 0.04 * Math.cos(t * 1.6) + (focus ? 0.035 : 0);
    },
  };
}
export function Portraits(etat: Etat) {
  const ref = useRef<HTMLCanvasElement>(null),
    courant = useRef(etat);
  courant.current = etat;
  const [repli, setRepli] = useState(false);
  const seul = !!etat.masse;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      setRepli(true);
      return;
    }
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    camera.position.z = 500;
    const astres = seul ? [astre('super')] : [astre('kami'), astre('dark')];
    for (const a of astres) scene.add(a.corps);
    let w = 0,
      h = 0,
      raf = 0,
      dernier = -100,
      cle = '';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const taille = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
      renderer.setSize(w, h, false);
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      cle = '';
    };
    const obs = new ResizeObserver(taille);
    obs.observe(canvas);
    taille();
    function peindre(now: number) {
      raf = requestAnimationFrame(peindre);
      if (now - dernier < 40 || document.hidden || !h || !w) return;
      dernier = now;
      const e = courant.current,
        fixe = reduce.matches || e.pause,
        t = fixe ? 0 : now / 1000;
      const id = [e.pression, e.choix, e.parle, e.humeur].join('/');
      if (fixe && cle === id) return;
      cle = fixe ? id : '';
      astres.forEach((a, i) => {
        const qui = seul ? 'super' : i ? 'dark' : 'kami',
          parle = e.parle === qui,
          focus = e.choix === qui;
        const r =
          Math.min(w * (seul ? 0.266 : 0.146), h * (seul ? 0.33 : 0.29)) *
          (parle ? 1.09 : focus ? 1.03 : 0.94) *
          (1 - e.pression * 0.27);
        a.corps.scale.setScalar(r);
        a.corps.position.set(
          seul ? 0 : (i ? 1 : -1) * w * 0.25 * (1 - e.pression),
          (seul ? 0 : Math.min(11, h * 0.04)) + (fixe ? 0 : Math.sin(2.2 * t + i * 3) * r * 0.053),
          0,
        );
        a.anime(t, parle && !fixe, focus, parle && /colère|vif|pique|taquin/.test(e.humeur));
      });
      renderer.render(scene, camera);
    }
    function perdu() {
      cancelAnimationFrame(raf);
      setRepli(true);
    }
    canvas.addEventListener('webglcontextlost', perdu);
    peindre(0);
    return () => {
      canvas.removeEventListener('webglcontextlost', perdu);
      cancelAnimationFrame(raf);
      obs.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [seul]);
  return repli ? (
    <div className="nx-plat" aria-hidden>
      {(seul ? ['super'] : ['kami', 'dark']).map((a, i) => (
        <span
          key={a}
          data-qui={a}
          style={{ left: (seul ? 50 : i ? 75 - etat.pression * 25 : 25 + etat.pression * 25) + '%' }}
        >
          {a === 'super' ? '▰‿▰' : a === 'dark' ? '›︿‹' : '•ᴗ•'}
        </span>
      ))}
    </div>
  ) : (
    <canvas className="nx-portraits" ref={ref} aria-hidden />
  );
}
