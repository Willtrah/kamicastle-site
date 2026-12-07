<?php
/** Un passage du robot fournit des observations. La disparition d'une observation ne prouve pas une clôture.
 * Une fois acceptée sur KAMI, toute annonce reste indépendante des API ou abonnements d'origine :
 * seule une clôture constatée (date de fin dépassée, lien retiré HTTP 404/410, fermeture) peut la retirer.
 */
function kami_echeance_depassee(?string $date): bool
{
    if (!$date) return false;
    $t = strtotime(strlen($date) === 10 ? $date.'T23:59:59Z' : $date);
    return $t !== false && $t < time();
}

function kami_actives(array $s): array
{
    $offres = array_filter($s['offres'] ?? [], function ($o) use ($s) {
        return is_array($o) && !kami_echeance_depassee($s['suivi'][$o['id']]['valableJusqua'] ?? null);
    });
    return array_map('kami_compacter_offre', kami_offres_authentiques($offres));
}

/** Conserver l'identité déjà connue lors du renouvellement du lien de suivi de Careerjet.
 * Une date différente, une autre ville ou plusieurs postes homonymes empêchent le rapprochement. */
function kami_cle_tracker(array $o): ?string
{
    if (($o['sources'][0]['sourceId'] ?? '') !== 'careerjet' ||
        strtolower((string)parse_url($o['urlOrigine'] ?? '', PHP_URL_HOST)) !== 'jobviewtrack.com') return null;
    $champs = [$o['entreprise'] ?? '', $o['titre'] ?? '', $o['lieu']['codePays'] ?? '',
        $o['lieu']['ville'] ?? '', $o['datePublication'] ?? ''];
    if (in_array('', $champs, true) || ($champs[0] === 'Employeur non précisé')) return null;
    return implode('|', array_map('norm', $champs));
}

function kami_stabiliser_ids(array $avant, array $apres, array $aliases): array
{
    $ancien = []; $courant = [];
    foreach ($avant as $o) if (($c = kami_cle_tracker($o)) !== null) $ancien[$c][] = $o['id'];
    foreach ($apres as $o) if (($c = kami_cle_tracker($o)) !== null) $courant[$c][$o['id']] = true;
    foreach ($apres as &$o) {
        if (isset($aliases[$o['id']])) { $o['id'] = $aliases[$o['id']]; continue; }
        $c = kami_cle_tracker($o);
        if ($c !== null && count($ancien[$c] ?? []) === 1 && count($courant[$c]) === 1) $o['id'] = $ancien[$c][0];
    }
    unset($o);
    return $apres;
}

/** Clé canonique faible pour repérer qu'une ancienne offre existe déjà dans le catalogue actif sous un autre identifiant. */
function kami_urls_actives(array $actives): array
{
    $urls = [];
    foreach ($actives as $id => $o) {
        if (!empty($o['urlOrigine'])) {
            $urls[kami_url_canonique_source((string)$o['urlOrigine'])] = $id;
        }
    }
    return $urls;
}

/** L'appelant détient verrou.lock. La dernière référence complète se copie sur le même disque, par renommage. */
function kami_copier_reference(string $depuis, string $vers): bool
{
    $tmp = tempnam(dirname($vers), 'catalogue-ref-');
    if ($tmp === false) return false;
    try {
        return copy($depuis, $tmp) && filesize($tmp) === filesize($depuis) && chmod($tmp,0600) && rename($tmp,$vers);
    } finally { if (is_file($tmp)) unlink($tmp); }
}

function kami_preparer_catalogue(array $avant, array $apres): array
{
    global $RETRAITS_PASSAGE;
    $fusions = is_array($apres['_fusions'] ?? null) ? $apres['_fusions'] : [];
    unset($apres['_fusions']);
    $anciennes = array_column($avant['offres'] ?? [], null, 'id');
    $actives = array_column(kami_actives($apres), null, 'id');
    $urlsActives = kami_urls_actives($actives);
    $attente = $avant['aReverifier'] ?? [];
    $totaux = []; $pertes = []; $retenues = 0; $closes = 0;
    $raison = []; $instant = $apres['maj'] ?? gmdate('c');
    $erreurs = [];
    $enPause = [];
    foreach ($apres['sources'] ?? [] as $s) {
        $sid = $s['id'] ?? '';
        $msg = (string)($s['message'] ?? '');
        if (($s['statut'] ?? '') === 'erreur' || !empty($s['lecturePartielle'])) $erreurs[$sid] = true;
        if (($s['statut'] ?? '') === 'non_configuree' || str_contains($msg, 'En pause') || str_contains($msg, 'sans dépenses')) {
            $enPause[$sid] = true;
        }
    }
    foreach ($anciennes as $id => $o) {
        $source = $o['sources'][0]['sourceId'] ?? 'inconnue';
        $totaux[$source] = 1 + ($totaux[$source] ?? 0);
        if (isset($actives[$id])) continue;
        $cibleFusion = $fusions[$id] ?? ($urlsActives[kami_url_canonique_source((string)($o['urlOrigine'] ?? ''))] ?? null);
        if ($cibleFusion !== null && isset($actives[$cibleFusion])) {
            $closes++; unset($attente[$id]); continue;
        }
        $suivi = $avant['suivi'][$id] ?? [];
        if (isset($RETRAITS_PASSAGE[$o['urlOrigine']]) || kami_echeance_depassee($suivi['valableJusqua'] ?? null)
            || kami_raison_exclusion($o) !== null) {
            $closes++; unset($attente[$id]); continue;
        }
        // Une annonce déjà présente sur KAMI reste publiée indépendamment des API, quotas ou abonnements d'origine.
        $actives[$id] = kami_compacter_offre($o);
        $apres['suivi'][$id] = $suivi;
        $retenues++;
        if (empty($enPause[$source])) {
            $pertes[$source] = 1 + ($pertes[$source] ?? 0);
            $attente[$id] = ['source'=>$source, 'depuis'=>$attente[$id]['depuis'] ?? $instant,
                'dernierOk'=>$suivi['dernierOk'] ?? null,'valableJusqua'=>$suivi['valableJusqua'] ?? null,
                'url'=>$o['urlOrigine']];
        } else {
            unset($attente[$id]);
        }
    }
    foreach ($apres['offres'] ?? [] as $o) {
        $id = $o['id'];
        if (isset($actives[$id]) && isset($apres['suivi'][$id]['dernierOk']) &&
            ($apres['suivi'][$id]['dernierOk'] !== ($avant['suivi'][$id]['dernierOk'] ?? null))) unset($attente[$id]);
    }
    $pages = lire_json(($GLOBALS['PRIVE'] ?? '').'/controle-liens.json',[])['pages'] ?? [];
    foreach ($attente as $id => $fiche) {
        if (kami_echeance_depassee($fiche['valableJusqua'] ?? null) ||
            ($pages[hash('sha256',$fiche['url'] ?? '')]['statut'] ?? '') === 'retiree' ||
            !empty($enPause[$fiche['source'] ?? ''])) unset($attente[$id]);
    }
    $absentesActives = array_sum($pertes);
    if (count($anciennes) > 0 && count($actives) < max(0, count($anciennes) - $closes - (int)floor(count($anciennes) * 0.18))) {
        $raison[] = 'recul global sans preuve de clôture';
    }
    foreach ($pertes as $nom => $n) {
        if (isset($erreurs[$nom]) || ($n >= 3 && $n >= $totaux[$nom] * .35)) $raison[] = $nom;
    }
    $majeure = (bool)$raison && count($actives) < count($anciennes) - $closes;
    $incident = $majeure || ($absentesActives > 0 && count($actives) < count($anciennes) - $closes && !empty($avant['qualite']['incidentOuvert']));
    $q = ['date'=>maintenant(),'activesAvant'=>count($anciennes),'candidates'=>count($apres['offres'] ?? []),
        'activesApres'=>count($actives),'sortiesJustifiees'=>$closes,'absencesParSource'=>$pertes,
        'maintenuesIndependantes'=>$retenues,'aReverifier'=>count($attente),'incidentOuvert'=>$incident,
        'motifs'=>$raison ?: [],'sourcesEnDifficulte'=>array_keys($erreurs)];
    $apres['offres'] = array_values($actives);
    $apres['suivi'] = array_intersect_key($apres['suivi'] ?? [], $actives);
    $apres['aReverifier'] = $attente;
    $apres['qualite'] = $q;
    $apres['equivalences'] = $avant['equivalences'] ?? [];
    return $apres;
}

function kami_ecrire_secours(array $snapshot): bool
{
    global $STATIQUE;
    return ecrire_json($STATIQUE.'/offres.json',['version'=>1,'origine'=>'reelle',
        'genereLe'=>$snapshot['maj'],'offres'=>kami_actives($snapshot)]);
}

function kami_publier_catalogue(array $avant, array $candidat): array
{
    global $PRIVE, $SNAPSHOT;
    $s = kami_preparer_catalogue($avant,$candidat);
    $q = $s['qualite'];
    $reference = $PRIVE.'/catalogue-reference.json';
    if (is_file($SNAPSHOT) && !is_file($reference) && !kami_copier_reference($SNAPSHOT,$reference))
        throw new RuntimeException('Sauvegarde du catalogue précédent impossible.');
    $ligne = json_encode($q, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)."\n";
    if (file_put_contents($PRIVE.'/qualite-'.gmdate('Y-m').'.jsonl',$ligne,FILE_APPEND | LOCK_EX) !== strlen($ligne))
        throw new RuntimeException('Journal de qualité indisponible.');
    if (!ecrire_json($SNAPSHOT,$s)) throw new RuntimeException('Écriture du catalogue impossible.');
    if (!kami_ecrire_secours($s)) throw new RuntimeException('Secours à resynchroniser depuis le catalogue.');
    if (!$q['incidentOuvert'] && count($s['offres']) >= count($avant['offres'] ?? []) - ($q['sortiesJustifiees'] ?? 0) && !kami_copier_reference($SNAPSHOT,$reference))
        throw new RuntimeException('Référence de qualité à resynchroniser.');
    return $q;
}

/** Recette locale sous verrou : même contenu, ordre identique et identifiants uniques en API et en secours. */
function kami_verifier_publication(): array
{
    global $SNAPSHOT, $STATIQUE, $VERROU, $PRIVE;
    $lock = fopen($VERROU,'c');
    if (!$lock || !flock($lock,LOCK_SH)) throw new RuntimeException('Lecture cohérente du catalogue impossible.');
    try {
        $s = lire_json($SNAPSHOT,[]);
        $maj = $s['maj'] ?? '';
        $aReverifier = $s['qualite']['aReverifier'] ?? 0;
        unset($s);
        $visible = etat_public(false)['offres'] ?? [];
        $secours = lire_json($STATIQUE.'/offres.json',[]);
        $ids = array_column($visible['offres'] ?? [],'id');
        if (empty($visible['offres']) || ($visible['genereLe'] ?? null) !== ($secours['genereLe'] ?? null)
            || ($visible['offres'] ?? null) !== ($secours['offres'] ?? null) || count(array_unique($ids)) !== count($ids))
            throw new RuntimeException('La veille et son secours divergent.');
        unset($visible);
        $restaurees = lire_json($PRIVE.'/derniere-reconciliation.json',[])['ajouts'] ?? [];
        $enCours = array_values(array_intersect(array_column($restaurees,'id'),$ids));
        return ['date'=>maintenant(),'maj'=>$maj,'actives'=>count($ids),'secours'=>count($secours['offres']),
            'identiques'=>true,'idsUniques'=>true,'dernieresRestaurationsEncoreActives'=>count($enCours),
            'aReverifier'=>$aReverifier];
    } finally { flock($lock,LOCK_UN); fclose($lock); }
}

