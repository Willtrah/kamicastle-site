<?php
/** Contrôle tournant des pages : 40 liens par passage, cache privé et aucun URL fourni par l'appelant.
 * 404/410, fermeture explicite ou retour à un index => sortie des offres actives.
 * 403/429/timeout => indéterminé, jamais « fraude » ; un refus déjà établi reste refusé jusqu'à preuve contraire.
 */
function verdict_page_offre(array $r): array
{
    $code = (int)($r['code'] ?? 0);
    if (in_array($code, [404,410], true)) return ['statut'=>'retiree', 'raison'=>'HTTP '.$code];
    if ($code < 200 || $code >= 300) return ['statut'=>'indeterminee', 'raison'=>'Lecture impossible (HTTP '.$code.')'];
    if (kami_url_generique((string)($r['url'] ?? ''))) return ['statut'=>'retiree', 'raison'=>'Retour vers une page générale'];
    if (page_fermee((string)($r['corps'] ?? ''))) return ['statut'=>'retiree', 'raison'=>'Fermeture indiquée sur la page'];
    // Une page qui répond n'est pas une certification de l'employeur : la source conserve la preuve du poste.
    return ['statut'=>'accessible', 'raison'=>'Page accessible, annonce issue du diffuseur'];
}

function memoriser_controle(array $ancien, array $nouveau, string $url): array
{
    $ancienStatut = $ancien['statut'] ?? '';
    $echecs = (int)($ancien['echecsConsecutifs'] ?? ($ancienStatut === 'retiree' ? 2 : ($ancienStatut === 'a_confirmer' ? 1 : 0)));
    if (($nouveau['statut'] ?? '') === 'retiree') {
        if ($ancienStatut === 'retiree' || ($ancienStatut === 'a_confirmer' && $echecs >= 1)) {
            $nouveau['statut'] = 'retiree';
            $nouveau['echecsConsecutifs'] = $echecs + 1;
            if (!empty($ancien['premierEchec'])) {
                $nouveau['premierEchec'] = $ancien['premierEchec'];
            }
        } else {
            // Premier constat 404/410/fermeture : garder l'offre visible jusqu'à une seconde vérification indépendante.
            $nouveau['statut'] = 'a_confirmer';
            $nouveau['echecsConsecutifs'] = 1;
            $nouveau['premierEchec'] = gmdate('c');
        }
    } elseif (($nouveau['statut'] ?? '') === 'indeterminee') {
        if ($ancienStatut === 'retiree') {
            $nouveau['statut'] = 'retiree';
            $nouveau['raison'] = ($ancien['raison'] ?? 'Retrait constaté') . ' ; nouvelle lecture impossible';
            $nouveau['echecsConsecutifs'] = max(2, $echecs);
        } elseif ($ancienStatut === 'a_confirmer') {
            $nouveau['statut'] = 'a_confirmer';
            $nouveau['raison'] = ($ancien['raison'] ?? 'Retrait à confirmer') . ' ; nouvelle lecture impossible';
            $nouveau['echecsConsecutifs'] = max(1, $echecs);
            if (!empty($ancien['premierEchec'])) {
                $nouveau['premierEchec'] = $ancien['premierEchec'];
            }
        }
    } else {
        $nouveau['echecsConsecutifs'] = 0;
    }
    return $nouveau + ['url'=>$url, 'verifieLe'=>gmdate('c')];
}

function controler_liens_si_libre(): array
{
    global $PRIVE, $SNAPSHOT;
    preparer_dossier($PRIVE);
    $h = fopen($PRIVE.'/controle-liens.lock', 'c');
    if (!$h || !flock($h, LOCK_EX | LOCK_NB)) return ['ok'=>true, 'raison'=>'controle_en_cours'];
    try {
        $fichier = $PRIVE.'/controle-liens.json';
        $cache = lire_json($fichier, []);
        if (time() - (int)($cache['passage'] ?? 0) < 900) return ['ok'=>true, 'raison'=>'controle_recent'];
        @set_time_limit(85);
        $pages = $cache['pages'] ?? [];
        $offres = lire_json($SNAPSHOT, [])['offres'] ?? [];
        $urls = [];
        foreach ($offres as $o) {
            $u = (string)($o['urlOrigine'] ?? '');
            if (kami_raison_exclusion($o, false) === null) $urls[$u] = strtotime($pages[hash('sha256',$u)]['verifieLe'] ?? '1970-01-01');
        }
        unset($offres);
        // Revoir également les pages retirées ou à confirmer : une vraie réouverture peut lever le retrait.
        foreach ($pages as $p) {
            if (in_array($p['statut'] ?? '', ['retiree', 'a_confirmer'], true) && isset($p['url'])) {
                $urls[$p['url']] = strtotime($p['verifieLe'] ?? '1970-01-01');
            }
        }
        asort($urls);
        $aRevoir = [];
        $standard = [];
        $maintenant = time();
        $suspension = false;
        foreach ($urls as $u => $ts) {
            // Le gel inclut le cache des retraits et des contrôles en attente.
            if (kami_jobvfx_suspendu($u)) { $suspension = true; continue; }
            $cle = hash('sha256', $u);
            if (($pages[$cle]['statut'] ?? '') === 'a_confirmer') {
                if ($maintenant - (int)$ts >= 21600) {
                    $aRevoir[] = $u;
                }
            } elseif ($maintenant - (int)$ts >= 86400) {
                $standard[] = $u;
            }
        }
        $lot = array_slice(array_merge($aRevoir, $standard), 0, 40);
        $courantes = []; $resultats = [];
        foreach ($lot as $u) {
            if (autoriser_hote_externe($u)) $courantes[$u] = $u;
            else $resultats[$u] = ['code'=>0, 'url'=>$u];
        }
        // Ne jamais suivre aveuglément une redirection vers une adresse privée.
        for ($tour=0; $tour<4 && $courantes; $tour++) {
            $reponses = http_multi(array_values($courantes), 10, 4, [], false);
            $suite = [];
            foreach ($courantes as $origine=>$url) {
                $r = $reponses[$url] ?? ['code'=>0, 'url'=>$url];
                $redir = (string)($r['redirection'] ?? '');
                if ($r['code'] >= 300 && $r['code'] < 400 && kami_jobvfx_suspendu($redir)) {
                    // Ni changement de verdict ni nouvelle date pour la page non visitée.
                    $suspension = true;
                    unset($resultats[$origine]);
                    continue;
                }
                if ($r['code'] >= 300 && $r['code'] < 400 && $redir !== '' && autoriser_hote_externe($redir)) $suite[$origine] = $redir;
                $resultats[$origine] = $r;
            }
            $courantes = $suite;
        }
        if ($suspension && !$resultats) {
            // Pas de nouvelle attestation du catalogue sans contrôle effectif.
            return ['ok'=>true, 'verifies'=>0, 'resultats'=>[], 'raison'=>'lecture_suspendue'];
        }
        $compte = [];
        foreach ($resultats as $u=>$r) {
            $cle = hash('sha256',$u);
            $v = memoriser_controle($pages[$cle] ?? [], verdict_page_offre($r), $u);
            $pages[$cle] = $v;
            $compte[$v['statut']] = ($compte[$v['statut']] ?? 0) + 1;
        }
        if (!ecrire_json($fichier, ['passage'=>time(), 'pages'=>$pages])) return ['ok'=>false, 'raison'=>'controle_non_enregistre'];
        // Le secours statique suit le même filtre, y compris entre deux collectes et deux déploiements.
        global $VERROU, $SNAPSHOT;
        $publication = fopen($VERROU,'c');
        if (!$publication || !flock($publication, LOCK_EX)) return ['ok'=>false,'raison'=>'verrou_catalogue'];
        try {
            $s = lire_json($SNAPSHOT,[]);
            if (!empty($s['maj']) && !kami_ecrire_secours($s)) return ['ok'=>false,'raison'=>'secours_non_enregistre'];
        } finally { flock($publication, LOCK_UN); fclose($publication); }
        return ['ok'=>true, 'verifies'=>count($resultats), 'resultats'=>$compte];
    } finally { flock($h, LOCK_UN); fclose($h); }
}

