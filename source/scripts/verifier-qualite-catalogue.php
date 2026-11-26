<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(2);
define('KAMI_SANS_RUN',true);
require __DIR__.'/../client/public/veille/veille.php';
$dir = sys_get_temp_dir().'/kami-qualite-'.bin2hex(random_bytes(6)); mkdir($dir,0700);
$PRIVE=$dir; $STATIQUE=$dir; $SNAPSHOT=$dir.'/snapshot.json';
function exiger(bool $valeur,string $msg): void { if (!$valeur) throw new RuntimeException($msg); }
function collection(int $n): array {
    $s=['offres'=>[],'suivi'=>[],'sources'=>[],'maj'=>maintenant(),'historique'=>[]];
    for ($i=0;$i<$n;$i++) {
        $id='test-'.$i;
        $s['offres'][]=['id'=>$id,'origine'=>'reelle','titre'=>'Illustratrice '.$i,'entreprise'=>'Studio Test','lieu'=>['ville'=>'Lyon','codePays'=>'FR'],'urlOrigine'=>'https://studio.test/poste/'.$i,'sources'=>[['sourceId'=>'studio']]];
        $s['suivi'][$id]=['dernierOk'=>gmdate('c',time()-86400)];
    }
    return $s;
}
try {
    foreach ([[649,496],[419,309]] as [$a,$b]) {
        $ancien=collection($a);$nouveau=collection($b);$v=kami_preparer_catalogue($ancien,$nouveau);
        exiger(count($v['offres'])===$a && $v['qualite']['incidentOuvert'] && count($v['aReverifier'])===$a-$b,'Collecte partielle destructive.');
    }
    $ancien=collection(8);$c=collection(5);$ancien['suivi']['test-5']['valableJusqua']='2020-01-01';
    $ancien['suivi']['test-6']['dernierOk']='2020-01-01'; $v=kami_preparer_catalogue($ancien,$c);
    exiger(count($v['offres'])===6 && isset($v['aReverifier']['test-6']) && !isset($v['aReverifier']['test-5']),'Date de fin ou absence ancienne.');
    $offre=$ancien['offres'][0];$offre['sources'][0]['sourceId']='careerjet';$offre['urlOrigine']='https://jobviewtrack.com/v2/exemple';$offre['datePublication']='2026-11-12';
    $b=$offre;$b['id']='autre';$b['urlOrigine'].='2';exiger(kami_stabiliser_ids([$offre],[$b],[])[0]['id']===$offre['id'],'Identité de suivi instable.');
    $b['lieu']['ville']='Lille';exiger(kami_stabiliser_ids([$offre],[$b],[])[0]['id']==='autre','Postes confondus.');
    ecrire_json($SNAPSHOT,$ancien);kami_publier_catalogue($ancien,$c);exiger(is_file($dir.'/catalogue-reference.json') && is_file($dir.'/offres.json'),'Sauvegarde et secours.');
    $preuve=file_get_contents($dir.'/catalogue-reference.json');
    $simple=collection(8); $amoindri=collection(7); kami_publier_catalogue($simple,$amoindri);
    exiger(file_get_contents($dir.'/catalogue-reference.json')===$preuve,'Référence remplacée pendant une absence isolée.');
    require_once __DIR__.'/suivre-archives.php';
    $temoin=collection(3)['offres'];$remplacement=$temoin[0];$remplacement['id']='remplace';
    $fermetures=[hash('sha256',$temoin[1]['urlOrigine'])=>['statut'=>'retiree']];
    $temoin[]=$temoin[1];
    $bilan=kami_bilan_archives($temoin,[$remplacement],$fermetures);
    exiger($bilan['lignesRepetees']===1 && $bilan['identifiantsAbsents']===3 && array_sum($bilan['parStatut'])===3,'Doublon dans la référence historique.');
    exiger($bilan['parStatut']===['meme_lien_actif'=>1,'retrait_constate'=>1,'a_reverifier'=>1],'Classement des archives.');
    echo "Deux chutes historiques, expiration, identité de suivi, sauvegarde et secours vérifiés.\n";
} finally { foreach (glob($dir.'/*') as $f) unlink($f); rmdir($dir); }
