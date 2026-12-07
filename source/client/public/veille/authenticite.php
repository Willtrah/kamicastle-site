<?php
/** Publication prudente : une ancienne fiche ou une page carrière n'est pas une preuve de poste.
 * Ce filtre s'applique aussi aux snapshots déjà présents, avant la prochaine collecte.
 * Un blocage HTTP (403/429) n'est jamais qualifié de fraude : les flux officiels restent une preuve distincte.
 */
function kami_url_generique(string $url): bool
{
    $path = strtolower(rtrim(rawurldecode((string)parse_url($url, PHP_URL_PATH)), '/'));
    $query = (string)parse_url($url, PHP_URL_QUERY);
    // Certains ATS utilisent exclusivement un identifiant en query string.
    if (preg_match('/(?:^|&)(?:gh_jid|jobid|job_id|vacancyid|id)=\w+/i', $query)) return false;
    return $path === '' || (bool)preg_match('#(?:^|/)(?:[a-z]{2}|careers|career|carrieres|carrières|recrutement|jobs|job-search|remote-jobs|offres|offres-demploi|emplois|vacancies|vacancy-search-results\.aspx)$#u', $path);
}

function kami_raison_exclusion(array $o, bool $active = true): ?string
{
    if (($o['origine'] ?? '') !== 'reelle') return 'fiche sans provenance réelle';
    $id = (string)($o['id'] ?? '');
    $url = (string)($o['urlOrigine'] ?? '');
    $titre = (string)($o['titre'] ?? '');
    if (strpos($id, 'reprise-') === 0 || ($o['sources'][0]['sourceId'] ?? '') === 'reprise') {
        return 'ancien catalogue non confirmé par un flux de postes ouverts';
    }
    if (!preg_match('#^https?://#i', $url) || !filter_var($url, FILTER_VALIDATE_URL)) return 'lien de candidature invalide';
    if (kami_url_generique($url)) return 'page générale, pas une fiche de poste';
    if (preg_match('/\b(?:example\.invalid|example\.com|localhost)\b/i', $url) || preg_match('/\[EXEMPLE\]|démonstration fictive/iu', $titre)) return 'démonstration';
    if (preg_match('/\b(?:nanostructur\w*|heterostructur\w*|photovoltaic\w*|optoelectronic\w*|quantum|van der waals)\b/iu', $titre)) return 'recherche scientifique hors métier';
    if ($active && preg_match('/\b(?:talent pool|talent community|expression of interest|speculative application|open application|candidature spontanée|vivier de talents)\b/iu', $titre)) return 'vivier, pas un poste ouvert identifié';
    if ($active && !empty($o['_fin']) && strtotime($o['_fin']) !== false && strtotime($o['_fin']) < time()) return 'date de clôture dépassée';
    global $STATIQUE, $PRIVE;
    if ($active && isset($PRIVE)) {
        // Le fichier est remplacé atomiquement : un nouvel inode invalide le cache de la requête.
        static $signature = null, $controle = [];
        $f = $PRIVE.'/controle-liens.json';
        clearstatcache(true,$f);
        $st = is_file($f) ? stat($f) : false;
        $sig = $f.':'.($st ? $st['ino'].':'.$st['size'].':'.$st['mtime'] : 'absent');
        if ($sig !== $signature) {
            $controle = $st ? (json_decode((string)file_get_contents($f),true) ?: []) : [];
            $signature = $sig;
        }
        if (($controle['pages'][hash('sha256',$url)]['statut'] ?? '') === 'retiree') return 'Page retirée ou fermeture constatée';
    }
    static $cache = [];
    $fichier = ($STATIQUE ?? __DIR__ . '/../data') . '/annonces_ecartees.json';
    if (!isset($cache[$fichier])) $cache[$fichier] = json_decode((string)@file_get_contents($fichier), true) ?: [];
    $regles = $cache[$fichier];
    if (in_array($id, $regles['ids'] ?? [], true)) return 'exclusion documentée';
    foreach ($regles['retraits'] ?? [] as $r) {
        if (($r['id'] ?? '') !== $id && ($r['url'] ?? '') !== $url) continue;
        // Un 404 ponctuel ne condamne pas le poste pour toujours : contrôle à nouveau après 7 jours.
        if (!empty($r['jusqua']) && strtotime($r['jusqua']) < time()) continue;
        if (!$active && ($r['type'] ?? '') === 'retiree') continue;
        return (string)($r['raison'] ?? 'annonce à revérifier');
    }
    return null;
}

function kami_offres_authentiques(array $offres, bool $active = true): array
{
    return array_values(array_filter($offres, fn($o) => is_array($o) && kami_raison_exclusion($o, $active) === null));
}

/** Ne jamais rajeunir une annonce parce qu'une source en panne a conservé son ancienne copie. */
function kami_dernier_ok(array $offre, ?string $precedent, string $maintenant): ?string
{
    // Gardée faute de source lisible, ou absente de ce passage : sa dernière vue réelle ne change pas.
    return (!empty($offre['_sourceEnPanne']) && empty($offre['_verifie'])) || !empty($offre['_absente']) ? $precedent : $maintenant;
}

function kami_url_canonique_source(string $url): string
{
    $p = parse_url(trim($url));
    if (!is_array($p) || empty($p['host'])) {
        return rtrim(strtolower(trim($url)), '/');
    }
    $scheme = strtolower($p['scheme'] ?? 'https');
    $host = strtolower($p['host']);
    $port = isset($p['port']) ? ':' . $p['port'] : '';
    $path = rtrim((string)($p['path'] ?? ''), '/');
    $query = '';
    if (!empty($p['query'])) {
        parse_str($p['query'], $q);
        foreach (array_keys($q) as $k) {
            if (preg_match('/^(utm_|fbclid$|gclid$|se$|v$)/i', (string)$k)) {
                unset($q[$k]);
            }
        }
        if ($q) {
            ksort($q);
            $query = '?' . http_build_query($q);
        }
    }
    return $scheme . '://' . $host . $port . $path . $query;
}

/** Garde au plus une entrée par sourceId (évite l'explosion exponentielle des URL de suivi Careerjet/Adzuna). */
function kami_compacter_sources(array $sources): array
{
    $parCle = [];
    foreach ($sources as $idx => $s) {
        if (!is_array($s)) {
            continue;
        }
        $sid = trim((string)($s['sourceId'] ?? ''));
        $url = trim((string)($s['url'] ?? ''));
        $cle = $sid !== '' ? 'id:' . strtolower($sid) : ($url !== '' ? 'url:' . kami_url_canonique_source($url) : 'idx:' . $idx);
        if (!isset($parCle[$cle])) {
            $parCle[$cle] = $s;
            continue;
        }
        $existant = $parCle[$cle];
        if (!empty($s['vuLe']) && (empty($existant['vuLe']) || strcmp((string)$s['vuLe'], (string)$existant['vuLe']) > 0)) {
            $existant['vuLe'] = $s['vuLe'];
            if ($url !== '' && preg_match('#^https?://#i', $url)) {
                $existant['url'] = $url;
            }
        } elseif (empty($existant['url']) && $url !== '') {
            $existant['url'] = $url;
        }
        if (empty($existant['nom']) && !empty($s['nom'])) {
            $existant['nom'] = $s['nom'];
        }
        $parCle[$cle] = $existant;
    }
    return array_slice(array_values($parCle), 0, 12);
}

function kami_compacter_contacts(array $contacts): array
{
    $vus = [];
    $res = [];
    foreach ($contacts as $c) {
        if (!is_array($c)) {
            continue;
        }
        $cle = ((string)($c['type'] ?? '')) . '|' . ((string)($c['valeur'] ?? ''));
        if (isset($vus[$cle])) {
            continue;
        }
        $vus[$cle] = true;
        $res[] = $c;
    }
    return $res;
}

function kami_compacter_offre(array $o): array
{
    if (isset($o['sources']) && is_array($o['sources'])) {
        $o['sources'] = kami_compacter_sources($o['sources']);
    }
    if (isset($o['contacts']) && is_array($o['contacts'])) {
        $o['contacts'] = kami_compacter_contacts($o['contacts']);
    }
    return $o;
}

