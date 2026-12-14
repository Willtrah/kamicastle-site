/** Petites scènes d'improvisation en français, limitées au fil ouvert.
 * Les fragments viennent de la conversation, jamais du carnet ni du catalogue. */
export type Recit = {
  sujet: string;
  detail: string;
  lieu?: string;
  nom?: string;
  suite?: string;
  etape: number;
};

export function improviser(question: string, phrase: string, precedent?: Recit) {
  const net = question.trim().replace(/[.!?…]+$/, '').trim().slice(0, 230);
  if (/^(stop|arrete|laisse tomber|on change|autre sujet|oublie|bonne nuit|au revoir|salut|merci|ca va|bonjour|tu dors|parlons d autre chose)\b/.test(phrase)) return;
  if (/\b(offres?|travail|emploi|candidature|boulot|postuler|recrute|recrutement|annonces?|salaire|cv|teletravail|contrat|stage|cdi|cdd|jobs?)\b/.test(phrase)) return;
  const debut = net.match(/^(?:j['’]ai (?:inventé|imaginé|créé)|j['’]imagine|imagine|dans mon histoire[,]? il y a|mon idée[,]? c['’]est)\s+(un[e]? [\p{L}’'-]+)(.*)$/iu);
  if (debut && !/^une? (?:histoire|aventure|conte|dessin|offre|annonce|studio|cv)\b/i.test(debut[1]!)) {
    const sujet = debut[1]!, detail = debut[2]!.trim();
    const texte = /\b(peur du vide|vertige|peur des hauteurs)\b/.test(phrase)
      ? 'Alors je pose la caméra au ras du sol. Le vide, on le découvrira avec ton personnage. Où commence la scène ?'
      : /^(une ville|un village|une cité|une maison|un château)$/i.test(sujet)
        ? 'Question capitale pour ' + sujet + ' comme ça. Qu’est-ce qui tient tout le monde éveillé la nuit ?'
        : '« ' + sujet + ' ' + detail + ' »… Bon, j’ai rouvert les deux yeux. Où est-ce que tu places la première scène ?';
    return { texte, recit: { sujet, detail, etape: 0 } as Recit };
  }
  if (!precedent) return;
  if (/^(on invente une histoire|une autre histoire|on recommence|recommence|nouvelle histoire|j ai dessine)\b/.test(phrase)) return;
  const r = { ...precedent };
  const reponse = (texte: string) => ({ texte, recit: r });
  const scene = () => [r.sujet,r.detail,r.lieu].filter(Boolean).join(' ');
  const correction = net.match(/^(?:non[, ]+|finalement[, ]+|en fait[, ]+)?(?:remplace|change)\s+(.+?)\s+(?:par|en)\s+(.+)$/i);
  if (correction) {
    const ancien = correction[1]!.replace(/^(?:la |le |une? |l['’])/i, '').toLowerCase();
    const nouveau = correction[2]!;
    if (!ancien || !scene().toLowerCase().includes(ancien)) return reponse('Je ne retrouve pas ce détail dans la scène. Tu veux remplacer quoi exactement ?');
    for (const k of ['sujet','detail','lieu'] as const) {
      const t = r[k];
      if (!t) continue;
      const i = t.toLowerCase().indexOf(ancien);
      if (i < 0) continue;
      const avant = t.slice(0,i);
      r[k] = (/^(une? |la |le |l['’])/i.test(nouveau) ? avant.replace(/\b(?:une? |la |le |l['’])$/i,'') : avant) + nouveau + t.slice(i+ancien.length);
    }
    return reponse('Je refais le plan. ' + scene() + '. On garde la même lumière ?');
  }
  const nom = net.match(/^(?:(?:il|elle) s['’]appelle|son nom est|je l['’]appelle|appelons[- ](?:le|la))\s+([\p{L}’ -]{1,32})$/iu);
  if (nom) {
    r.nom = nom[1];
    return reponse(r.nom + '… D’accord. Qu’est-ce qui pourrait faire changer ses plans en une seule seconde ?');
  }
  if (/\b(resume|raconte depuis le debut|notre histoire|tu te rappelles|tu te souviens|ou en est|ou en etait|quel est son nom|comment (?:il|elle) s appelle)\b/.test(phrase))
    return reponse('J’ai gardé le fil. ' + scene() + '.' + (r.nom ? ' Nom retenu pour la scène — ' + r.nom + '.' : '') + (r.suite ? ' Dernier détail — « ' + r.suite + ' ».' : ''));
  if (/\b(electricite|energie|courant)\b/.test(phrase) && /\b(ville|village|cité)\b/i.test(r.sujet))
    return reponse('Pour ' + scene() + ', je dessinerais des éoliennes en forme de fleurs. À chaque rafale, une rue s’allume. Évidemment, la première alimenterait mon observatoire.');
  if (/\b(continue|improvise|a toi|la suite|une idee|tu proposes quoi)\b/.test(phrase)) {
    const idees = [
      'Un bruit de pas. La caméra descend… C’est l’ombre qui s’est mise à marcher toute seule. On la suit ?',
      'Je glisse une minuscule porte dans le décor. De l’autre côté, exactement la même scène, cinq minutes plus tard. Qui regarde en premier ?',
      'Le soleil s’éteint. Un petit mot apparaît dans le ciel. « De retour dans dix minutes. » Tiens, je le comprends, celui-là.',
    ];
    return reponse((r.nom ? 'Plan serré sur ' + r.nom : 'Retour sur ' + r.sujet) + '. ' + idees[r.etape++ % idees.length]);
  }
  if (/^(?:dans|sur|sous|au|aux|en haut|tout en haut|devant|chez|au-dessus|près de|à côté|à )\b/i.test(net)) {
    r.lieu = net;
    return reponse(/\btour\b/.test(phrase) && /vertige|peur du vide|hauteurs/i.test(r.detail)
      ? 'Une tour ? Pour quelqu’un qui a le vertige ? Je veux connaître le responsable du déménagement.'
      : 'Je vois le premier plan. ' + scene() + '. Qu’est-ce qui bouge en premier ?');
  }
  if (/\?|^(je |j |tu |on |salut|demain|dis moi|ouvre|va |emmene|quelle|qui |comment )/.test(phrase)) return;
  if (!/^(il |elle |sa |son |ses |un |une |le |la |les |c est |oui |non |alors |puis |parce que |et |ensuite |ils |elles )/.test(phrase)) return;
  r.suite = net;
  if (/\b(yeux|regard)\b/.test(phrase)) return reponse('Un reflet dans les yeux, et on aperçoit déjà la suite avant de changer de plan. Tu y mettrais quoi ?');
  if (/\bascenseur\b/.test(phrase) && r.lieu && /tour/i.test(r.lieu))
    return reponse('Un ascenseur ! Voilà qui règle le problème de la tour. Moi, j’aurais flotté, mais j’admets que cette solution a du style.');
  if (/\b(grand mere|grand-mere|mamie)\b/.test(phrase))
    return reponse('La grand-mère entre en scène… Elle avait prévu le coup ou elle improvise autant que nous ?');
  const relances = [
    'Quel détail du décor pourrait nous le faire comprendre sans dialogue ?',
    'Je garderais une seconde de silence juste après. Qui réagit en premier ?',
    'Et si on voyait la suite à travers le regard de quelqu’un d’autre ?',
  ];
  return reponse('« ' + net.slice(0,90) + ' »… ' + relances[r.etape++ % relances.length]);
}
