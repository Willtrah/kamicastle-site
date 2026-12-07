<?php
require_once __DIR__ . "/authenticite.php";
/** Historique indépendant de la disponibilité : jamais purgé par une collecte.
 * Les offres absentes restent consultables, sans promesse qu'elles sont ouvertes. */
function kami_historique(array $historique, array $precedentes, array $courantes): array
{
    $parId = [];
    foreach (array_merge($historique, $precedentes, $courantes) as $offre) {
        if (is_array($offre) && !empty($offre['id']) && ($offre['origine'] ?? '') === 'reelle') {
            $parId[(string)$offre['id']] = kami_compacter_offre($offre);
        }
    }
    // Fiches reconnues non réelles (accueil de site sans annonce) : jamais affichées, même si un ancien état les garde.
    global $STATIQUE;
    $ecartees = isset($STATIQUE) ? json_decode((string)@file_get_contents($STATIQUE . '/annonces_ecartees.json'), true) : null;
    foreach ((is_array($ecartees['ids'] ?? null) ? $ecartees['ids'] : []) as $id) {
        unset($parId[(string)$id]);
    }
    return kami_offres_authentiques(array_values($parId), false);
}
function kami_archives(array $historique, array $courantes): array
{
    $actives = array_fill_keys(array_column($courantes, 'id'), true);
    return array_values(array_filter($historique, function ($o) use ($actives) { return !isset($actives[$o['id']]); }));
}
