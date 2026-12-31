// Les animations lisent le cache, jamais le stockage synchrone à chaque image.
type Cle = 'kami-couronne-roi'|'kami-roi-vaincu'|'kami-cape-ancree'|'kami-solaires'|'kami-definition-basse';
const memoire = new Map<Cle,string|null>();
export function equipement(cle:Cle) {
  if(!memoire.has(cle)){
    try { memoire.set(cle,localStorage.getItem(cle)); }
    catch { memoire.set(cle,null); }
  }
  return memoire.get(cle);
}
export function equiper(cle:Cle,valeur:'0'|'1'){
  memoire.set(cle,valeur);
  try { localStorage.setItem(cle,valeur); return true; }
  catch { return false; }
}
if(typeof window!=='undefined') window.addEventListener('storage',e=>{
  if(e.key===null) memoire.clear();
  else memoire.delete(e.key as Cle);
});
