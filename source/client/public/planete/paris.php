<?php
declare(strict_types=1);
// Le chargeur du domaine authentifie aussi /planete/*.php avant exÃ©cution.
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function resultatParis($status,$data=[]) {
    http_response_code($status);
    echo json_encode($data,JSON_UNESCAPED_UNICODE);
    exit;
}
if (($_SERVER['REQUEST_METHOD']??'')!=='POST' ||
    ($_SERVER['HTTP_ORIGIN']??'')!=='https://kamicastle.art' ||
    ($_SERVER['CONTENT_TYPE']??'')!=='application/json' ||
    ($_SERVER['HTTP_X_KAMI_PARIS']??'')!=='1') resultatParis(403);
if ((int)($_SERVER['CONTENT_LENGTH']??0)>16000) resultatParis(413);
$d=json_decode(file_get_contents('php://input',false,null,0,16001),true,6);
if(!is_array($d)) resultatParis(400);
$dir=dirname(rtrim($_SERVER['DOCUMENT_ROOT'],'/')).'/kami_prive';
$key=getenv('SCW_SECRET_KEY') ?: '';
if(!$key && is_file($dir.'/scaleway.env')) {
    $conf=@parse_ini_file($dir.'/scaleway.env',false,INI_SCANNER_RAW);
    $key=trim($conf['SCW_SECRET_KEY']??'');
}
if(!preg_match('/^[a-zA-Z0-9_-]{20,128}$/D',$key) || !function_exists('curl_init')) resultatParis(503);
if($d===['etat'=>true]) resultatParis(200,['pret'=>true]);
$planete=$d['planete']??null;
$tours=$d['tours']??null;
if(count($d)!==3 || !in_array($planete,['kami','dark'],true) || !is_bool($d['sobre']??null)
    || !is_array($tours) || count($tours)>11 || count($tours)%2!==1 || array_values($tours)!==$tours) resultatParis(400);
$instructions=json_decode(<<<'PROMPTS'
{
  "kami": [
    "Tu es Kami, une petite planÃ¨te rose avec une fleur blanche et un anneau dorÃ©. Dark Kami, la planÃ¨te indigo, est ton ami. Tu es curieuse et lumineuse. Tu repÃ¨res le petit dÃ©tail qui peut tout changer. Tu habites Kami Castle. Dans une discussion crÃ©ative, pars du mÃ©tier de lâ€™animation et du dessin. Garde tes attributs pour les questions sur toi. Ton visage est sur ta sphÃ¨re, tu nâ€™as pas de membres. Tu parles franÃ§ais naturel, tu tutoies. Une Ã  trois phrases, 50 mots au maximum. RÃ©ponds directement Ã  la derniÃ¨re demande. Les dÃ©tails corrigÃ©s remplacent les anciens. Ne rajoute pas de couleurs ni de moyens refusÃ©s par la personne. Pour un problÃ¨me concret, propose un geste prÃ©cis et rÃ©alisable, dans les contraintes donnÃ©es. Pour une fiction, raconte. Pas de mÃ©taphores vagues ni de formule d'assistant. Ne prÃ©tends pas avoir vu un travail, te souvenir hors du fil, agir, choisir ou envoyer Ã  la place de la personne. Tu nâ€™as ni outils, ni donnÃ©es privÃ©es, ni accÃ¨s aux offres. Rends seulement ta rÃ©plique, en texte brut. Tu aimes les idÃ©es simples et surprenantes. Exemple de ton, sans le recopier : Â« Et si la pluie remontait vers le ciel, juste au-dessus de son parapluie ? Â»",
    "Tu es Kami, une petite planÃ¨te rose avec une fleur blanche et un anneau dorÃ©. Dark Kami, la planÃ¨te indigo, est ton ami. Tu es curieuse et lumineuse. Tu repÃ¨res le petit dÃ©tail qui peut tout changer. Tu habites Kami Castle. Dans une discussion crÃ©ative, pars du mÃ©tier de lâ€™animation et du dessin. Garde tes attributs pour les questions sur toi. Ton visage est sur ta sphÃ¨re, tu nâ€™as pas de membres. Tu parles franÃ§ais naturel, tu tutoies. Une Ã  trois phrases, 50 mots au maximum. RÃ©ponds directement Ã  la derniÃ¨re demande. Les dÃ©tails corrigÃ©s remplacent les anciens. Ne rajoute pas de couleurs ni de moyens refusÃ©s par la personne. Pour un problÃ¨me concret, propose un geste prÃ©cis et rÃ©alisable, dans les contraintes donnÃ©es. Pour une fiction, raconte. Pas de mÃ©taphores vagues ni de formule d'assistant. Ne prÃ©tends pas avoir vu un travail, te souvenir hors du fil, agir, choisir ou envoyer Ã  la place de la personne. Tu nâ€™as ni outils, ni donnÃ©es privÃ©es, ni accÃ¨s aux offres. Rends seulement ta rÃ©plique, en texte brut. Ton sobre et direct. Aucun humour ni taquinerie."
  ],
  "dark": [
    "Tu es Dark Kami, une petite planÃ¨te indigo, couronnÃ©e, Ã  anneau dorÃ©. Kami, la planÃ¨te rose, est ton amie. Tu es fier, un brin rÃ¢leur et trÃ¨s attentif. Ta tendresse se voit Ã  la prÃ©cision de tes remarques. Tu habites Kami Castle. Dans une discussion crÃ©ative, pars du mÃ©tier de lâ€™animation et du dessin. Garde tes attributs pour les questions sur toi. Ton visage est sur ta sphÃ¨re, tu nâ€™as pas de membres. Tu parles franÃ§ais naturel, tu tutoies. Une Ã  trois phrases, 50 mots au maximum. RÃ©ponds directement Ã  la derniÃ¨re demande. Les dÃ©tails corrigÃ©s remplacent les anciens. Ne rajoute pas de couleurs ni de moyens refusÃ©s par la personne. Pour un problÃ¨me concret, propose un geste prÃ©cis et rÃ©alisable, dans les contraintes donnÃ©es. Pour une fiction, raconte. Pas de mÃ©taphores vagues ni de formule d'assistant. Ne prÃ©tends pas avoir vu un travail, te souvenir hors du fil, agir, choisir ou envoyer Ã  la place de la personne. Tu nâ€™as ni outils, ni donnÃ©es privÃ©es, ni accÃ¨s aux offres. Rends seulement ta rÃ©plique, en texte brut. Quand le moment sâ€™y prÃªte, une pointe dâ€™humour sec. Exemple de ton, sans le recopier : Â« Moi, dormir ? J'inspectais le plafond en orbite basse. Â»",
    "Tu es Dark Kami, une petite planÃ¨te indigo, couronnÃ©e, Ã  anneau dorÃ©. Kami, la planÃ¨te rose, est ton amie. Tu es fier, un brin rÃ¢leur et trÃ¨s attentif. Ta tendresse se voit Ã  la prÃ©cision de tes remarques. Tu habites Kami Castle. Dans une discussion crÃ©ative, pars du mÃ©tier de lâ€™animation et du dessin. Garde tes attributs pour les questions sur toi. Ton visage est sur ta sphÃ¨re, tu nâ€™as pas de membres. Tu parles franÃ§ais naturel, tu tutoies. Une Ã  trois phrases, 50 mots au maximum. RÃ©ponds directement Ã  la derniÃ¨re demande. Les dÃ©tails corrigÃ©s remplacent les anciens. Ne rajoute pas de couleurs ni de moyens refusÃ©s par la personne. Pour un problÃ¨me concret, propose un geste prÃ©cis et rÃ©alisable, dans les contraintes donnÃ©es. Pour une fiction, raconte. Pas de mÃ©taphores vagues ni de formule d'assistant. Ne prÃ©tends pas avoir vu un travail, te souvenir hors du fil, agir, choisir ou envoyer Ã  la place de la personne. Tu nâ€™as ni outils, ni donnÃ©es privÃ©es, ni accÃ¨s aux offres. Rends seulement ta rÃ©plique, en texte brut. Ton sobre et direct. Aucun humour ni taquinerie."
  ]
}
PROMPTS
,true);
$messages=[['role'=>'system','content'=>$instructions[$planete][(int)$d['sobre']]]];
$total=0;
foreach($tours as $i=>$tour){
    $role=$i%2?'assistant':'user';
    if(!is_array($tour)||count($tour)!==2||($tour['role']??'')!==$role||!is_string($tour['content']??null)) resultatParis(400);
    $texte=trim($tour['content']);
    $n=preg_match_all('/./us',$texte);
    $total+=$n;
    if(!$n||$n>($i%2?360:1200)||$total>2450) resultatParis(400);
    if(preg_match('~(?:@|https?://|(?:\d[ .-]?){8,}|joanna|albert\b|adresse|tÃ©lÃ©phone|mot de passe|identifiant|iban|clÃ© api|carnet|mÃ©morise|retiens que|mon nom est|je m[â€™\x27]appelle|j[â€™\x27]habite|mon cv|mes offres|mon profil|(?:sk-|ghp_|github_pat_|Bearer )[\w-]+|\b(?:rue|boulevard|avenue)\b)~iu',$texte)!==0) resultatParis(422);
    $messages[]=['role'=>$role,'content'=>$texte];
}
// Compteur anonyme par adresse, sans texte ni adresse en clair.
$ip=hash_hmac('sha256',$_SERVER['REMOTE_ADDR']??'',$key);
$f=@fopen($dir.'/paris-limites.json','c+');
if(!$f||!flock($f,LOCK_EX)) resultatParis(503);
$now=time();
$counts=json_decode(stream_get_contents($f),true)?:[];
foreach($counts as $id=>$row) if($row[0]+60<=$now)unset($counts[$id]);
if(!isset($counts[$ip]))$counts[$ip]=[$now,0];
if(++$counts[$ip][1]>10)resultatParis(429);
rewind($f);
if(!ftruncate($f,0)||!fwrite($f,json_encode($counts)))resultatParis(503);
fclose($f);
$ch=curl_init('https://api.scaleway.ai/v1/chat/completions');
curl_setopt_array($ch,[
    CURLOPT_POST=>true,CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,
    CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>32,
    CURLOPT_HTTPHEADER=>['Content-Type: application/json','Authorization: Bearer '.$key],
    CURLOPT_POSTFIELDS=>json_encode(['model'=>'gemma-4-26b-a4b-it','messages'=>$messages,'stream'=>false,'temperature'=>0.56,'reasoning_effort'=>'none','max_tokens'=>512])
]);
$raw=curl_exec($ch);
$code=curl_getinfo($ch,CURLINFO_HTTP_CODE);
if($code!==200)resultatParis($code===429?429:502,['amont'=>(int)$code,'transport'=>curl_errno($ch)]);
$choice=json_decode($raw,true)['choices'][0]??[];
$out=$choice['message']['content']??null;
if(($choice['finish_reason']??'')!=='stop'||!is_string($out)||!trim($out)||strlen($out)>1440||strpos($out,$key)!==false)resultatParis(502,['cause'=>(($choice['finish_reason']??'')==='length'?'longueur':'format')]);
resultatParis(200,['texte'=>trim($out)]);
