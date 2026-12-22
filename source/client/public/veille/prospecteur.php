<?php
declare(strict_types=1);
// Le chargeur du domaine impose la connexion avant l'exécution de ce script.
// Le workflow confirme ce verrou sur ce chemin précis avant d'écrire le lot.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('Cross-Origin-Resource-Policy: same-origin');
header('X-Content-Type-Options: nosniff');

function indisponibleProspecteur(int $code): void {
    http_response_code($code);
    echo '{}';
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    indisponibleProspecteur(405);
}
if (($_SERVER['HTTP_HOST'] ?? '') !== 'kamicastle.art'
    || ($_SERVER['HTTP_X_KAMI_PROSPECTEUR'] ?? '') !== '1'
    || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin') {
    indisponibleProspecteur(403);
}
$doc = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
if (!$doc) indisponibleProspecteur(503);
$dossier = dirname($doc) . '/kami_prive/veille';
if (realpath($dossier) !== $dossier) indisponibleProspecteur(503);

// Deux emplacements fixes : lot du jour et lot précédent. Ils sont fusionnés
// pour backfill des annonces générales, dédoublonnés par identifiant et URL.
$lots = [];
foreach (['prospecteur-0.json','prospecteur-1.json'] as $nom) {
    $chemin = $dossier . '/' . $nom;
    if (!is_file($chemin) || is_link($chemin)) continue;
    $brut = @file_get_contents($chemin, false, null, 0, 262145);
    if (!$brut || strlen($brut) > 262144) continue;
    $lot = json_decode($brut, true, 16);
    if (!is_array($lot) || !is_string($lot['genereLe'] ?? null)
        || !preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/D', $lot['genereLe'])
        || !is_array($lot['sources'] ?? null)
        || !is_array($lot['pistes'] ?? null) || count($lot['pistes']) > 40
        || !in_array($lot['moteur'] ?? null, ['E5', 'lexical'], true)) continue;
    $lots[] = $lot;
}
if (!$lots) indisponibleProspecteur(503);
usort($lots, fn($a, $b) => strcmp($b['genereLe'], $a['genereLe']));
// Consultation d'un seul relevé pour le bilan. L'appel sans paramètre reste
// la fusion des deux lots utilisée par les annonces générales.
if (isset($_GET['releve'])) {
    $releve = $_GET['releve'];
    if ($releve !== 'dernier' && $releve !== 'precedent') indisponibleProspecteur(400);
    $rang = $releve === 'dernier' ? 0 : 1;
    if (!isset($lots[$rang])) indisponibleProspecteur(404);
    echo json_encode($lots[$rang], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
$fusion = $lots[0];
$vues = [];
$pistes = [];
foreach ($lots as $lot) {
    foreach ($lot['pistes'] as $piste) {
        $offre = is_array($piste) ? ($piste['offre'] ?? null) : null;
        if (!is_array($offre)) continue;
        $cle = (string)($offre['id'] ?? '') . '|' . (string)($offre['urlOrigine'] ?? '');
        if ($cle === '|' || isset($vues[$cle])) continue;
        $vues[$cle] = true;
        $pistes[] = $piste;
        if (count($pistes) >= 80) break 2;
    }
}
$fusion['pistes'] = $pistes;
echo json_encode($fusion, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
