<?php
/** Chargé après authentification de la chambre. Transport commun individuel/file. */
declare(strict_types=1);

const CANDIDATURE_INTERVALLE = 90; // 40/h, marge sous les 50/h du forfait Namecheap Stellar.

function candidature_preparer(array $p, array $offres): array
{
    foreach (['confirme', 'id', 'email', 'offre', 'texte'] as $champ) if (!isset($p[$champ]) || !is_string($p[$champ])) throw new RuntimeException('confirmation');
    if ($p['confirme'] !== 'oui' || !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/D', $p['id'])) throw new RuntimeException('confirmation');
    $email = $p['email'];
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) throw new RuntimeException('destinataire');
    $offre = null;
    foreach ($offres as $o) if (($o['id'] ?? '') === $p['offre'] && ($o['origine'] ?? '') === 'reelle') { $offre = $o; break; }
    if (!$offre) throw new RuntimeException('destinataire');
    $adresses = [];
    foreach ($offre['contacts'] ?? [] as $c) if (($c['type'] ?? '') === 'email') $adresses[] = $c['valeur'];
    if (!in_array($email, $adresses, true)) throw new RuntimeException('destinataire');
    $texte = trim($p['texte']);
    if ($texte === '' || strlen($texte) > 30000 || str_contains($texte, "\0")) throw new RuntimeException('texte');
    $titre = preg_replace('/[\r\n\x00-\x1f]/', ' ', (string)($offre['titre'] ?? ''));
    return ['to' => $email, 'subject' => 'Candidature — ' . mb_substr($titre, 0, 180), 'text' => $texte, 'offre' => $offre['id'], 'id' => $p['id']];
}

/** Lecture stricte : un journal endommagé ne doit jamais effacer les réservations. */
function candidature_lire(string $chemin, array $defaut = []): array
{
    if (!is_file($chemin)) return $defaut;
    $brut = @file_get_contents($chemin);
    if ($brut === false) throw new RuntimeException('lecture');
    try { $j = json_decode($brut, true, 512, JSON_THROW_ON_ERROR); }
    catch (Throwable $e) { throw new RuntimeException('lecture'); }
    if (!is_array($j)) throw new RuntimeException('lecture');
    return $j;
}

function candidature_ecrire(string $chemin, array $journal): void
{
    $tmp = $chemin . '.' . bin2hex(random_bytes(8)) . '.tmp';
    $json = json_encode($journal, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    if (@file_put_contents($tmp, $json, LOCK_EX) === false) throw new RuntimeException('ecriture');
    @chmod($tmp, 0600);
    if (!@rename($tmp, $chemin)) { @unlink($tmp); throw new RuntimeException('ecriture'); }
}

function candidature_verrou(string $chemin, callable $f): mixed
{
    if (!is_dir(dirname($chemin)) && !@mkdir(dirname($chemin), 0750, true)) throw new RuntimeException('ecriture');
    $h = @fopen($chemin, 'c');
    if ($h === false) throw new RuntimeException('verrou');
    if (!flock($h, LOCK_EX)) { fclose($h); throw new RuntimeException('verrou'); }
    try { return $f(); } finally { flock($h, LOCK_UN); fclose($h); }
}

function candidature_prochain_envoi(array $journal, int $maintenant): int
{
    $dates = array_map(fn($e) => (int)($e['t'] ?? 0), $journal);
    rsort($dates);
    return max($maintenant, ($dates[0] ?? 0) + CANDIDATURE_INTERVALLE, count($dates) >= 40 ? $dates[39] + 3600 : 0);
}

function candidature_pdf_televerse(): ?array
{
    if (!isset($_FILES['cv']) || ($_FILES['cv']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
    $f = $_FILES['cv'];
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 5 * 1024 * 1024 || !is_uploaded_file($f['tmp_name'])) throw new RuntimeException('cv');
    $pdf = file_get_contents($f['tmp_name']);
    if ($pdf === false || !str_starts_with($pdf, '%PDF-') || (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) !== 'application/pdf') throw new RuntimeException('cv');
    return ['nom' => mb_substr(basename(str_replace('\\', '/', $f['name'])), 0, 160), 'taille' => strlen($pdf), 'donnees' => base64_encode($pdf)];
}

function candidature_transport(array $m, ?string $pdf): bool
{
    $frontiere = 'kami_' . bin2hex(random_bytes(18));
    $headers = ['From' => 'Joanna Albert <joanna@kamicastle.art>', 'Reply-To' => 'joanna@kamicastle.art', 'MIME-Version' => '1.0', 'Content-Type' => 'multipart/mixed; boundary="' . $frontiere . '"'];
    $body = '--' . $frontiere . "\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($m['text']));
    if ($pdf !== null) $body .= '--' . $frontiere . "\r\nContent-Type: application/pdf; name=CV-Joanna-Albert.pdf\r\nContent-Disposition: attachment; filename=CV-Joanna-Albert.pdf\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($pdf));
    $body .= '--' . $frontiere . "--\r\n";
    return mail($m['to'], '=?UTF-8?B?' . base64_encode($m['subject']) . '?=', $body, $headers, '-fjoanna@kamicastle.art');
}

/** Réservation atomique avant transport ; une tentative incertaine n'est jamais rejouée. */
function candidature_transmettre(string $prive, array $m, ?string $pdf, ?callable $transport = null, ?int $maintenant = null): array
{
    $maintenant ??= time();
    return candidature_verrou($prive . '/candidatures.lock', function () use ($prive, $m, $pdf, $transport, $maintenant) {
        $fichier = $prive . '/candidatures.json';
        $journal = candidature_lire($fichier);
        $empreinte = hash('sha256', $m['offre'] . '|' . $m['to'] . '|' . $m['text'] . '|' . ($pdf ?? ''));
        foreach ($journal as $ancien) {
            if (($ancien['id'] ?? '') === $m['id']) return ['ok' => ($ancien['etat'] ?? '') === 'accepte', 'err' => 'verification_requise'];
            // Les premières versions ne conservaient pas le destinataire : leur
            // tentative reste protégée, même si la lettre a depuis été reformulée.
            if (($ancien['empreinte'] ?? '') === $empreinte || (($ancien['offre'] ?? '') === $m['offre'] && (!isset($ancien['to']) || $ancien['to'] === $m['to']))) return ['ok' => false, 'err' => 'doublon'];
        }
        $prochain = candidature_prochain_envoi($journal, $maintenant);
        if ($prochain > $maintenant) return ['ok' => false, 'err' => 'patience', 'prochainEnvoi' => $prochain];
        $journal[] = ['id' => $m['id'], 'empreinte' => $empreinte, 'offre' => $m['offre'], 'to' => $m['to'], 't' => $maintenant, 'etat' => 'en_cours'];
        candidature_ecrire($fichier, $journal);
        try {
            $ok = ($transport ?? 'candidature_transport')($m, $pdf);
            $etat = $ok ? 'accepte' : 'refuse';
        } catch (Throwable $e) { $ok = false; $etat = 'incertain'; }
        $journal[array_key_last($journal)]['etat'] = $etat;
        candidature_ecrire($fichier, $journal);
        return ['ok' => $ok, 'err' => $ok ? null : ($etat === 'incertain' ? 'verification_requise' : 'transport')];
    });
}

/** Lit toutes les candidatures enregistrées côté serveur (journal unitaire + file durable). */
function candidature_historique_serveur(string $prive): array
{
    $parCle = [];
    $priorite = ['accepte' => 6, 'en_cours' => 5, 'attente' => 4, 'incertain' => 3, 'doublon' => 2, 'refuse' => 1];
    $ajouter = function (array $entree, string $source, int $defautTemps = 0) use (&$parCle, $priorite): void {
        $offre = is_string($entree['offre'] ?? null) ? $entree['offre'] : '';
        $etat = is_string($entree['etat'] ?? null) ? $entree['etat'] : '';
        if ($offre === '' || $etat === '' || $etat === 'brouillon' || $etat === 'annule') return;
        $to = is_string($entree['to'] ?? null) ? $entree['to'] : (is_string($entree['email'] ?? null) ? $entree['email'] : '');
        $id = is_string($entree['id'] ?? null) ? $entree['id'] : '';
        $t = (int)($entree['t'] ?? $entree['debut'] ?? $defautTemps);
        $titre = is_string($entree['titre'] ?? null) ? $entree['titre'] : '';
        $entreprise = is_string($entree['entreprise'] ?? null) ? $entree['entreprise'] : '';
        $cle = $offre . '|' . $to;
        $item = ['id' => $id, 'offre' => $offre, 'to' => $to, 'titre' => $titre, 'entreprise' => $entreprise, 't' => $t, 'etat' => $etat, 'source' => $source];
        if (!isset($parCle[$cle])) { $parCle[$cle] = $item; return; }
        $actuel = $parCle[$cle];
        $pNew = $priorite[$etat] ?? 0;
        $pOld = $priorite[$actuel['etat']] ?? 0;
        if ($pNew > $pOld || ($pNew === $pOld && $t >= $actuel['t'])) {
            if ($item['titre'] === '' && $actuel['titre'] !== '') $item['titre'] = $actuel['titre'];
            if ($item['entreprise'] === '' && $actuel['entreprise'] !== '') $item['entreprise'] = $actuel['entreprise'];
            $parCle[$cle] = $item;
        } else {
            if ($actuel['titre'] === '' && $item['titre'] !== '') $parCle[$cle]['titre'] = $item['titre'];
            if ($actuel['entreprise'] === '' && $item['entreprise'] !== '') $parCle[$cle]['entreprise'] = $item['entreprise'];
        }
    };
    foreach (candidature_lire($prive . '/candidatures.json') as $j) {
        if (is_array($j)) $ajouter($j, 'individuelle');
    }
    $file = candidature_lire($prive . '/candidatures-file.json');
    $modifieLe = (int)($file['modifieLe'] ?? 0);
    foreach (($file['dossiers'] ?? []) as $d) {
        if (is_array($d)) $ajouter($d, 'file', $modifieLe);
    }
    $liste = array_values($parCle);
    usort($liste, fn(array $a, array $b) => $b['t'] <=> $a['t']);
    return $liste;
}

function candidature_catalogue(string $prive): array
{
    require_once dirname(__DIR__) . '/veille/authenticite.php';
    foreach ([
        $prive . '/veille/snapshot.json',
        $prive . '/veille/snapshot.bak.json',
        $prive . '/veille/catalogue-reference.json',
        dirname(__DIR__) . '/data/offres.json',
    ] as $chemin) {
        if (!is_file($chemin)) continue;
        try {
            $doc = candidature_lire($chemin);
            $offres = kami_offres_authentiques($doc['offres'] ?? []);
            if ($offres) return $offres;
        } catch (Throwable $e) {
            // Repli sur la source suivante si un fichier intermédiaire est illisible.
        }
    }
    return [];
}

function candidature_envoyer(): never
{
    global $PRIVE, $BAC;
    if ($BAC !== '') sortir(['ok' => false, 'err' => 'bac'], 403);
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 6 * 1024 * 1024) sortir(['ok' => false, 'err' => 'cv'], 413);
    try {
        $m = candidature_preparer($_POST, candidature_catalogue($PRIVE));
        $piece = candidature_pdf_televerse();
        $resultat = candidature_transmettre($PRIVE, $m, $piece ? base64_decode($piece['donnees'], true) : null);
        sortir($resultat, $resultat['ok'] ? 200 : 409);
    } catch (Throwable $e) { sortir(['ok' => false, 'err' => $e->getMessage()], 422); }
}
