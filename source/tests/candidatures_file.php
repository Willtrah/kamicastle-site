<?php
/** Recette du cycle durable, avec transport injecté : aucun email réel. */
declare(strict_types=1);
require __DIR__ . '/../client/public/chambre/candidatures-file.php';
$n = 0;
function verifier(bool $condition, string $message): void {
    global $n;
    if (!$condition) throw new RuntimeException($message);
    $n++;
}
function erreur_attendue(callable $action, string $message): void {
    try { $action(); } catch (RuntimeException $e) { verifier($e->getMessage() === $message, $e->getMessage()); return; }
    throw new RuntimeException('Erreur attendue : ' . $message);
}
$racine = sys_get_temp_dir() . '/kami-file-' . bin2hex(random_bytes(8));
mkdir($racine, 0700, true);
$racineRetrait = sys_get_temp_dir() . '/kami-file-retrait-' . bin2hex(random_bytes(8));
mkdir($racineRetrait, 0700, true);
$offres = []; $dossiers = [];
for ($i = 1; $i <= 28; $i++) {
    $offres[] = ['id' => 'test-' . $i, 'origine' => 'reelle', 'titre' => 'Animation ' . $i, 'entreprise' => 'Studio fictif de test', 'contacts' => [['type' => 'email', 'valeur' => 'studio' . $i . '@example.org']]];
    $dossiers[] = ['id' => sprintf('%08x-1234-1234-1234-123456789abc', $i), 'offre' => 'test-' . $i, 'email' => 'studio' . $i . '@example.org', 'texte' => 'Lettre de test ' . $i, 'choisi' => true, 'relu' => true];
}
$appels = [];
$transport = function (array $m) use (&$appels): bool { $appels[] = $m['id']; return true; };
try {
    // Une offre retirée, gardée hors sélection, ne doit pas bloquer les autres éditions.
    $lotRetrait = array_slice($dossiers, 0, 2);
    $lotRetrait[0]['choisi'] = false;
    $cvRetrait = ['nom' => 'cv-test.pdf', 'taille' => 9, 'donnees' => base64_encode('%PDF-test')];
    $avantRetrait = candidature_file_modifier($racineRetrait, 'sauver', ['revision' => 0, 'dossiers' => $lotRetrait], $offres, $cvRetrait, 9000);
    $catalogueRetrait = array_values(array_filter($offres, fn($o) => $o['id'] !== 'test-1'));
    $lotRetrait[0]['texte'] = 'Modification à ne pas substituer au brouillon retiré';
    $lotRetrait[1]['texte'] = 'Lettre valide corrigée et sauvegardée';
    $apresRetrait = candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $avantRetrait['revision'], 'dossiers' => $lotRetrait], $catalogueRetrait, null, 9010);
    $retire = $apresRetrait['dossiers'][0];
    verifier($retire['texte'] === $avantRetrait['dossiers'][0]['texte'] && $retire['id'] === $lotRetrait[0]['id'] && $retire['offre'] === $lotRetrait[0]['offre'] && $retire['email'] === $lotRetrait[0]['email'], 'Le brouillon retiré conserve son texte et son identité enregistrés.');
    verifier(!$retire['choisi'] && !$retire['relu'] && $retire['etat'] === 'brouillon' && !$retire['tente'] && str_contains($retire['message'], 'hors sélection'), 'Le brouillon retiré reste explicitement exclu et non relu.');
    verifier($apresRetrait['dossiers'][1]['texte'] === $lotRetrait[1]['texte'], 'Les corrections des autres lettres sont enregistrées.');
    verifier($apresRetrait['cv'] === $avantRetrait['cv'] && candidature_file_lire($racineRetrait)['pieces'][$avantRetrait['cv']['id']] === $cvRetrait, 'Le CV existant et son contenu restent inchangés.');
    candidature_file_worker($racineRetrait, $catalogueRetrait, $transport, 9020);
    verifier(!$appels && !is_file($racineRetrait . '/candidatures.json') && $apresRetrait['consentement'] === null, 'Sauvegarder le retrait ne confirme ni ne tente aucun envoi.');
    $selectionRetiree = $lotRetrait; $selectionRetiree[0]['choisi'] = true;
    erreur_attendue(fn() => candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $apresRetrait['revision'], 'dossiers' => $selectionRetiree], $catalogueRetrait), 'destinataire');
    $contactModifie = $lotRetrait; $contactModifie[0]['email'] = 'autre@example.org';
    erreur_attendue(fn() => candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $apresRetrait['revision'], 'dossiers' => $contactModifie], $catalogueRetrait), 'destinataire');
    $offreModifiee = $lotRetrait; $offreModifiee[0]['offre'] = 'autre-offre';
    erreur_attendue(fn() => candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $apresRetrait['revision'], 'dossiers' => $offreModifiee], $catalogueRetrait), 'destinataire');
    $nouvelId = $lotRetrait; $nouvelId[0]['id'] = 'abcdefab-1234-1234-1234-123456789abc';
    erreur_attendue(fn() => candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $apresRetrait['revision'], 'dossiers' => $nouvelId], $catalogueRetrait), 'destinataire');
    verifier(candidature_file_lire($racineRetrait)['revision'] === $apresRetrait['revision'], 'Les sauvegardes refusées ne changent pas la file.');
    // Le même cas s'applique si l'offre existe encore mais a changé de contact publié.
    $contactCatalogue = $offres; $contactCatalogue[0]['contacts'][0]['valeur'] = 'nouveau@example.org';
    $contactRetire = candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $apresRetrait['revision'], 'dossiers' => $lotRetrait], $contactCatalogue);
    verifier($contactRetire['dossiers'][0]['email'] === $lotRetrait[0]['email'] && !$contactRetire['dossiers'][0]['choisi'], 'Un ancien contact est conservé uniquement hors sélection.');
    erreur_attendue(fn() => candidature_file_modifier($racineRetrait, 'sauver', ['revision' => $contactRetire['revision'], 'dossiers' => $selectionRetiree], $contactCatalogue), 'destinataire');
    $file = candidature_file_modifier($racine, 'sauver', ['revision' => 0, 'dossiers' => $dossiers], $offres, null, 10000);
    verifier(count($file['dossiers']) === 28, 'La sélection entière doit être conservée.');
    candidature_file_worker($racine, $offres, $transport, 10000);
    verifier(count($appels) === 0, 'Pas de départ avant confirmation.');
    erreur_attendue(fn() => candidature_file_modifier($racine, 'lancer', ['revision' => $file['revision'], 'confirme' => 'non'], $offres), 'confirmation');
    erreur_attendue(fn() => candidature_file_modifier($racine, 'sauver', ['revision' => 0, 'dossiers' => $dossiers], $offres), 'conflit');
    $file = candidature_file_modifier($racine, 'lancer', ['revision' => $file['revision'], 'confirme' => 'oui'], $offres, null, 10000);
    verifier($file['restants'] === 28 && $file['consentement']['portee'] === 'selection_presente', 'Consentement sur le lot exact.');
    $file = candidature_file_worker($racine, $offres, $transport, 10000);
    verifier(count($appels) === 1 && $file['dossiers'][0]['etat'] === 'accepte', 'Premier départ unique.');
    candidature_file_worker($racine, $offres, $transport, 10030);
    verifier(count($appels) === 1, 'Cadence commune respectée.');
    $file = candidature_file_worker($racine, $offres, $transport, 10090);
    verifier(count($appels) === 2 && $file['restants'] === 26, 'Deuxième départ après délai.');
    $recharge = candidature_file_modifier($racine, 'etat', [], [], null, 10090);
    verifier($recharge['revision'] === $file['revision'] && $recharge['restants'] === 26, 'Reprise depuis le disque.');
    candidature_file_modifier($racine, 'pause', [], []);
    candidature_file_worker($racine, $offres, $transport, 10180);
    verifier(count($appels) === 2, 'Pause sans départ.');
    candidature_file_modifier($racine, 'reprendre', [], []);
    $file = candidature_file_worker($racine, array_values(array_filter($offres, fn($o) => $o['id'] !== 'test-3')), $transport, 10180);
    verifier(count($appels) === 2 && $file['etat'] === 'pause' && $file['dossiers'][2]['etat'] === 'refuse', 'Une offre expirée ne part pas.');
    candidature_file_modifier($racine, 'reprendre', [], []);
    $incertain = function () use (&$appels): bool { $appels[] = 'interruption'; throw new RuntimeException('connexion coupée'); };
    $file = candidature_file_worker($racine, $offres, $incertain, 10270);
    verifier($file['etat'] === 'pause' && $file['dossiers'][3]['etat'] === 'incertain', 'Incident mis en pause.');
    candidature_file_worker($racine, $offres, $transport, 10400);
    verifier(count($appels) === 3, 'Aucune répétition après résultat incertain.');
    candidature_file_modifier($racine, 'annuler', [], []);
    $file = candidature_file_worker($racine, $offres, $transport, 10500);
    verifier(count($appels) === 3 && $file['restants'] === 0 && $file['etat'] === 'annulee', 'Annulation des départs restants.');
    // Un deuxième lot ne peut pas réexpédier la même offre avec une autre lettre.
    $autre = $dossiers[0]; $autre['id'] = 'abcdefab-1234-1234-1234-123456789abc'; $autre['texte'] = 'Nouvelle formulation';
    $file = candidature_file_modifier($racine, 'sauver', ['revision' => $file['revision'], 'dossiers' => [$autre]], $offres, null, 10500);
    $file = candidature_file_modifier($racine, 'lancer', ['revision' => $file['revision'], 'confirme' => 'oui'], $offres, null, 10500);
    $file = candidature_file_worker($racine, $offres, $transport, 10500);
    verifier($file['dossiers'][0]['etat'] === 'doublon' && count($appels) === 3, 'Pas de doublon sous un nouvel identifiant.');
    // Compatibilité avec les anciennes tentatives qui ne stockaient pas « to ».
    candidature_ecrire($racine . '/candidatures.json', [['id' => 'ancien', 'offre' => 'test-5', 't' => 1000, 'etat' => 'accepte']]);
    $legacy = candidature_transmettre($racine, candidature_preparer(array_replace($dossiers[4], ['confirme' => 'oui']), $offres), null, $transport, 11000);
    verifier($legacy['err'] === 'doublon' && count($appels) === 3, 'Ancien journal protégé aussi.');
    file_put_contents($racine . '/candidatures.json', '{invalide');
    erreur_attendue(fn() => candidature_transmettre($racine, candidature_preparer(array_replace($dossiers[4], ['confirme' => 'oui']), $offres), null, $transport, 11000), 'lecture');
    verifier(count($appels) === 3, 'Journal corrompu : aucun départ.');
    // « Postuler partout » : sans relecture une par une, seul le consentement global explicite lance la file.
    $racineExpress = sys_get_temp_dir() . '/kami-file-express-' . bin2hex(random_bytes(8));
    mkdir($racineExpress, 0700, true);
    $nonRelus = array_map(fn($d) => array_replace($d, ['relu' => false]), array_slice($dossiers, 0, 3));
    $fx = candidature_file_modifier($racineExpress, 'sauver', ['revision' => 0, 'dossiers' => $nonRelus], $offres, null, 20000);
    erreur_attendue(fn() => candidature_file_modifier($racineExpress, 'lancer', ['revision' => $fx['revision'], 'confirme' => 'oui'], $offres, null, 20000), 'relecture');
    erreur_attendue(fn() => candidature_file_modifier($racineExpress, 'lancer', ['revision' => $fx['revision'], 'confirme' => 'non', 'express' => 'oui'], $offres, null, 20000), 'confirmation');
    $fx = candidature_file_modifier($racineExpress, 'lancer', ['revision' => $fx['revision'], 'confirme' => 'oui', 'express' => 'oui'], $offres, null, 20000);
    verifier($fx['etat'] === 'active' && $fx['restants'] === 3 && $fx['consentement']['portee'] === 'postuler_partout', 'Postuler partout : un seul consentement explicite pour toute la sélection.');
    $appelsAvant = count($appels);
    candidature_file_worker($racineExpress, $offres, $transport, 20000);
    candidature_file_worker($racineExpress, $offres, $transport, 20030);
    verifier(count($appels) === $appelsAvant + 1, 'Postuler partout garde la cadence : un départ, puis attente.');
    $racineJournal = sys_get_temp_dir() . '/kami-file-hist-' . bin2hex(random_bytes(8));
    mkdir($racineJournal, 0700, true);
    candidature_ecrire($racineJournal . '/candidatures.json', [['id' => 'hist-1', 'offre' => 'test-1', 'to' => 'studio1@example.org', 't' => 12345, 'etat' => 'accepte']]);
    $vueJournal = candidature_file_modifier($racineJournal, 'etat', [], [], null, 12400);
    verifier(count($vueJournal['dossiers']) === 0 && count($vueJournal['historique']) === 1 && $vueJournal['historique'][0]['offre'] === 'test-1' && $vueJournal['historique'][0]['etat'] === 'accepte', 'Les candidatures déjà envoyées sont retrouvées dans historique même si la file est vide.');
    foreach (glob($racineJournal . '/*') ?: [] as $f) if (is_file($f)) unlink($f);
    rmdir($racineJournal);
    foreach (glob($racineExpress . '/*') ?: [] as $f) if (is_file($f)) unlink($f);
    rmdir($racineExpress);
    echo "$n contrôles de file réussis ; transport simulé uniquement.\n";
} finally {
    // Uniquement les fichiers du répertoire temporaire créé par ce test.
    foreach ([$racine, $racineRetrait] as $dossierTemporaire) {
        foreach (glob($dossierTemporaire . '/*') ?: [] as $f) if (is_file($f)) unlink($f);
        rmdir($dossierTemporaire);
    }
}
