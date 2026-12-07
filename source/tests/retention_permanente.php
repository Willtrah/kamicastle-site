<?php
declare(strict_types=1);
set_error_handler(function ($n, $m, $f, $l) {
    throw new ErrorException($m, 0, $n, $f, $l);
});
define('KAMI_SANS_RUN', true);
require __DIR__ . '/../client/public/veille/veille.php';

function verifier(bool $ok, string $msg): void
{
    if (!$ok) {
        fwrite(STDERR, $msg . PHP_EOL);
        exit(1);
    }
}

$dir = sys_get_temp_dir() . '/kami-perm-' . bin2hex(random_bytes(6));
mkdir($dir, 0700, true);
$PRIVE = $dir;
$STATIQUE = $dir;
$SNAPSHOT = $dir . '/snapshot.json';
$SNAPSHOT_BAK = $dir . '/snapshot.bak.json';
$VERROU = $dir . '/verrou.lock';
ecrire_json($STATIQUE . '/annonces_ecartees.json', ['version' => 1, 'ids' => [], 'retraits' => []]);

try {
    // 1. Les offres d'API en pause, expirées ou > 7 / 75 jours restent actives sur KAMI.
    $offre = fn(string $id, string $src, string $dp, string $url) => [
        'id' => $id,
        'origine' => 'reelle',
        'titre' => 'Animateur 2D Cut-Out ' . $id,
        'entreprise' => 'Studio ' . $id,
        'lieu' => ['ville' => 'Paris', 'pays' => 'France', 'codePays' => 'FR'],
        'teletravail' => 'non',
        'contrat' => 'CDD',
        'dureeLibelle' => null,
        'experienceLibelle' => null,
        'datePublication' => $dp,
        'dateCollecte' => '2026-08-01T10:00:00Z',
        'description' => 'Toon Boom Harmony cut-out 2D animation.',
        'urlOrigine' => $url,
        'sources' => [['sourceId' => $src, 'nom' => $src, 'url' => $url, 'vuLe' => '2026-08-01']],
        'contacts' => [],
        'contactsNote' => null,
        'salairePublie' => null,
    ];

    $avant = [
        'version' => 1,
        'maj' => gmdate('c', time() - 3600),
        'offres' => [
            $offre('ts-1', 'theirstack', '2026-06-01', 'https://studio-ts.fr/jobs/1'),
            $offre('dfs-1', 'google-jobs-dataforseo', '2026-07-15', 'https://studio-dfs.fr/jobs/2'),
            $offre('adz-1', 'adzuna', '2026-09-01', 'https://studio-adz.fr/jobs/3'),
            $offre('exp-1', 'adzuna', '2026-10-01', 'https://studio-exp.fr/jobs/4'),
        ],
        'suivi' => [
            'ts-1' => ['premiereVue' => '2026-06-01T00:00:00Z', 'dernierOk' => '2026-08-01T00:00:00Z', 'valableJusqua' => null],
            'dfs-1' => ['premiereVue' => '2026-07-15T00:00:00Z', 'dernierOk' => '2026-08-01T00:00:00Z', 'valableJusqua' => null],
            'adz-1' => ['premiereVue' => '2026-09-01T00:00:00Z', 'dernierOk' => '2026-09-10T00:00:00Z', 'valableJusqua' => null],
            'exp-1' => ['premiereVue' => '2026-10-01T00:00:00Z', 'dernierOk' => '2026-10-02T00:00:00Z', 'valableJusqua' => '2020-01-01'],
        ],
        'historique' => [],
    ];
    ecrire_json($SNAPSHOT, $avant);

    $candidat = [
        'version' => 1,
        'maj' => gmdate('c'),
        'offres' => [$offre('free-1', 'afjv', gmdate('Y-m-d'), 'https://studio-libre.fr/jobs/999')],
        'sources' => [
            ['id' => 'theirstack', 'statut' => 'ok', 'nbOffres' => 0, 'message' => 'En pause à la demande du propriétaire'],
            ['id' => 'google-jobs-dataforseo', 'statut' => 'non_configuree', 'nbOffres' => 0, 'message' => 'Service à crédits en pause pour cette collecte sans dépenses.'],
            ['id' => 'adzuna', 'statut' => 'non_configuree', 'nbOffres' => 0, 'message' => 'Abonnement non renouvelé'],
            ['id' => 'afjv', 'statut' => 'ok', 'nbOffres' => 1, 'message' => '1 offre'],
        ],
        'historique' => [],
        'suivi' => [
            'free-1' => ['premiereVue' => gmdate('c'), 'dernierOk' => gmdate('c'), 'valableJusqua' => null],
        ],
    ];

    $q = kami_publier_catalogue($avant, $candidat);
    verifier($q['activesApres'] === 4, 'Toutes les offres valides (>7j, >75j, API en pause) doivent rester actives (eu ' . $q['activesApres'] . ')');
    verifier($q['sortiesJustifiees'] === 1, 'Seule la fiche à échéance dépassée sort (' . $q['sortiesJustifiees'] . ')');
    verifier(!$q['incidentOuvert'], 'Une pause volontaire ou licence expirée ne déclenche pas de faux incident');

    // 2. Cohérence API et secours après contrôle des liens (global $SNAPSHOT présent)
    $pub = kami_verifier_publication();
    verifier($pub['actives'] === 4 && $pub['secours'] === 4 && $pub['identiques'], 'API et secours doivent être synchronisés');

    // Simuler un lien qui devient retiree dans controle-liens.json + contrôleur synchronisant le secours
    ecrire_json($PRIVE . '/controle-liens.json', [
        'passage' => 0,
        'pages' => [
            hash('sha256', 'https://studio-ts.fr/jobs/1') => ['statut' => 'accessible', 'raison' => 'HTTP 200', 'url' => 'https://studio-ts.fr/jobs/1', 'verifieLe' => gmdate('c')],
            hash('sha256', 'https://studio-adz.fr/jobs/3') => ['statut' => 'accessible', 'raison' => 'HTTP 200', 'url' => 'https://studio-adz.fr/jobs/3', 'verifieLe' => gmdate('c')],
            hash('sha256', 'https://studio-libre.fr/jobs/999') => ['statut' => 'accessible', 'raison' => 'HTTP 200', 'url' => 'https://studio-libre.fr/jobs/999', 'verifieLe' => gmdate('c')],
            hash('sha256', 'https://studio-dfs.fr/jobs/2') => ['statut' => 'retiree', 'raison' => 'HTTP 410', 'url' => 'https://studio-dfs.fr/jobs/2', 'verifieLe' => gmdate('c')],
        ],
    ]);
    $resControle = controler_liens_si_libre();
    verifier(!empty($resControle['ok']), 'Contrôle exécuté et secours resynchronisé');
    $pub2 = kami_verifier_publication();
    verifier($pub2['actives'] === 3 && $pub2['secours'] === 3, 'Après retrait constaté d’un lien, API et secours concordent à 3');

    // 3. Pas de troncature à 1000 offres
    verifier(MAX_OFFRES >= 2500, 'Plafond MAX_OFFRES suffisant pour ne pas tronquer le catalogue');

    // 4. Support Lever EU (Asobo Studio) & zéro avertissement PHP dans http_multi_post_json
    verifier(url_liste_ats(['type' => 'lever', 'slug' => 'asobostudio', 'eu' => true]) === 'https://api.eu.lever.co/v0/postings/asobostudio?mode=json', 'Lever EU URL');
    verifier(hote_autorise('https://api.eu.lever.co/v0/postings/asobostudio?mode=json'), 'Lever EU hôte autorisé');
    $rPost = http_multi_post_json('https://hote-non-autorise.example.invalid/', ['k' => ['a' => 1]]);
    verifier(($rPost['k']['erreur'] ?? '') === 'hôte non autorisé', 'http_multi_post_json sans variable indéfinie');

    // 5. Réhydratation automatique si snapshot.json est vide (catalogue-reference.json en secours)
    file_put_contents($SNAPSHOT, json_encode(['version' => 1, 'maj' => gmdate('c'), 'offres' => []]));
    $secours = kami_charger_catalogue_secours();
    verifier(count($secours['_actives'] ?? []) === 3, 'Secours doit recharger depuis snapshot.bak/catalogue-reference si snapshot.json est vide (eu ' . count($secours['_actives'] ?? []) . ')');

    // 6. Double confirmation requise avant retrait sur 404/410 (un seul 404 ne masque pas l'offre)
    $uTest = 'https://studio-ts.fr/jobs/test-double-confirmation';
    $m1 = memoriser_controle([], ['statut' => 'retiree', 'raison' => 'HTTP 404'], $uTest);
    verifier(($m1['statut'] ?? '') === 'a_confirmer', 'Un premier 404 passe en a_confirmer, pas en retiree');
    $m2 = memoriser_controle($m1, ['statut' => 'retiree', 'raison' => 'HTTP 404'], $uTest);
    verifier(($m2['statut'] ?? '') === 'retiree', 'Un second 404 consécutif confirme retiree');
    $mRecup = memoriser_controle($m1, ['statut' => 'accessible', 'raison' => 'HTTP 200'], $uTest);
    verifier(($mRecup['statut'] ?? '') === 'accessible' && ($mRecup['echecsConsecutifs'] ?? -1) === 0, 'Une page rétablie repasse en accessible');

    // 7. Anti-bloat : dedoublonner_offres compacte les sources par sourceId et kami_preparer_catalogue ne ressuscite pas les doublons fusionnés
    $b1 = $offre('adz-1', 'adzuna', '2026-12-01', 'https://adzuna.example/land/1');
    $b2 = $offre('adz-2', 'adzuna', '2026-12-01', 'https://adzuna.example/land/2');
    $b2['titre'] = $b1['titre'];
    $b2['entreprise'] = $b1['entreprise'];
    $b1['sources'] = array_fill(0, 50, ['sourceId' => 'adzuna', 'nom' => 'Adzuna', 'url' => 'https://adzuna.example/land/1', 'vuLe' => '2026-12-01T10:00:00Z']);
    $fusions = [];
    $dedup = dedoublonner_offres([$b2, $b1], $fusions);
    verifier(count($dedup) === 1, 'Doublons fusionnés en une offre');
    verifier(count($dedup[0]['sources']) === 1, 'Sources compactées à 1 par sourceId (eu ' . count($dedup[0]['sources']) . ')');
    verifier(($fusions['adz-1'] ?? '') === 'adz-2', 'La table des fusions identifie adz-1 -> adz-2');

    $avantDup = ['version' => 1, 'maj' => gmdate('c', time() - 3600), 'offres' => [$b1, $b2], 'suivi' => [], 'historique' => []];
    $apresDup = ['version' => 1, 'maj' => gmdate('c'), 'offres' => $dedup, 'sources' => [], 'suivi' => [], '_fusions' => $fusions];
    $prep = kami_preparer_catalogue($avantDup, $apresDup);
    verifier(count($prep['offres']) === 1 && !isset($prep['_fusions']), 'kami_preparer_catalogue ne ressuscite pas le doublon fusionné');
    verifier(!$prep['qualite']['incidentOuvert'], 'Une fusion dédoublonnée ne déclenche pas un faux incident');

    // 8. kami_historique compacte aussi les sources historiques
    $histComp = kami_historique([], [$b1], $dedup);
    verifier(count($histComp) === 2 && count($histComp[0]['sources']) === 1, 'Historique compacté (1 source par sourceId)');

    echo "11 contrôles rétention permanente, anti-bloat et double confirmation réussis\n";
} finally {
    foreach (glob($dir . '/*') ?: [] as $f) {
        @unlink($f);
    }
    @rmdir($dir);
}
