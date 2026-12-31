// Coordonnées BnF (cb152742721). Équations solaires NOAA, temps en UTC.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const rad = Math.PI / 180;
const latitude = (46 + 11/60 + 37/3600) * rad;
const longitude = 6 + 13/60 + 56/3600;
const horloge = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
function rampe(x: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return u*u*(3-2*u);
}

export function soleilAnnemasse(instant: number) {
  const date = new Date(instant);
  const an = date.getUTCFullYear();
  const debut = Date.UTC(an,0,1);
  const minutes = date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const g = 2*Math.PI*(instant-debut-43200000)/(Date.UTC(an+1,0,1)-debut);
  const eq = 229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)
    -.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const decl = .006918-.399912*Math.cos(g)+.070257*Math.sin(g)
    -.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const angle = ((minutes+eq+4*longitude)/4-180)*rad;
  const sud = Math.sin(latitude)*Math.cos(decl)*Math.cos(angle)-Math.cos(latitude)*Math.sin(decl);
  const est = -Math.cos(decl)*Math.sin(angle);
  const haut = Math.sin(latitude)*Math.sin(decl)+Math.cos(latitude)*Math.cos(decl)*Math.cos(angle);
  const altitude = Math.asin(haut)/rad;
  const matin = est > 0;
  const phase = altitude < -18 ? 'Nuit'
    : altitude < -12 ? (matin?'Aube astronomique':'Crépuscule astronomique')
    : altitude < -6 ? (matin?'Aube nautique':'Crépuscule nautique')
    : altitude < -.833 ? (matin?'Aube civile':'Crépuscule civil')
    : altitude < 1 ? (matin?'Lever du soleil':'Coucher du soleil')
    : altitude < 6 ? 'Heure dorée' : 'Jour';
  // Axe +X vers l’est, +Z vers le sud. Le crépuscule garde une partie
  // de la lumière diffuse après le passage du disque sous l’horizon.
  return { phase, heure:horloge.format(date), altitude, est, haut, sud,
    disque:rampe(altitude,-.833,.2), etoiles:1-rampe(altitude,-14,-2),
    jour:rampe(altitude,-9,9), or:rampe(altitude,-9,-1)*(1-rampe(altitude,0,13)) };
}
