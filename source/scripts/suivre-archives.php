<?php
/** Rapproche le dernier catalogue de novembre conservé avant la panne avec la production courante. */
function kami_bilan_archives(array $ancien,array $actuel,array $pages): array
{
    $ids=array_column($actuel,'id'); $ids=array_fill_keys($ids,true); $urls=[]; $titres=[];
    $cle=static fn($o)=>implode('|',array_map('norm',[$o['titre'] ?? '',$o['entreprise'] ?? '',
        (string)($o['lieu']['ville'] ?? ''),(string)($o['lieu']['codePays'] ?? '')]));
    foreach($actuel as $o){$urls[$o['urlOrigine']]=true;$titres[$cle($o)]=true;}
    $suivi=[];$statuts=[];$sources=[];$lus=[];$repetitions=0;
    foreach($ancien as $o){
        if(isset($lus[$o['id']])){$repetitions++;continue;}
        $lus[$o['id']]=true;
        if(isset($ids[$o['id']]))continue;
        $url=$o['urlOrigine'];
        if(isset($urls[$url]))$s='meme_lien_actif';
        elseif(($pages[hash('sha256',$url)]['statut'] ?? '')==='retiree')$s='retrait_constate';
        elseif(isset($titres[$cle($o)]))$s='poste_similaire_a_confirmer';
        else $s='a_reverifier';
        $suivi[$o['id']]=['source'=>$o['sources'][0]['sourceId'] ?? 'inconnue','titre'=>$o['titre'],'entreprise'=>$o['entreprise'],'urlOrigine'=>$url,'verdict'=>$s];
        $statuts[$s]=($statuts[$s] ?? 0)+1;
        $source=$suivi[$o['id']]['source'];$sources[$source]=($sources[$source] ?? 0)+1;
    }
    arsort($sources);
    return ['date'=>maintenant(),'tailleReference'=>count($ancien),'identifiantsReference'=>count($lus),'lignesRepetees'=>$repetitions,'identifiantsAbsents'=>count($suivi),'parStatut'=>$statuts,'parSource'=>$sources,'fiches'=>$suivi];
}
function kami_suivre_archives(): ?array
{
    global $PRIVE,$SNAPSHOT;
    $base=lire_json($PRIVE.'/reference-19-novembre.json',[]);
    if (empty($base['offres'])) return null;
    $actuel=kami_actives(lire_json($SNAPSHOT,[]));
    $pages=lire_json($PRIVE.'/controle-liens.json',[])['pages'] ?? [];
    $rapport=kami_bilan_archives($base['offres'],$actuel,$pages);
    if (!ecrire_json($PRIVE.'/revue-archives.json',$rapport))throw new RuntimeException('Suivi privé des archives à enregistrer.');
    unset($rapport['fiches']);
    return $rapport;
}
