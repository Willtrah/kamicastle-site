<?php
declare(strict_types=1);
/** Réconciliation en lecture seule chez les employeurs. Lancer en CLI avec le chemin de la veille installée. */
if (PHP_SAPI !== 'cli' || $argc !== 2 || !is_file($argv[1])) exit(2);
define('KAMI_SANS_RUN',true);
require realpath($argv[1]);

function meme_fiche_officielle(array $a, array $b): bool
{
    if ($a['id'] === $b['id']) return true;
    $u = parse_url($a['urlOrigine']); $v = parse_url($b['urlOrigine']);
    if ($u && $v && ($u['host'] ?? '') === ($v['host'] ?? '') && !empty($u['path']) && $u['path'] === ($v['path'] ?? '') &&
        preg_match('#(?:[0-9]{6}|[0-9a-f]{8}-[0-9a-f]{4})#i',$u['path'])) return true;
    if (norm($a['titre']) !== norm($b['titre']) || norm($a['entreprise']) !== norm($b['entreprise'])) return false;
    if (($a['teletravail'] ?? '') === 'total' && ($b['teletravail'] ?? '') === 'total') return true;
    $ville = norm((string)($a['lieu']['ville'] ?? ''));
    return $ville !== '' && $ville === norm((string)($b['lieu']['ville'] ?? '')) &&
        ($a['lieu']['codePays'] ?? '') === ($b['lieu']['codePays'] ?? '');
}
function rapprocher(array $offre,array $ensemble): ?array
{
    foreach ($ensemble as $o) if (meme_fiche_officielle($offre,$o)) return $o;
    return null;
}
$studios = ['playson','ruby-labs','winamax','scopely','supercell','tripledotstudios','easybrain','larian','Gameloft','cdprojektred','voodoo','illumination','skydance','rebellion','amuseanimation'];
$ouvertes = []; $sources = []; $indisponibles = [];
foreach (STUDIOS_ATS as $studio) {
    if (!in_array($studio['slug'],$studios,true)) continue;
    try { $lecture = source_ats($studio,true); } catch (Throwable $e) { $indisponibles[] = $studio['slug']; continue; }
    if (($lecture['etat']['statut'] ?? '') !== 'ok') { $indisponibles[] = $studio['slug']; continue; }
    $sources[] = $studio['slug'];
    foreach ($lecture['offres'] as $o) if (kami_raison_exclusion($o) === null) $ouvertes[] = $o;
}
if (!in_array('playson',$sources,true)) throw new RuntimeException('Flux officiel Playson indisponible. Aucune écriture.');
$h = fopen($VERROU,'c');
if (!$h || !flock($h,LOCK_EX)) throw new RuntimeException('Verrou de collecte indisponible.');
try {
    $avant = lire_json($SNAPSHOT,[]);
    if (empty($avant['offres']) || empty($avant['historique'])) throw new RuntimeException('Aucun catalogue existant exploitable.');
    $original = kami_actives($avant);
    $candidat = $avant; $candidat['offres'] = $original;
    $maintenant = maintenant(); $ajouts = []; $deja = 0; $horsArchive = 0;
    foreach ($ouvertes as $o) {
        if (rapprocher($o,$candidat['offres'])) { $deja++; continue; }
        $ancienne = rapprocher($o,$avant['historique']);
        if ($ancienne === null) { $horsArchive++; continue; }
        $idFlux = $o['id']; $id = $ancienne['id']; $o['id'] = $id;
        $o['dateCollecte'] = $ancienne['dateCollecte'] ?? $maintenant;
        $candidat['suivi'][$id] = ['premiereVue'=>$o['dateCollecte'],'dernierOk'=>$maintenant,'valableJusqua'=>$o['_fin'] ?? null];
        $o = array_filter($o, static fn($k) => !str_starts_with((string)$k,'_'),ARRAY_FILTER_USE_KEY);
        // Les prochaines lectures du flux retrouvent l'identité que Joanna a pu utiliser pour sa candidature.
        $avant['equivalences'][$idFlux] = $id;
        $candidat['offres'][] = $o; $ajouts[] = ['id'=>$id,'source'=>$o['sources'][0]['sourceId'],'lienEmployeur'=>$o['urlOrigine']];
    }
    $candidat['historique'] = kami_historique($avant['historique'],$original,$candidat['offres']);
    // La date de la dernière collecte globale reste celle du passage complet.
    $q = kami_publier_catalogue($avant,$candidat);
    $api = etat_public()['offres']['offres']; $statique = lire_json($STATIQUE.'/offres.json',[])['offres'] ?? [];
    if (array_column($statique,'id') !== array_column($api,'id')) throw new RuntimeException('Le secours et la veille diffèrent.');
    foreach ($ajouts as $r) if (!in_array($r['id'],array_column($api,'id'),true)) throw new RuntimeException('Reprise non visible.');
    $preuve = ['date'=>$maintenant,'avant'=>count($original),'apres'=>count($api),'secours'=>count($statique),'ajouts'=>$ajouts,
        'employeursLus'=>$sources,'indisponibles'=>$indisponibles,'postesEligibles'=>$deja+$horsArchive+count($ajouts),
        'dejaPresents'=>$deja,'autresPostes'=>$horsArchive,'apiEtSecoursIdentiques'=>true];
    if (!ecrire_json($PRIVE.'/derniere-reconciliation.json',$preuve)) throw new RuntimeException('Preuve de reprise indisponible.');
    echo json_encode($preuve,JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n";
} finally { flock($h,LOCK_UN); fclose($h); }
