/**
 * Traits lexicaux français complémentaires aux plongements multilingues.
 * Ils sont centrés et pondérés par apprentissage au même titre que E5.
 * Aucun trait n'impose une classe ou une action. Ordre commun au CPU et au navigateur.
 */
const indices = [
  /\?|\b(?:quoi|qui|quels?|quelles?|comment|pourquoi|combien)\b/,
  /^(?:je |j'|mon |ma |mes |moi )/,
  /\b(?:tu|toi|tes|ton|ta|te)\b/,
  /\b(?:pas|sans|aucun|aucune|zero|rien|jamais|ni)\b/,
  /\b(?:silenc|muet|chut|taire|tais|son coupe|mot\b|bavard)/,
  /\b(?:reparl|parl|voix|discussion|conversation|dialogue|micro|reponds)/,
  /\b(?:repren|leve|recommenc|revien|retour|fini|arrete|maintenant|a nouveau|tu peux|droit de|remets)/,
  /\b(?:rire|rigol|gag|blagu|plaisant|vanne|humour|drole|comique|taquin|souri)/,
  /\b(?:serieu|sobre|factuel|neutre|concentr|professionnel|direct|ton\b)/,
  /\b(?:compagn|ensemble|bavard|papot|raconte|discut|cause|causons)/,
  /\b(?:entend|ecout|la\b|presence|present|toujours|encore|recois|connecte)/,
  /\b(?:carnet|memoi|memor|prefer|souvi|retenu|retiens|registre|note\b|noter|rappelle)/,
  /^(?:garde|retiens|inscris|note|ajoute|memorise|enregistre|efface|retire|supprime|oublie|modifie|remplace|rectifie|corrige|change)\b/,
  /\b(?:avis|opinion|penses?|trouves?|verdict|evalu|jug|conseil|critique|sur (?:dix|cent|vingt|\d+))/,
  /\b(?:refus|reje|recal|declin|negati|elimin|ecart|non\b|echec|ferme|retenu|selectionn)/,
  /\b(?:attend|attent|nouvelle|delai|retour|reponse|guett|patient|verdict|repondu)/,
  /\b(?:annul|decommand|n'aura pas|reporte|supprime|tombe a l'eau|plus lieu)/,
  /\b(?:jury|studio|commission|concours|festival|residence|dossier|candidature|selection|envoi)/,
  /\b(?:fini|fin\b|finir|termine|boucl|achev|clos|clotur|page|chapitre|referme|regle|resolu)/,
  /\b(?:enfin|reussi|marche|fonctionne|debloqu|abouti|obtenu|decroch|mieux|victoire|respire|trouve|libre|retrouve)/,
  /\b(?:problem|bloqu|coinc|cloch|rate|plat|diffic|gene|manque|bizarre|trop|mal\b|ecras|etouff)/,
  /\b(?:peur|trac|angoiss|nerve|paniqu|inquiet|trembl|dout|stress|flippe|ventre|gorge|boule|terrifi|appreh)/,
  /\b(?:porte|entree|acces|interdit|ouvr|ferme|entre|passage|cle|verrou|castle|chateau|salle)/,
  /\b(?:rose|roug|adorable|mignon|craquant|chou|joli|gentil|cute|charmant|compliment)/,
  /\b(?:pars|vas|partir|parti|file|quitt|depart|bagage|valise|voyage|emmene|fui)/,
  /\b(?:dor[stm]|sommeil|sieste|reveil|ronfle|baill|endorm|assoupi|debout|eveill|somnol)/,
  /\b(?:repos|pause|souffl|calme|tranquil|stop|repose|detente|coupe|souffler|moment|minutes?|ralenti)/,
  /\b(?:range|rangement|trie|tri\b|organis|class|archiv|enregistr|sauvegard|copie|nettoi|ordon|sauve|dossier)/,
  /\b(?:celui|celle|truc|machin|autre|pareil|idem|ca\b|la bas|comme avant|meme chose)/,
  /\b(?:dessin|couleur|encre|crayon|table|papier|feutre|pein|pinceau|atelier|bureau|fenetre|pluie|cafe|matin|soleil|odeur|lumiere)/,
  /\b(?:plan|image|personnage|decor|scene|fond|ombre|cadrage|animation|silhouette|contraste|rythme|lecture|trait|relief|rendu)/,
  /\b(?:aller|va|vole|teleport|emmen|condui|transport|saute|amene|rejoin|destination)/,
];
export function completerE5(vecteur: Float32Array, texte: string): Float32Array {
  const fr = texte.trim().normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase();
  const x = new Float32Array(vecteur.length + indices.length);
  x.set(vecteur);
  indices.forEach((re, i) => {
    if (re.test(fr)) x[vecteur.length + i] = 0.22;
  });
  return x;
}
