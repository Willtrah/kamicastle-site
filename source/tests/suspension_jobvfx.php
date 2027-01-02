<?php
declare(strict_types=1);
// Aucune extension réseau. Les seuls transports et réponses sont ceux de ce fichier.
if (PHP_SAPI !== 'cli' || extension_loaded('curl') || function_exists('gethostbyname') || ini_get('allow_url_fopen')) {
    throw new RuntimeException('Employer verifier.ps1 en mode isolé.');
}
define('KAMI_SANS_RUN', true);
set_error_handler(static function ($n,$m,$f,$l) { throw new ErrorException($m,0,$n,$f,$l); });
require __DIR__.'/../client/public/veille/veille.php';
$n = 0;
function preuve_jobvfx(bool $ok, string $test): void {
    global $n;
    if (!$ok) throw new RuntimeException($test);
    echo (++$n).' · '.$test.PHP_EOL;
}

foreach (['CURLOPT_URL','CURLOPT_RETURNTRANSFER','CURLOPT_FOLLOWLOCATION','CURLOPT_CONNECTTIMEOUT',
    'CURLOPT_TIMEOUT','CURLOPT_USERAGENT','CURLOPT_ENCODING','CURLOPT_HTTPHEADER','CURLOPT_RANGE',
    'CURLOPT_POST','CURLOPT_POSTFIELDS','CURLINFO_RESPONSE_CODE','CURLINFO_EFFECTIVE_URL','CURLINFO_REDIRECT_URL'] as $k => $nom) {
    define($nom, $k + 1);
}
if (!function_exists('gethostbyname')) {
    function gethostbyname($h) {
        if ($h !== 'studio.example') throw new RuntimeException('Résolution DNS imprévue');
        return '8.8.8.8'; // Valeur factice. Aucun accès réseau.
    }
}
$visites = $pagesSimulees = [];
if (!extension_loaded('curl')) {
    function curl_multi_init() { return (object)['file'=>[]]; }
    function curl_init() { return new stdClass; }
    function curl_setopt_array($ch,$o) {
        if (($o[CURLOPT_FOLLOWLOCATION] ?? true) !== false) throw new RuntimeException('Suivi automatique');
        $ch->url = $o[CURLOPT_URL];
    }
    function curl_multi_add_handle($mh,$ch) {
        global $visites, $pagesSimulees;
        if (hote_de($ch->url)!=='studio.example' || !isset($pagesSimulees[$ch->url]))
            throw new RuntimeException('Requête imprévue');
        $visites[] = $ch->url;
        $ch->rep = $pagesSimulees[$ch->url];
        $mh->file[] = $ch;
    }
    function curl_multi_exec($mh,&$actif) { $actif = 0; }
    function curl_multi_info_read($mh) {
        $ch = array_shift($mh->file);
        return $ch ? ['handle'=>$ch,'result'=>0] : false;
    }
    function curl_getinfo($ch,$champ) {
        return match ($champ) {
            CURLINFO_RESPONSE_CODE => $ch->rep[0],
            CURLINFO_REDIRECT_URL => $ch->rep[1],
            CURLINFO_EFFECTIVE_URL => $ch->url,
        };
    }
    function curl_multi_getcontent($ch) { return $ch->rep[2] ?? ''; }
    function curl_multi_remove_handle($mh,$ch) {}
    function curl_multi_close($mh) {}
    function curl_multi_select($mh,$t) { return 1; }
}

$bloc = 'https://jobvfx.com/jobs/temoin/';
$alias = 'https://studio.example/jobs/alias';
$inter = 'https://studio.example/jobs/etape';
$ok = 'https://studio.example/jobs/ok';
$meta = 'https://studio.example/jobs/meta';
$pagesSimulees = [
    $alias=>[302,$inter], $inter=>[307,$bloc], $ok=>[200,'','Annonce témoin'],
    $meta=>[200,'','<meta http-equiv="refresh" content="0;url='.$bloc.'">'],
];
$HOTES_DYN['studio.example'] = true;
$etat = source_jobvfx();
preuve_jobvfx($etat['offres'] === [] && $etat['etat']['statut'] === 'non_configuree'
    && $etat['etat']['derniereVerification'] === null && $etat['etat']['nbOffres'] === 0
    && str_contains($etat['etat']['message'], 'suspendue'), 'Suspension explicite sans relevé simulé');
foreach ([$bloc, 'https://WWW.JobVFX.Com./jobs/7/', 'https://a.b.jobvfx.com:443/x', 'https://jobvfx%2ecom/x'] as $u) {
    $HOTES_DYN[hote_de($u)] = true;
    preuve_jobvfx(!hote_autorise($u) && sans_visite('', $u) && !autoriser_hote_externe($u)
        && http_get($u)['code'] === 0 && http_get_entetes($u,[])['code'] === 0
        && http_multi([$u],1,1,[],false)[$u]['code'] === 0
        && http_multi_post_json($u,['test'=>[]])['test']['code'] === 0
        && derouler_lien($u) === null, 'Blocage direct y compris hôte dynamique, DNS et en-têtes');
}
preuve_jobvfx(!$visites && sans_visite('jobvfx',$ok) && !kami_jobvfx_suspendu('https://autrejobvfx.com/jobs/1')
    && !kami_jobvfx_suspendu('https://studio.example/?nom=jobvfx.com'), 'Ni accès au domaine ni blocage par simple sous-chaîne');
[$pris, $raison] = reprise_verifier(['urlOrigine'=>$bloc]);
preuve_jobvfx(!$pris && !$visites, 'Reprise historique sans visite de la source suspendue');
$r = http_multi([$alias,$ok,$bloc]);
preuve_jobvfx($visites===[$alias,$ok,$inter] && !empty($r[$alias]['suspendue']) && $r[$alias]['code']===0
    && $r[$ok]['code']===200 && $r[$bloc]['code']===0, 'Redirection à deux sauts bloquée, autre offre lisible');
$visites = [];
preuve_jobvfx(derouler_lien($meta)===null && $visites===[$meta], 'Redirection écrite dans la page non suivie');
$visites = [];
$pagesSimulees[$inter] = [301,$ok];
preuve_jobvfx(http_get($alias)['code']===200 && $visites===[$alias,$inter,$ok], 'Redirection HTTPS autorisée conservée');
$visites = [];
preuve_jobvfx(http_multi([$alias],1,10,['Accept: application/json'])[$alias]['code']===302 && $visites===[$alias],
    'Aucun rejeu des en-têtes personnalisés');
$visites = [];
preuve_jobvfx(http_multi_post_json($alias,['a'=>[]],1,10,true)['a']['code']===302 && $visites===[$alias],
    'POST sans redirection même sur demande');
$visites = [];
$pagesSimulees[$inter] = [308,$alias];
preuve_jobvfx(http_get($alias)['code']===0 && count($visites)===5, 'Boucle arrêtée après quatre sauts');
$visites = [];
$pagesSimulees[$inter] = [302,$bloc];

$PRIVE = $STATIQUE = sys_get_temp_dir().'/suspension-'.bin2hex(random_bytes(6));
mkdir($PRIVE,0700,true);
$SNAPSHOT = $PRIVE.'/snapshot.json';
$SNAPSHOT_BAK = $PRIVE.'/snapshot.bak.json';
$VERROU = $PRIVE.'/verrou.lock';
$instant = '2026-10-25T18:00:00Z';
$offre = ['id'=>'jobvfx-temoin','origine'=>'reelle','titre'=>'Animation témoin','entreprise'=>'Studio fictif',
    'urlOrigine'=>$bloc, 'datePublication'=>'2026-10-24','dateCollecte'=>$instant,'description'=>'Texte témoin',
    'lieu'=>['ville'=>'Paris','pays'=>'France','codePays'=>'FR'],'contacts'=>[],
    'sources'=>[['sourceId'=>'jobvfx','nom'=>'JobVFX','url'=>$bloc,'vuLe'=>$instant]]];
$archive = array_merge($offre,['id'=>'jobvfx-archive','urlOrigine'=>$bloc.'archive']);
$avant = ['version'=>1,'maj'=>$instant,'offres'=>[$offre],'sources'=>[],'historique'=>[$archive],
    'suivi'=>['jobvfx-temoin'=>['premiereVue'=>$instant,'dernierOk'=>$instant,'valableJusqua'=>null]]];
try {
    ecrire_json($STATIQUE.'/annonces_ecartees.json',['ids'=>[],'retraits'=>[]]);
    ecrire_json($STATIQUE.'/historique_initial.json',['offres'=>[]]);
    ecrire_json($SNAPSHOT,$avant);
    ecrire_json($SNAPSHOT_BAK,$avant);
    $empreinte = hash_file('sha256',$SNAPSHOT);
    $pages = [];
    foreach ([$bloc,$alias] as $u) $pages[hash('sha256',$u)] = ['statut'=>'a_confirmer','url'=>$u,
        'raison'=>'Premier constat','verifieLe'=>$instant,'echecsConsecutifs'=>1];
    ecrire_json($PRIVE.'/controle-liens.json',['passage'=>0,'pages'=>$pages]);
    $controle = controler_liens_si_libre();
    preuve_jobvfx($controle['ok'] && $controle['verifies']===0 && $visites===[$alias,$inter]
        && lire_json($PRIVE.'/controle-liens.json',[])['pages']===$pages, 'Contrôleur sans nouveau verdict, nouvelle date ni seconde erreur');
    preuve_jobvfx(hash_file('sha256',$SNAPSHOT)===$empreinte && hash_file('sha256',$SNAPSHOT_BAK)===$empreinte,
        'Instantané et sauvegarde inchangés');
    $visites = [];
    preuve_jobvfx(chercher_adresses_publiees([$offre])===[$offre] && verifier_liens([$offre])===[$offre]
        && !$visites, 'Fiche et coordonnées préservées, aucune requête de complément');
    $apres = kami_preparer_catalogue($avant,['version'=>1,'maj'=>maintenant(),'offres'=>[],
        'sources'=>[$etat['etat']], 'historique'=>kami_historique($avant['historique'],$avant['offres'],[]), 'suivi'=>[]]);
    preuve_jobvfx(in_array('jobvfx-temoin',array_column(kami_actives($apres),'id'),true)
        && in_array('jobvfx-archive',array_column($apres['historique'],'id'),true),
        'Annonce active et archive toujours consultables après collecte vide');
    preuve_jobvfx($apres['suivi']['jobvfx-temoin']['dernierOk']===$instant
        && kami_dernier_ok($offre+['_absente'=>true], $instant,maintenant())===$instant,
        'Aucune actualisation fictive de la dernière lecture');
} finally {
    foreach (glob($PRIVE.'/*') ?: [] as $f) if (is_file($f)) unlink($f);
    rmdir($PRIVE);
}
