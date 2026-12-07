<?php
/** File privée durable. Aucune entrée n'est ajoutée à la sélection après consentement. */
declare(strict_types=1);
require_once __DIR__ . '/candidature.php';

function candidature_file_vide(): array
{
    return ['id' => bin2hex(random_bytes(16)), 'revision' => 0, 'etat' => 'brouillon', 'dossiers' => [], 'cv' => null, 'pieces' => [], 'consentement' => null, 'prochainEnvoi' => 0];
}
function candidature_file_lire(string $prive): array
{
    return candidature_lire($prive . '/candidatures-file.json', candidature_file_vide());
}
function candidature_file_ecrire(string $prive, array &$file): void
{
    $file['revision'] = (int)$file['revision'] + 1;
    $file['modifieLe'] = time();
    candidature_ecrire($prive . '/candidatures-file.json', $file);
}
function candidature_file_vue(array $file, int $maintenant, ?string $prive = null): array
{
    unset($file['pieces']);
    $file['restants'] = count(array_filter($file['dossiers'], fn($d) => in_array($d['etat'], ['attente', 'envoi'], true)));
    $file['estimationSecondes'] = $file['restants'] ? max(0, ($file['prochainEnvoi'] ?? 0) - $maintenant) + max(0, $file['restants'] - 1) * CANDIDATURE_INTERVALLE : 0;
    $file['cadenceSecondes'] = CANDIDATURE_INTERVALLE;
    if ($prive !== null) {
        try {
            $file['historique'] = candidature_historique_serveur($prive);
        } catch (Throwable $e) {
            $file['historique'] = [];
        }
    }
    // Le marqueur est écrit par le vrai cron interne ; aucune promesse de travail hors onglet sinon.
    return $file;
}

function candidature_file_modifier(string $prive, string $operation, array $p, array $offres, ?array $cv = null, ?int $maintenant = null): array
{
    $maintenant ??= time();
    return candidature_verrou($prive . '/candidatures-file.lock', function () use ($prive, $operation, $p, $offres, $cv, $maintenant) {
        $file = candidature_file_lire($prive);
        if ($operation === 'etat') return candidature_file_vue($file, $maintenant, $prive);
        if ($operation === 'sauver') {
            if (!in_array($file['etat'], ['brouillon', 'terminee', 'annulee'], true)) throw new RuntimeException('file_active');
            if ((int)($p['revision'] ?? -1) !== $file['revision']) throw new RuntimeException('conflit');
            $entrees = $p['dossiers'] ?? null;
            if (!is_array($entrees)) throw new RuntimeException('confirmation');
            $anciens = array_column($file['dossiers'], null, 'id');
            $nouveaux = []; $ids = []; $offresVues = [];
            foreach ($entrees as $d) {
                if (!is_array($d)) throw new RuntimeException('confirmation');
                $id = $d['id'] ?? '';
                if (!is_string($id) || isset($ids[$id])) throw new RuntimeException('confirmation');
                $ids[$id] = true;
                if (isset($anciens[$id]) && $anciens[$id]['etat'] !== 'brouillon') {
                    $nouveaux[] = $anciens[$id];
                    $offresVues[$anciens[$id]['offre']] = true;
                    continue;
                }
                try {
                    $m = candidature_preparer(array_replace($d, ['confirme' => 'oui']), $offres);
                } catch (RuntimeException $e) {
                    $ancien = $anciens[$id] ?? null;
                    // Une offre retirée ne bloque pas les autres brouillons. Seule sa copie
                    // déjà enregistrée peut rester hors sélection, sans nouveau texte/contact.
                    if ($e->getMessage() !== 'destinataire' || $ancien === null
                        || ($d['choisi'] ?? null) !== false
                        || ($d['offre'] ?? null) !== $ancien['offre']
                        || ($d['email'] ?? null) !== $ancien['email']) throw $e;
                    if (isset($offresVues[$ancien['offre']])) throw new RuntimeException('doublon');
                    $offresVues[$ancien['offre']] = true;
                    $nouveaux[] = array_replace($ancien, ['choisi' => false, 'relu' => false,
                        'message' => 'Offre ou contact absent du catalogue actif. Ancien brouillon conservé hors sélection ; aucun envoi autorisé.']);
                    continue;
                }
                if (isset($offresVues[$m['offre']])) throw new RuntimeException('doublon');
                $offresVues[$m['offre']] = true;
                $o = null; foreach ($offres as $item) if ($item['id'] === $m['offre']) { $o = $item; break; }
                $nouveaux[] = ['id' => $id, 'offre' => $m['offre'], 'titre' => $o['titre'], 'entreprise' => $o['entreprise'] ?? '', 'email' => $m['to'], 'texte' => $m['text'], 'choisi' => ($d['choisi'] ?? false) === true, 'relu' => ($d['relu'] ?? false) === true, 'etat' => 'brouillon', 'message' => '', 'tente' => false];
            }
            // L'historique des tentatives ne peut pas être supprimé par un client ancien.
            foreach ($anciens as $id => $d) if (!isset($ids[$id]) && $d['etat'] !== 'brouillon') $nouveaux[] = $d;
            if ($cv !== null) {
                $cle = hash('sha256', $cv['donnees']);
                $file['pieces'][$cle] = $cv;
                $file['cv'] = ['id' => $cle, 'nom' => $cv['nom'], 'taille' => $cv['taille']];
            } elseif (($p['retirerCv'] ?? false) === true) $file['cv'] = null;
            $piecesUtiles = array_filter(array_map(fn($d) => $d['piece']['id'] ?? null, $nouveaux));
            if ($file['cv'] !== null) $piecesUtiles[] = $file['cv']['id'];
            $file['pieces'] = array_intersect_key($file['pieces'], array_fill_keys($piecesUtiles, true));
            $file['dossiers'] = $nouveaux;
            $file['etat'] = 'brouillon';
        } elseif ($operation === 'lancer') {
            if ($file['etat'] !== 'brouillon' || (int)($p['revision'] ?? -1) !== $file['revision']) throw new RuntimeException('conflit');
            if (($p['confirme'] ?? '') !== 'oui') throw new RuntimeException('confirmation');
            // « Postuler partout » : Joanna confirme toute la sélection présente d'un seul geste ;
            // la relecture lettre par lettre devient facultative. Le consentement garde la trace de ce choix.
            $express = ($p['express'] ?? '') === 'oui';
            $choisis = [];
            foreach ($file['dossiers'] as &$d) {
                if (!$d['choisi'] || $d['etat'] !== 'brouillon') continue;
                if (!$d['relu'] && !$express) throw new RuntimeException('relecture');
                candidature_preparer(array_replace($d, ['confirme' => 'oui']), $offres);
                $d['etat'] = 'attente'; $d['piece'] = $file['cv'];
                $choisis[] = $d['id'];
            }
            unset($d);
            if (!$choisis) throw new RuntimeException('confirmation');
            $file['consentement'] = ['t' => $maintenant, 'dossiers' => $choisis, 'portee' => $express ? 'postuler_partout' : 'selection_presente', 'empreinte' => hash('sha256', json_encode($file['dossiers'], JSON_THROW_ON_ERROR))];
            $file['etat'] = 'active';
            $file['prochainEnvoi'] = candidature_prochain_envoi(candidature_lire($prive . '/candidatures.json'), $maintenant);
        } elseif ($operation === 'pause') {
            if ($file['etat'] === 'active') $file['etat'] = 'pause';
        } elseif ($operation === 'reprendre') {
            if ($file['etat'] !== 'pause' || empty($file['consentement'])) throw new RuntimeException('confirmation');
            $file['etat'] = 'active';
        } elseif ($operation === 'annuler') {
            $file['etat'] = 'annulee';
            foreach ($file['dossiers'] as &$d) if ($d['etat'] === 'attente') { $d['etat'] = 'annule'; $d['choisi'] = false; $d['message'] = 'Annulée avant transmission.'; }
            unset($d);
        } else throw new RuntimeException('operation');
        candidature_file_ecrire($prive, $file);
        return candidature_file_vue($file, $maintenant, $prive);
    });
}

/** Un seul départ au maximum. Appel authentifié ou CLI seulement, jamais depuis une visite publique. */
function candidature_file_worker(string $prive, array $offres, ?callable $transport = null, ?int $maintenant = null): array
{
    $maintenant ??= time();
    $depart = candidature_verrou($prive . '/candidatures-file.lock', function () use ($prive, $offres, $maintenant) {
        $file = candidature_file_lire($prive);
        if ($file['etat'] !== 'active' || empty($file['consentement'])) return null;
        foreach ($file['dossiers'] as &$d) {
            if ($d['etat'] !== 'envoi') continue;
            // Crash ou connexion interrompue : jamais de nouvel appel mail() pour cette tentative.
            if (($d['debut'] ?? $maintenant) + 120 > $maintenant) return null;
            $journal = candidature_lire($prive . '/candidatures.json');
            $ancien = null; foreach ($journal as $j) if (($j['id'] ?? '') === $d['id']) { $ancien = $j; break; }
            $d['etat'] = ($ancien['etat'] ?? '') === 'accepte' ? 'accepte' : 'incertain';
            $d['choisi'] = false;
            $d['message'] = $d['etat'] === 'accepte' ? 'Acceptée par le transport. Réception non garantie.' : 'Résultat incertain. Vérifie ton courrier ; cette tentative ne sera pas relancée.';
            if ($d['etat'] === 'incertain') $file['etat'] = 'pause';
            candidature_file_ecrire($prive, $file);
            return null;
        }
        unset($d);
        $prochain = candidature_prochain_envoi(candidature_lire($prive . '/candidatures.json'), $maintenant);
        if ($prochain > $maintenant) {
            if ($file['prochainEnvoi'] !== $prochain) { $file['prochainEnvoi'] = $prochain; candidature_file_ecrire($prive, $file); }
            return null;
        }
        foreach ($file['dossiers'] as &$d) {
            if ($d['etat'] !== 'attente') continue;
            if (!in_array($d['id'], $file['consentement']['dossiers'], true)) throw new RuntimeException('confirmation');
            try { $m = candidature_preparer(array_replace($d, ['confirme' => 'oui']), $offres); }
            catch (RuntimeException $e) {
                $d['etat'] = 'refuse'; $d['choisi'] = false; $d['message'] = 'Offre ou contact absent du catalogue actif. Aucun email envoyé.';
                $file['etat'] = 'pause'; candidature_file_ecrire($prive, $file); return null;
            }
            $pdf = null;
            if ($d['piece'] !== null) {
                $piece = $file['pieces'][$d['piece']['id']] ?? null;
                if (!$piece || ($pdf = base64_decode($piece['donnees'], true)) === false || !str_starts_with($pdf, '%PDF-')) throw new RuntimeException('cv');
            }
            $d['etat'] = 'envoi'; $d['debut'] = $maintenant; $d['tente'] = true; $d['message'] = 'Transmission en cours…';
            candidature_file_ecrire($prive, $file);
            return ['m' => $m, 'pdf' => $pdf];
        }
        unset($d);
        $file['etat'] = 'terminee'; candidature_file_ecrire($prive, $file); return null;
    });
    if ($depart !== null) {
        try { $resultat = candidature_transmettre($prive, $depart['m'], $depart['pdf'], $transport, $maintenant); }
        catch (Throwable $e) { $resultat = ['ok' => false, 'err' => 'verification_requise']; }
        candidature_verrou($prive . '/candidatures-file.lock', function () use ($prive, $depart, $resultat, $maintenant) {
            $file = candidature_file_lire($prive);
            foreach ($file['dossiers'] as &$d) if ($d['id'] === $depart['m']['id']) {
                $code = $resultat['err'] ?? '';
                $d['etat'] = $resultat['ok'] ? 'accepte' : match ($code) { 'patience' => $file['etat'] === 'annulee' ? 'annule' : 'attente', 'doublon' => 'doublon', 'transport' => 'refuse', default => 'incertain' };
                $d['choisi'] = $d['etat'] === 'attente';
                $d['message'] = match ($d['etat']) {
                    'accepte' => 'Acceptée par le transport. Réception non garantie.',
                    'attente' => 'En attente du prochain créneau.',
                    'doublon' => 'Une candidature existe déjà pour cette offre et ce contact.',
                    'annule' => 'Annulée avant transmission.',
                    'refuse' => 'Transport refusé. Vérifie ton courrier avant une nouvelle démarche.',
                    default => 'Résultat incertain. Vérifie ton courrier ; cette tentative ne sera pas relancée.',
                };
                if (in_array($d['etat'], ['incertain', 'refuse'], true) && $file['etat'] === 'active') $file['etat'] = 'pause';
            }
            unset($d);
            $file['prochainEnvoi'] = $resultat['prochainEnvoi'] ?? ($maintenant + CANDIDATURE_INTERVALLE);
            if ($file['etat'] === 'active' && !array_filter($file['dossiers'], fn($d) => in_array($d['etat'], ['attente', 'envoi'], true))) $file['etat'] = 'terminee';
            candidature_file_ecrire($prive, $file);
        });
    }
    return candidature_file_vue(candidature_file_lire($prive), $maintenant, $prive);
}

function candidature_file_action(): never
{
    global $PRIVE, $BAC;
    if ($BAC !== '') sortir(['ok' => false, 'err' => 'bac'], 403);
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 32 * 1024 * 1024) sortir(['ok' => false, 'err' => 'trop_gros'], 413);
    try {
        $operation = (string)($_POST['operation'] ?? 'etat');
        $p = isset($_POST['donnees']) ? json_decode($_POST['donnees'], true, 512, JSON_THROW_ON_ERROR) : [];
        if (!is_array($p)) throw new RuntimeException('confirmation');
        $offres = in_array($operation, ['sauver', 'lancer', 'avancer'], true) ? candidature_catalogue($PRIVE) : [];
        $file = $operation === 'avancer' ? candidature_file_worker($PRIVE, $offres) : candidature_file_modifier($PRIVE, $operation, $p, $offres, $operation === 'sauver' ? candidature_pdf_televerse() : null);
        // Cron de 5 minutes sur l'hébergement partagé ; une minute de tolérance.
        $file['cronActif'] = is_file($PRIVE . '/candidatures-cron.json') && (candidature_lire($PRIVE . '/candidatures-cron.json')['t'] ?? 0) > time() - 360;
        sortir(['ok' => true, 'file' => $file]);
    } catch (Throwable $e) { sortir(['ok' => false, 'err' => $e->getMessage()], 409); }
}
