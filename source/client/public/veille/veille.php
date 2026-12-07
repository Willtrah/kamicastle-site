<?php
/**
 * La veille de Kami — relit toute seule les vraies annonces d'emploi.
 *
 * Ce que fait ce fichier :
 *  - lit des sources publiques : flux des studios (Ankama, Superprod, Larian, Skydance…), JobVFX, AFJV, Magelis,
 *    et les grands sites d'annonces qui publient leurs offres en accès libre (ArtStation, EURES, Himalayas, Jobicy, Remote OK) ;
 *  - ne garde que ce qui ressemble au métier de Joanna (animation 2D, layout, mapping…) ;
 *  - vérifie que chaque annonce est encore en ligne et pas expirée (lien qui répond, pas de « offre pourvue ») ;
 *  - écrit le résultat à côté du site (dossier kami_prive/veille), jamais dans les fichiers
 *    qu'une mise en ligne remplace.
 *
 * Quand ça tourne :
 *  - à la demande du site, au plus toutes les 6 heures (la page des offres le demande en arrivant) ;
 *  - ou par une tâche planifiée du serveur (ligne de commande : php veille.php).
 *
 * Réglages et mots-clés : motifs.json (même dossier). Aucune dépendance.
 */

// ─── Réglages ────────────────────────────────────────────────────────────────
require_once __DIR__ . '/historique.php';
require_once __DIR__ . '/reprise.php';
require_once __DIR__ . '/diffuseurs.php';
require_once __DIR__ . '/controle_liens.php';
require_once __DIR__ . '/qualite-catalogue.php';
const VEILLE_VERSION     = '1.6';
const INTERVALLE_FRAIS   = 21600;   // 6 h : en dessous, la veille est considérée comme fraîche
const INTERVALLE_MANUEL  = 900;     // bouton « actualiser » : au plus toutes les 15 min
const DUREE_MAX          = 110;     // secondes : durée maximale d'une relecture
const AGE_MAX_AGREGATEUR = 75;      // jours : annonce sans date de fin
const AGE_MAX_FLUX_ATS   = 300;     // jours : flux officiel d'un studio (ne liste que les offres ouvertes)
const MAX_OFFRES         = 5000;
const JOURS_GARDE        = 7;
const ADRESSES_PAR_PASSAGE = 60;      // pages d'annonce lues par passage pour y trouver une adresse de candidature publiée
const ADRESSES_GARDE_JOURS = 7;       // une page déjà lue n'est relue qu'après ce délai       // jours : une annonce absente d'un passage reste affichée tant qu'elle a été vue récemment
const AGENT              = 'Mozilla/5.0 (compatible; KamiVeille/1.0; +https://kamicastle.art)';

const TEAMTAILOR = [
    ['id' => 'ankama', 'nom' => 'Ankama Recrutement', 'flux' => 'https://recrutement.ankama.com/jobs.rss', 'entreprise' => 'Ankama'],
    ['id' => 'embark', 'nom' => 'Embark Studios — recrutement', 'flux' => 'https://embarkstudios.teamtailor.com/jobs.rss', 'entreprise' => 'Embark Studios'],
    ['id' => 'sharkmob', 'nom' => 'Sharkmob — recrutement', 'flux' => 'https://sharkmob.teamtailor.com/jobs.rss', 'entreprise' => 'Sharkmob'],
    ['id' => 'fatshark', 'nom' => 'Fatshark — recrutement', 'flux' => 'https://fatshark.teamtailor.com/jobs.rss', 'entreprise' => 'Fatshark'],
    ['id' => 'gigglebug', 'nom' => 'Gigglebug Entertainment — recrutement', 'flux' => 'https://gigglebug.teamtailor.com/jobs.rss', 'entreprise' => 'Gigglebug Entertainment'],
    ['id' => 'goodgamestudios', 'nom' => 'Goodgame Studios — recrutement', 'flux' => 'https://goodgamestudios.teamtailor.com/jobs.rss', 'entreprise' => 'Goodgame Studios'],
    ['id' => 'starbreeze', 'nom' => 'Starbreeze — recrutement', 'flux' => 'https://starbreeze.teamtailor.com/jobs.rss', 'entreprise' => 'Starbreeze'],
    ['id' => 'hampa', 'nom' => 'Hampa Studio — recrutement', 'flux' => 'https://hampastudio.teamtailor.com/jobs.rss', 'entreprise' => 'Hampa Studio'],
    ['id' => 'sybo', 'nom' => 'SYBO — recrutement', 'flux' => 'https://sybo.teamtailor.com/jobs.rss', 'entreprise' => 'SYBO'],
];
const WERECRUIT = [
    ['id' => 'superprod', 'nom' => 'Superprod — recrutement', 'liste' => 'https://careers.werecruit.io/en/superprod', 'entreprise' => 'Superprod'],
];
/** Studios dont la plateforme de recrutement publie les offres en accès libre. Une ligne = une île de plus. */
const STUDIOS_ATS = [
    ['type'=>'lever', 'slug'=>'easybrain', 'entreprise'=>'Easybrain'],
    ['type'=>'greenhouse', 'slug'=>'disguisetechnologiesltd', 'entreprise'=>'Disguise'],
    // Sonde du 30 oct. 2026 (flux officiels lus depuis GitHub Actions) : studios réels, postes artistiques présents.
    ['type'=>'workable', 'slug'=>'moonbug-entertainment', 'entreprise'=>'Moonbug Entertainment'],
    ['type'=>'workable', 'slug'=>'rebellion', 'entreprise'=>'Rebellion'],
    ['type'=>'greenhouse', 'slug'=>'outfit7', 'entreprise'=>'Outfit7'],
    ['type' => 'ashby',           'slug' => 'voodoo',         'entreprise' => 'Voodoo'],
    ['type' => 'lever',           'slug' => 'larian',         'entreprise' => 'Larian Studios'],
    ['type' => 'lever',           'slug' => 'illumination',   'entreprise' => 'Illumination'],
    ['type' => 'lever',           'slug' => 'skydance',       'entreprise' => 'Skydance Animation'],
    ['type' => 'bamboohr',        'slug' => 'amuseanimation', 'entreprise' => 'Amuse Animation', 'lieu' => 'Las Palmas, Espagne'],
    ['type' => 'ashby',           'slug' => 'supercell',      'entreprise' => 'Supercell'],
    ['type' => 'greenhouse',      'slug' => 'manvsmachine',   'entreprise' => 'ManvsMachine'],
    ['type' => 'smartrecruiters', 'slug' => 'dontnod',        'entreprise' => 'Don’t Nod'],
    ['type' => 'workable',        'slug' => 'dwarf',          'entreprise' => 'Dwarf Animation'],
    ['type' => 'greenhouse',      'slug' => 'tripledotstudios', 'entreprise' => 'Tripledot Studios'],
    ['type' => 'greenhouse',      'slug' => 'scopely',        'entreprise' => 'Scopely'],
    ['type' => 'smartrecruiters', 'slug' => 'Gameloft',       'entreprise' => 'Gameloft'],
    ['type' => 'smartrecruiters', 'slug' => 'cdprojektred',   'entreprise' => 'CD Projekt Red'],
    // Beaucoup d'offres chez Ubisoft : on ne lit que les recherches utiles (la plateforme cherche dans les intitulés).
    // Studios d'animation et de motion design (pages carrières vérifiées le 28 oct. 2026).
    ['type' => 'bamboohr',        'slug' => 'lighthouse',     'entreprise' => 'Lighthouse Studios', 'lieu' => 'Kilkenny, Irlande'],
    ['type' => 'bamboohr',        'slug' => 'nwave',          'entreprise' => 'nWave Pictures', 'lieu' => 'Bruxelles, Belgique'],
    ['type' => 'recruitee',       'slug' => 'framestore',     'entreprise' => 'Framestore'],
    ['type' => 'greenhouse',      'slug' => 'brandnewschool', 'entreprise' => 'Brand New School'],
    ['type' => 'greenhouse',      'slug' => 'atomiccartoons', 'entreprise' => 'Atomic Cartoons'],
    ['type' => 'greenhouse',      'slug' => 'sonypicturesanimation', 'entreprise' => 'Sony Pictures Animation'],
    ['type' => 'smartrecruiters', 'slug' => 'mediaparticipations', 'entreprise' => 'Média-Participations (Dupuis, Dargaud, Ellipse)'],
    // Deuxième sonde (600 noms, 28 oct. 2026) : studios d'animation et de jeu vérifiés.
    ['type' => 'bamboohr', 'slug' => 'gurustudio', 'entreprise' => 'Guru Studio'],
    ['type' => 'bamboohr', 'slug' => 'mercuryfilmworks', 'entreprise' => 'Mercury Filmworks'],
    ['type' => 'greenhouse', 'slug' => 'blurstudio', 'entreprise' => 'Blur Studio'],
    ['type' => 'greenhouse', 'slug' => 'jamfilled', 'entreprise' => 'Jam Filled Entertainment'],
    ['type' => 'greenhouse', 'slug' => 'housemarque', 'entreprise' => 'Housemarque'],
    ['type' => 'greenhouse', 'slug' => 'remedy', 'entreprise' => 'Remedy Entertainment'],
    ['type' => 'greenhouse', 'slug' => 'wooga', 'entreprise' => 'Wooga'],
    ['type' => 'lever', 'slug' => 'avalanchestudios', 'entreprise' => 'Avalanche Studios'],
    ['type' => 'lever', 'slug' => 'crytek', 'entreprise' => 'Crytek'],
    ['type' => 'personio', 'slug' => 'deck13', 'entreprise' => 'Deck13'],
    ['type' => 'recruitee', 'slug' => '11bitstudios', 'entreprise' => '11 bit studios'],
    ['type' => 'recruitee', 'slug' => 'focusentertainment', 'entreprise' => 'Focus Entertainment'],
    ['type' => 'recruitee', 'slug' => 'tensquaregames', 'entreprise' => 'Ten Square Games'],
    ['type' => 'smartrecruiters', 'slug' => 'keywordsstudios', 'entreprise' => 'Keywords Studios'],
    ['type' => 'smartrecruiters', 'slug' => 'paradox', 'entreprise' => 'Paradox Interactive'],
    ['type' => 'smartrecruiters', 'slug' => 'peoplecanfly', 'entreprise' => 'People Can Fly'],
    ['type' => 'smartrecruiters', 'slug' => 'wildbrain', 'entreprise' => 'WildBrain'],
    ['type' => 'workable', 'slug' => 'bardel-entertainment', 'entreprise' => 'Bardel Entertainment'],
    ['type' => 'workable', 'slug' => 'keywords-intl1', 'entreprise' => 'Keywords Studios (Workable)'],
    ['type' => 'workable', 'slug' => 'hireframe', 'entreprise' => 'Hireframe'],
    ['type' => 'ashby', 'slug' => 'gismart', 'entreprise' => 'Gismart'],
    // Studios de jeu qui recrutent des animateurs 2D (offres repérées sur leur page carrières).
    ['type' => 'lever',           'slug' => 'jamcity',        'entreprise' => 'Jam City'],
    ['type' => 'lever',           'slug' => 'peakgames',      'entreprise' => 'Peak Games'],
    ['type' => 'lever',           'slug' => 'dreamgames',     'entreprise' => 'Dream Games'],
    ['type' => 'greenhouse',      'slug' => 'goodjobgames',   'entreprise' => 'Good Job Games'],
    ['type' => 'smartrecruiters', 'slug' => 'Ubisoft2',       'entreprise' => 'Ubisoft', 'q' => ['2D', 'animateur', 'animator', 'storyboard', 'concept artist', 'motion', 'illustrat', 'layout']],
    ['type' => 'lever',           'slug' => 'asobostudio',    'entreprise' => 'Asobo Studio', 'eu' => true],
    ['type' => 'personio',        'slug' => 'bigpoint',       'entreprise' => 'Bigpoint'],
];
/** Sites d'offres à distance : seules les offres ouvertes à l'Europe sont gardées. */
const FLUX_DISTANCE = [
    ['id' => 'dribbble', 'nom' => 'Dribbble — offres', 'flux' => 'https://dribbble.com/jobs.rss'],
    ['id' => 'wwr-design', 'nom' => 'We Work Remotely — design', 'flux' => 'https://weworkremotely.com/categories/remote-design-jobs.rss'],
];
const HOTES_OK = [
    'www.stimstudio.com', 'forticheprod.com', 'outfit7.com', 'job-boards.eu.greenhouse.io',
    'entreprise.francetravail.fr', 'api.francetravail.io', 'api.adzuna.com', 'serpapi.com', 'api.dataforseo.com', 'api.theirstack.com', 'search.api.careerjet.net', 'jooble.org', 'www.reed.co.uk', 'www.arbeitnow.com', 'remotive.com', 'rest.arbeitsagentur.de', 'jobsearch.api.jobtechdev.se', 'www.jobs.ch', 'www.workingnomads.com', 'www.themuse.com', 'www.jobindex.dk', 'www.coroflot.com', 'aproductions.co.uk', 'platige.com', 'studio100.com', 'www.toonboom.com', 'animationireland.com', 'www.telegael.com', 'www.skwigly.co.uk', 'www.cartoonbrew.com', 'www.awn.com', 'www.animationmagazine.net',
    'jobvfx.com', 'recrutement.ankama.com', 'careers.werecruit.io', 'emploi.afjv.com', 'www.magelis.org',
    'api.lever.co', 'api.eu.lever.co', 'jobs.lever.co', 'jobs.eu.lever.co', 'boards-api.greenhouse.io', 'job-boards.greenhouse.io', 'boards.greenhouse.io',
    'api.ashbyhq.com', 'jobs.ashbyhq.com', 'api.smartrecruiters.com', 'jobs.smartrecruiters.com', 'apply.workable.com',
    'dribbble.com', 'weworkremotely.com',
    'www.artstation.com', 'himalayas.app', 'jobicy.com', 'remoteok.com', 'europa.eu', 'animatedjobs.com', 'www.animatedjobs.com',
];
const EUROPE = ['FR', 'BE', 'LU', 'CH', 'ES', 'PT', 'DE', 'NL', 'DK', 'SE', 'NO', 'FI', 'IE', 'GB', 'IT', 'PL', 'CZ', 'HU', 'AT', 'CY', 'MT', 'GR', 'EE', 'LV', 'LT', 'RO', 'BG', 'SK', 'SI', 'HR', 'IS'];
const FRANCOPHONE = ['FR', 'BE', 'LU', 'CH'];

// ─── Chemins ─────────────────────────────────────────────────────────────────
$DOC = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
if ($DOC === '' || !is_dir($DOC)) {
    $DOC = dirname(__DIR__);                                  // ligne de commande : .../public_html
}
$PRIVE      = dirname($DOC) . '/kami_prive/veille';           // hors du web
$SNAPSHOT   = $PRIVE . '/snapshot.json';
$SNAPSHOT_BAK = $PRIVE . '/snapshot.bak.json';
$ETAT       = $PRIVE . '/etat.json';
$VERROU     = $PRIVE . '/verrou.lock';
$JETON      = $PRIVE . '/jeton.txt';
$COMPTES    = $PRIVE . '/comptes.json';                          // annonces envoyées par le robot des comptes (privé)
$JETON_ROBOT = $PRIVE . '/jeton_robot.txt';                       // jeton du robot, créé dans la chambre (600)
$CLES_API   = $PRIVE . '/cles_api.json';                         // clés France Travail et Adzuna (posées dans la chambre, 600)
$STATIQUE   = $DOC . '/data';
$JOURNAL    = [];
$MOTIFS     = null;
$HOTES_DYN  = [];

// ─── Utilitaires ─────────────────────────────────────────────────────────────
function maintenant(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

function note(string $message): void
{
    global $JOURNAL;
    $JOURNAL[] = gmdate('H:i:s') . ' ' . $message;
    if (count($JOURNAL) > 200) {
        array_shift($JOURNAL);
    }
}

function sortir(array $donnees, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}

function preparer_dossier(string $chemin): void
{
    if (!is_dir($chemin)) {
        @mkdir($chemin, 0750, true);
    }
}

function lire_json(string $chemin, $defaut)
{
    if (!is_file($chemin)) {
        return $defaut;
    }
    $brut = @file_get_contents($chemin);
    if ($brut === false || $brut === '') {
        return $defaut;
    }
    $j = json_decode($brut, true);
    return $j === null ? $defaut : $j;
}

function ecrire_json(string $chemin, $donnees): bool
{
    preparer_dossier(dirname($chemin));
    $tmp = $chemin . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $json = json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRETTY_PRINT);
    if ($json === false || @file_put_contents($tmp, $json, LOCK_EX) !== strlen($json)) {
        @unlink($tmp);
        return false;
    }
    if (@rename($tmp, $chemin)) {
        return true;
    }
    @unlink($tmp);
    return false;
}

function motifs(): array
{
    global $MOTIFS;
    if ($MOTIFS === null) {
        $MOTIFS = lire_json(__DIR__ . '/motifs.json', []);
    }
    return $MOTIFS;
}

// ─── Texte ───────────────────────────────────────────────────────────────────
function norm(string $s): string
{
    $s = mb_strtolower($s, 'UTF-8');
    $s = strtr($s, [
        'à' => 'a', 'â' => 'a', 'ä' => 'a', 'á' => 'a', 'ã' => 'a', 'å' => 'a', 'ç' => 'c',
        'è' => 'e', 'é' => 'e', 'ê' => 'e', 'ë' => 'e', 'ì' => 'i', 'í' => 'i', 'î' => 'i', 'ï' => 'i',
        'ñ' => 'n', 'ò' => 'o', 'ó' => 'o', 'ô' => 'o', 'ö' => 'o', 'õ' => 'o', 'ù' => 'u', 'ú' => 'u',
        'û' => 'u', 'ü' => 'u', 'ý' => 'y', 'ÿ' => 'y', 'œ' => 'oe', 'æ' => 'ae',
        '’' => "'", '‘' => "'", '`' => "'", '´' => "'", '–' => '-', '—' => '-',
    ]);
    $s = preg_replace('/\s+/u', ' ', $s);
    return trim((string)$s);
}

function couper(string $t, int $max): string
{
    if (mb_strlen($t, 'UTF-8') <= $max) {
        return $t;
    }
    return rtrim(mb_substr($t, 0, $max - 1, 'UTF-8')) . '…';
}

/** Transforme du HTML (même encodé deux fois, comme chez Teamtailor) en texte lisible. */
function html_vers_texte(string $h, int $max = 2500): string
{
    if (strpos($h, '&lt;') !== false && strpos($h, '<') === false) {
        $h = html_entity_decode($h, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
    $h = (string)preg_replace('#<(script|style)[^>]*>.*?</\1>#is', ' ', $h);
    $h = (string)preg_replace('#<\s*(br|/p|/li|/h[1-6]|/div|/ul|/ol|/tr)\b[^>]*>#i', "\n", $h);
    $h = (string)preg_replace('#<li[^>]*>#i', '• ', $h);
    $t = html_entity_decode(strip_tags($h), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $t = (string)preg_replace('/[ \t\x{00A0}]+/u', ' ', $t);
    $t = (string)preg_replace('/ ?\n ?/', "\n", $t);
    $t = (string)preg_replace('/\n{3,}/', "\n\n", $t);
    return couper(trim($t), $max);
}

/** Contenu d'une balise XML simple (CDATA retiré). */
function balise(string $xml, string $nom): string
{
    $n = preg_quote($nom, '#');
    if (!preg_match('#<' . $n . '(?:\s[^>]*)?>(.*?)</' . $n . '>#s', $xml, $m)) {
        return '';
    }
    return trim((string)preg_replace('#^<!\[CDATA\[(.*)\]\]>$#s', '$1', trim($m[1])));
}

function date_vers_iso(string $s): ?string
{
    $s = trim($s);
    if ($s === '') {
        return null;
    }
    try {
        $d = new DateTimeImmutable($s);
        return $d->format('Y-m-d');
    } catch (Throwable $e) {
        return null;
    }
}

function jours_depuis(?string $date): ?int
{
    if ($date === null) {
        return null;
    }
    $t = strtotime($date);
    return $t === false ? null : (int)floor((time() - $t) / 86400);
}

// ─── Réseau ──────────────────────────────────────────────────────────────────
function hote_de(string $url): string
{
    return strtolower((string)parse_url($url, PHP_URL_HOST));
}

/** Une page d'employeur citée par une annonce (ATS : Workable, Lever, BambooHR…) : https, vrai nom de domaine public. */
function autoriser_hote_externe(string $url): bool
{
    global $HOTES_DYN;
    // LinkedIn, Indeed et Glassdoor : jamais visités par le serveur, quelle que soit la source du lien (Google Jobs, alertes…).
    if (sans_visite('', $url)) {
        return false;
    }
    $p = parse_url($url);
    if (!is_array($p) || ($p['scheme'] ?? '') !== 'https' || empty($p['host']) || isset($p['user']) || isset($p['pass'])) {
        return false;
    }
    if (isset($p['port']) && (int)$p['port'] !== 443) {
        return false;
    }
    $h = strtolower((string)$p['host']);
    if (filter_var($h, FILTER_VALIDATE_IP) || strpos($h, '.') === false) {
        return false;
    }
    $ip = gethostbyname($h);
    if ($ip === $h || !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        return false;
    }
    $HOTES_DYN[$h] = true;
    return true;
}

function hote_autorise(string $url): bool
{
    global $HOTES_DYN;
    $h = hote_de($url);
    if ($h === '' || !preg_match('#^https?://#i', $url)) {
        return false;
    }
    if (in_array($h, HOTES_OK, true) || isset($HOTES_DYN[$h])) {
        return true;
    }
    foreach (TEAMTAILOR as $s) {
        if ($h === hote_de($s['flux'])) {
            return true;
        }
    }
    foreach (WERECRUIT as $s) {
        if ($h === hote_de($s['liste'])) {
            return true;
        }
    }
    foreach (STUDIOS_ATS as $s) {
        if (in_array($s['type'], ['bamboohr', 'recruitee'], true) && $h === strtolower($s['slug']) . '.' . $s['type'] . '.com') {
            return true;
        }
        if ($s['type'] === 'personio' && $h === strtolower($s['slug']) . '.jobs.personio.de') {
            return true;
        }
    }
    return false;
}

function options_curl(string $url, int $delai): array
{
    return [
        CURLOPT_URL            => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS      => 4,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT        => $delai,
        CURLOPT_USERAGENT      => AGENT,
        CURLOPT_ENCODING       => '',
        CURLOPT_HTTPHEADER     => [
            'Accept: text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
            'Accept-Language: fr,en;q=0.7',
        ],
    ];
}

function reponse_curl($ch, int $codeCurl, $corps): array
{
    return [
        'code'   => (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE),
        'url'    => (string)curl_getinfo($ch, CURLINFO_EFFECTIVE_URL),
        'corps'  => is_string($corps) ? $corps : '',
        'redirection' => (string)curl_getinfo($ch, CURLINFO_REDIRECT_URL),
        'erreur' => $codeCurl !== 0 ? (string)curl_strerror($codeCurl) : '',
    ];
}

function http_get(string $url, int $delai = 20): array
{
    if (!hote_autorise($url)) {
        return ['code' => 0, 'url' => $url, 'corps' => '', 'erreur' => 'hôte non autorisé'];
    }
    $ch = curl_init();
    curl_setopt_array($ch, options_curl($url, $delai));
    $corps = curl_exec($ch);
    $r = reponse_curl($ch, curl_errno($ch), $corps);
    unset($ch);
    return $r;
}

/** Plusieurs pages à la fois (au plus $simultanes en parallèle). Retourne url => réponse. */
function http_multi(array $urls, int $simultanes = 5, int $delai = 20, array $entetes = [], bool $suivre = true): array
{
    $urls = array_values(array_unique($urls));
    $resultats = [];
    $total = count($urls);
    if ($total === 0) {
        return $resultats;
    }
    $mh = curl_multi_init();
    $enCours = [];
    $suivant = 0;
    do {
        while ($suivant < $total && count($enCours) < $simultanes) {
            $url = $urls[$suivant++];
            if (!hote_autorise($url)) {
                $resultats[$url] = ['code' => 0, 'url' => $url, 'corps' => '', 'erreur' => 'hôte non autorisé'];
                continue;
            }
            $ch = curl_init();
            $o = options_curl($url, $delai);
            $o[CURLOPT_FOLLOWLOCATION] = $suivre;
            if ($entetes !== []) {
                $o[CURLOPT_HTTPHEADER] = array_merge(['Accept: application/json'], $entetes);
            }
            curl_setopt_array($ch, $o);
            curl_multi_add_handle($mh, $ch);
            $enCours[spl_object_id($ch)] = [$url, $ch];
        }
        $actif = 0;
        curl_multi_exec($mh, $actif);
        while (($info = curl_multi_info_read($mh)) !== false) {
            $ch = $info['handle'];
            $id = spl_object_id($ch);
            if (isset($enCours[$id])) {
                $url = $enCours[$id][0];
                $resultats[$url] = reponse_curl($ch, (int)$info['result'], curl_multi_getcontent($ch));
                unset($enCours[$id]);
            }
            curl_multi_remove_handle($mh, $ch);
        }
        if (count($enCours) > 0 || $suivant < $total) {
            if (curl_multi_select($mh, 1.0) === -1) {
                usleep(30000);
            }
        }
    } while (count($enCours) > 0 || $suivant < $total);
    curl_multi_close($mh);
    return $resultats;
}

// ─── Pays, contrat, télétravail ──────────────────────────────────────────────
const NOMS_PAYS = [
    'FR' => 'France', 'BE' => 'Belgique', 'LU' => 'Luxembourg', 'CH' => 'Suisse', 'ES' => 'Espagne', 'PT' => 'Portugal',
    'DE' => 'Allemagne', 'NL' => 'Pays-Bas', 'DK' => 'Danemark', 'SE' => 'Suède', 'NO' => 'Norvège', 'FI' => 'Finlande',
    'IE' => 'Irlande', 'GB' => 'Royaume-Uni', 'IT' => 'Italie', 'PL' => 'Pologne', 'CZ' => 'Tchéquie', 'HU' => 'Hongrie',
    'AT' => 'Autriche', 'CY' => 'Chypre', 'MT' => 'Malte', 'GR' => 'Grèce', 'EE' => 'Estonie', 'LV' => 'Lettonie',
    'LT' => 'Lituanie', 'RO' => 'Roumanie', 'BG' => 'Bulgarie', 'SK' => 'Slovaquie', 'SI' => 'Slovénie', 'HR' => 'Croatie',
    'IS' => 'Islande',
];

const PAYS_SLUG = [
    'france' => 'FR', 'belgium' => 'BE', 'luxembourg' => 'LU', 'switzerland' => 'CH', 'spain' => 'ES', 'portugal' => 'PT',
    'germany' => 'DE', 'netherlands' => 'NL', 'denmark' => 'DK', 'sweden' => 'SE', 'norway' => 'NO', 'finland' => 'FI',
    'ireland' => 'IE', 'united-kingdom' => 'GB', 'italy' => 'IT', 'poland' => 'PL', 'czech-republic' => 'CZ',
    'hungary' => 'HU', 'austria' => 'AT', 'cyprus' => 'CY', 'malta' => 'MT', 'greece' => 'GR', 'estonia' => 'EE',
    'latvia' => 'LV', 'lithuania' => 'LT', 'romania' => 'RO', 'bulgaria' => 'BG', 'slovakia' => 'SK', 'slovenia' => 'SI',
    'croatia' => 'HR', 'iceland' => 'IS',
];

function code_pays(string $nom): ?string
{
    $n = norm($nom);
    if (strlen($n) === 2 && in_array(strtoupper($n), EUROPE, true)) {
        return strtoupper($n);
    }
    $table = [
        'france' => 'FR', 'belgique' => 'BE', 'belgium' => 'BE', 'luxembourg' => 'LU', 'suisse' => 'CH', 'switzerland' => 'CH',
        'espagne' => 'ES', 'spain' => 'ES', 'portugal' => 'PT', 'allemagne' => 'DE', 'germany' => 'DE', 'pays-bas' => 'NL',
        'netherlands' => 'NL', 'danemark' => 'DK', 'denmark' => 'DK', 'suede' => 'SE', 'sweden' => 'SE', 'norvege' => 'NO',
        'norway' => 'NO', 'finlande' => 'FI', 'finland' => 'FI', 'irlande' => 'IE', 'ireland' => 'IE', 'royaume-uni' => 'GB',
        'united kingdom' => 'GB', 'uk' => 'GB', 'italie' => 'IT', 'italy' => 'IT', 'pologne' => 'PL', 'poland' => 'PL',
        'tchequie' => 'CZ', 'czech republic' => 'CZ', 'czechia' => 'CZ', 'hongrie' => 'HU', 'hungary' => 'HU',
        'autriche' => 'AT', 'austria' => 'AT', 'chypre' => 'CY', 'cyprus' => 'CY', 'malte' => 'MT', 'malta' => 'MT',
        'grece' => 'GR', 'greece' => 'GR', 'estonie' => 'EE', 'estonia' => 'EE', 'lettonie' => 'LV', 'latvia' => 'LV',
        'lituanie' => 'LT', 'lithuania' => 'LT', 'roumanie' => 'RO', 'romania' => 'RO', 'bulgarie' => 'BG', 'bulgaria' => 'BG',
        'slovaquie' => 'SK', 'slovakia' => 'SK', 'slovenie' => 'SI', 'slovenia' => 'SI', 'croatie' => 'HR', 'croatia' => 'HR',
        'islande' => 'IS', 'iceland' => 'IS',
        // Outre-mer : c'est la France (demande de Joanna : France, outre-mer et Belgique en priorité).
        're' => 'FR', 'gp' => 'FR', 'mq' => 'FR', 'gf' => 'FR', 'yt' => 'FR', 'pf' => 'FR', 'nc' => 'FR', 'pm' => 'FR',
        'bl' => 'FR', 'mf' => 'FR', 'wf' => 'FR', 'reunion' => 'FR', 'la reunion' => 'FR', 'guadeloupe' => 'FR',
        'martinique' => 'FR', 'guyane' => 'FR', 'french guiana' => 'FR', 'mayotte' => 'FR', 'polynesie francaise' => 'FR',
        'french polynesia' => 'FR', 'tahiti' => 'FR', 'nouvelle-caledonie' => 'FR', 'new caledonia' => 'FR',
        'saint-pierre-et-miquelon' => 'FR', 'saint-barthelemy' => 'FR', 'saint-martin' => 'FR', 'wallis-et-futuna' => 'FR',
        'dom-tom' => 'FR', 'outre-mer' => 'FR',
    ];
    return $table[$n] ?? null;
}

/** Classe un court texte (intitulé, champ « type de contrat » d'une source) en type de contrat. */
function classer_contrat(string $v): string
{
    $t = norm($v);
    if (preg_match('/\bcddu\b|intermittent/', $t)) {
        return 'CDDU';
    }
    if (preg_match('/\balternance\b|apprenti|apprenticeship|professionnalisation/', $t)) {
        return 'Alternance';
    }
    if (preg_match('/\bstage\b|stagiaire|\bintern(ship)?\b/', $t)) {
        return 'Stage';
    }
    if (preg_match('/\bcdi\b|permanent|indefinite|full[- ]time employee/', $t)) {
        return 'CDI';
    }
    if (preg_match('/\bcdd\b|fixed[- ]term|temporary|temporaire|duree determinee/', $t)) {
        return 'CDD';
    }
    if (preg_match('/freelance|free-lance|independant/', $t)) {
        return 'Freelance';
    }
    return 'Inconnu';
}

/**
 * Le contrat n'est jamais deviné au hasard dans une longue description (« early-stage » n'est pas un stage) :
 * 1) mention explicite « Type de contrat : … », 2) intitulé et champ type de la source,
 * 3) sigles CDI / CDD / CDDU en majuscules, 4) mots anglais sans ambiguïté, 5) salaire « brut/jour » = CDD.
 */
function detecter_contrat(string $titre, string $description, string $type = ''): string
{
    if (preg_match('/(?:contract type|type de contrat|type of contract)\s*[:：]\s*([^\n\r•|;]{2,60})/iu', $description, $m)) {
        $c = classer_contrat($m[1]);
        if ($c !== 'Inconnu') {
            return $c;
        }
    }
    $c = classer_contrat($titre . ' ' . $type);
    if ($c !== 'Inconnu' && $c !== 'Freelance') {
        return $c;
    }
    if (preg_match('/\b(CDDU|CDI|CDD)\b/u', $description, $m)) {
        return $m[1];
    }
    if (preg_match('/\b(internship|intern)\b/i', $description)) {
        return 'Stage';
    }
    if (preg_match('/\bapprenticeship\b/i', $description)) {
        return 'Alternance';
    }
    if ($c === 'Freelance') {
        return 'Freelance';
    }
    if (preg_match('/brut ?(\/|par) ?(jour|j)\b/iu', $description)) {
        return 'CDD';
    }
    return 'Inconnu';
}

function detecter_teletravail(string $texte): string
{
    $t = norm($texte);
    if (preg_match('/teletravail (impossible|non|exclu)|pas de teletravail|sur site|on[- ]?site|presentiel|in[- ]office/', $t)) {
        return 'sur_site';
    }
    if (preg_match('/teletravail (complet|total|integral)|100 ?% ?(remote|teletravail|a distance)|full remote|fully remote|remote only|entierement a distance|distanciel/', $t)) {
        return 'total';
    }
    if (preg_match('/hybride|hybrid|teletravail (partiel|possible|ponctuel)|jours? de teletravail|remote possible|home ?office/', $t)) {
        return 'hybride';
    }
    return 'inconnu';
}

function extraire_contacts(string $texte): array
{
    $contacts = [];
    if (preg_match_all('/[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}/', $texte, $m)) {
        foreach (array_unique($m[0]) as $mail) {
            if (preg_match('/noreply|no-reply|donotreply|privacy|dpo@|rgpd/i', $mail)) {
                continue;
            }
            $contacts[] = ['type' => 'email', 'valeur' => strtolower($mail), 'libelle' => 'Adresse indiquée dans l’annonce'];
            if (count($contacts) >= 3) {
                break;
            }
        }
    }
    return $contacts;
}

// ─── Pertinence ──────────────────────────────────────────────────────────────
function compter(string $cle, string $texte): int
{
    $M = motifs();
    if (empty($M[$cle])) {
        return 0;
    }
    return (int)@preg_match_all('~' . $M[$cle] . '~u', $texte);
}

/** Dit si une annonce ressemble au métier de Joanna. Même logique que tmp/veille/test_pertinence.cjs. */
function pertinence(string $titre, string $texte): array
{
    $M = motifs();
    $t = norm($titre);
    $d = norm($texte);
    if (preg_match('/\b(nanostructur\w*|heterostructur\w*|photovoltaic\w*|optoelectronic\w*|quantum|van der waals)\b/', $t)) return ['score' => 0, 'ok' => false];
    $s = 0;
    if (compter('fort2d', $t)) {
        $s += compter('mixte23', $t) ? 2 : 5;            // « 2D/3D » : ambigu, on n'y croit qu'à moitié
    } elseif (compter('anim', $t)) {
        $s += 3;
    } elseif (compter('direction', $t)) {
        $s += 2;
        if (compter('titreanim', $t)) {
            $s += 2;
        }
    }
    // Métier sans rapport (dessin industriel, animation de loisirs, mise en page de circuits…) : jamais retenu.
    if (compter('horsmetier', $t)) {
        $s -= 10;
    }
    // Circuits intégrés (« IC layout », tape-out, DRC, LVS, semi-conducteurs…) : la mise en page de puces n'est pas du
    // layout d'animation. Deux signes suffisent ; un seul sous un intitulé « layout » (« Lead Designer, Layout » chez un
    // fabricant de semi-conducteurs, dont l'extrait ne cite que son secteur).
    $puce = compter('descpuce', $d);
    if ($puce >= 2 || ($puce >= 1 && preg_match('/\blayout/', $t))) {
        $s -= 10;
    }
    $n = compter('desc2d', $d);
    $s += ($n >= 3) ? 2 : (($n >= 1) ? 1 : 0);
    if (compter('exclu', $t) && !compter('fort2d', $t)) {
        $s -= 6;
    }
    $vfx = compter('descvfx', $d);
    // Logiciels 3D (Maya, Blender, Cinema 4D…) : signe d'un poste 3D, sauf sous un intitulé nettement 2D ou motion
    // design, où ils sont un « plus » (Joanna se sert de Blender et d'After Effects).
    if (!compter('titre2dnet', $t) || compter('mixte23', $t)) {
        $vfx += compter('desc3d', $d);
    }
    // « Animator » (anglais, allemand) sans aucun signe de 3D, d'effets visuels ni de métier technique : souvent un poste 2D
    // dont l'annonce ne le précise pas. En français, « animateur » désigne surtout l'animation de loisirs : pas de bonus.
    if (preg_match('/\banimator(in|en)?\b/', $t) && !compter('fort2d', $t) && $vfx === 0 && !compter('exclu', $t) && !compter('desc3d', $d) && !compter('horsmetier', $t)) {
        $s += 1;
    }
    if ($vfx >= 2 && !compter('outils2d', $d)) {
        $s -= 5;                                         // « 2D supervisor » en effets visuels (Nuke, Maya…)
    } elseif ($vfx > 0 && $n === 0) {
        $s -= 2;
    }
    return ['score' => $s, 'ok' => $s >= (int)($M['seuil'] ?? 4)];
}

/** Vrai si la page annonce que l'offre est terminée. */
function page_fermee(string $html): bool
{
    $M = motifs();
    $titre = '';
    if (preg_match('#<title[^>]*>(.*?)</title>#is', $html, $m)) {
        $titre = $m[1];
    }
    $debut = mb_substr(html_vers_texte($html, 1800), 0, 900, 'UTF-8');
    $vu = norm($titre . ' ' . $debut);
    foreach (($M['fermeture'] ?? []) as $f) {
        if ($f !== '' && strpos($vu, $f) !== false) {
            return true;
        }
    }
    return false;
}

// ─── JSON-LD (fiche d'emploi lisible par les moteurs de recherche) ───────────
function trouver_job_posting(string $html): ?array
{
    if (!preg_match_all('#<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>#is', $html, $m)) {
        return null;
    }
    foreach ($m[1] as $brut) {
        $brut = (string)preg_replace('/[\x00-\x1F]+/', ' ', $brut);
        $j = json_decode($brut, true);
        if (!is_array($j)) {
            continue;
        }
        $liste = isset($j['@graph']) && is_array($j['@graph']) ? $j['@graph'] : (array_keys($j) === range(0, count($j) - 1) ? $j : [$j]);
        foreach ($liste as $x) {
            if (is_array($x) && isset($x['@type']) && (string)$x['@type'] === 'JobPosting') {
                return $x;
            }
        }
    }
    return null;
}

function premier($v)
{
    if (is_array($v) && isset($v[0])) {
        return $v[0];
    }
    return $v;
}

/** Construit une offre à partir d'une fiche JSON-LD. Retourne null si ce n'est pas exploitable. */
function offre_depuis_jsonld(array $ld, array $src, string $urlPage): ?array
{
    $titre = trim(html_vers_texte((string)($ld['title'] ?? ''), 200));
    $org = $ld['hiringOrganization'] ?? [];
    $entreprise = is_array($org) ? trim((string)($org['name'] ?? '')) : trim((string)$org);
    if ($titre === '' || $entreprise === '') {
        return null;
    }
    $lieu = premier($ld['jobLocation'] ?? []);
    $adresse = is_array($lieu) ? ($lieu['address'] ?? []) : [];
    $ville = is_array($adresse) ? trim((string)($adresse['addressLocality'] ?? '')) : '';
    $paysBrut = '';
    if (is_array($adresse)) {
        $p = $adresse['addressCountry'] ?? '';
        $paysBrut = is_array($p) ? (string)($p['name'] ?? '') : (string)$p;
    }
    $code = code_pays($paysBrut);
    // Annonce en télétravail sans adresse : le pays demandé au candidat fait office de lieu.
    if ($code === null && $ville === '') {
        $exig = premier($ld['applicantLocationRequirements'] ?? []);
        $nomExig = is_array($exig) ? trim((string)($exig['name'] ?? '')) : trim((string)$exig);
        if ($nomExig !== '' && stripos($nomExig, 'anywhere') === false) {
            $paysBrut = $nomExig;
            $code = code_pays($nomExig);
        }
    }
    $description = html_vers_texte((string)($ld['description'] ?? ''), 2500);
    $type = is_array($ld['employmentType'] ?? null) ? implode(' ', $ld['employmentType']) : (string)($ld['employmentType'] ?? '');
    $contrat = detecter_contrat($titre, $description, $type);
    $tele = detecter_teletravail($description);
    if ($tele === 'inconnu' && stripos((string)($ld['jobLocationType'] ?? ''), 'TELECOMMUTE') !== false) {
        $tele = 'total';
    }
    $skills = is_array($ld['skills'] ?? null) ? implode(' ', $ld['skills']) : (string)($ld['skills'] ?? '');
    $url = trim((string)($ld['url'] ?? ''));
    if ($url === '' || hote_de($url) !== hote_de($urlPage)) {
        $url = $urlPage;
    }
    return [
        '_texte'      => $titre . ' ' . $description . ' ' . $skills,
        '_fin'        => date_vers_iso((string)($ld['validThrough'] ?? '')),
        'origine'     => 'reelle',
        'titre'       => couper($titre, 200),
        'entreprise'  => couper($entreprise, 120),
        'lieu'        => [
            'ville'    => $ville !== '' ? couper($ville, 80) : null,
            'pays'     => $code !== null ? NOMS_PAYS[$code] : ($paysBrut !== '' ? couper($paysBrut, 60) : null),
            'codePays' => $code,
        ],
        'teletravail' => $tele,
        'contrat'     => $contrat,
        'dureeLibelle'       => null,
        'experienceLibelle'  => null,
        'datePublication'    => date_vers_iso((string)($ld['datePosted'] ?? '')),
        'description' => $description,
        'urlOrigine'  => $url,
        'sources'     => [['sourceId' => $src['id'], 'nom' => $src['nom'], 'url' => $url, 'vuLe' => gmdate('Y-m-d')]],
        'contacts'    => extraire_contacts($description),
        'contactsNote' => null,
        'salairePublie' => salaire_jsonld($ld['baseSalary'] ?? null, 'fiche de l’annonce'),
    ];
}

// ─── Salaire publié (4 novembre 2026) ─────────────────────────────────────────
// Le champ salaire que remplit le site d'annonces (ou la fiche JSON-LD de la page) est gardé tel quel, avec sa
// source ; le site le vérifie et le met en forme (shared/salaires.ts). Jamais de salaire estimé ou prédit par la
// plateforme. Sans champ, les phrases du texte complet qui donnent un montant sont gardées avant que la
// description soit raccourcie (les fourchettes de salaire sont souvent en fin d'annonce).
const PERIODES_SALAIRE = ['an', 'mois', 'semaine', 'jour', 'heure'];

function nombre_salaire($v): ?float
{
    if (is_int($v) || is_float($v)) {
        return $v > 0 ? (float)$v : null;
    }
    if (is_string($v) && preg_match('/^\s*\d+(?:[.,]\d+)?\s*$/', $v)) {
        $f = (float)str_replace(',', '.', trim($v));
        return $f > 0 ? $f : null;
    }
    return null;
}

/** Un libellé de salaire écrit (« £30,000 - £35,000 per annum »), gardé tel quel pour le site. */
function salaire_texte(string $texte, string $source): ?array
{
    $t = trim((string)preg_replace('/\s+/u', ' ', $texte));
    if ($t === '' || !preg_match('/\d/', $t)) {
        return null;
    }
    return ['texte' => couper($t, 400), 'source' => $source];
}

/** Un salaire chiffré par la source : montants, devise (code ISO), période. Sans montant, le libellé s'il y en a un. */
function salaire_champ($min, $max, string $devise, ?string $periode, string $source, string $texte = ''): ?array
{
    $a = nombre_salaire($min);
    $b = nombre_salaire($max);
    $devise = strtoupper(trim($devise));
    if (($a === null && $b === null) || !preg_match('/^[A-Z]{3}$/', $devise)) {
        return trim($texte) !== '' ? salaire_texte($texte, $source) : null;
    }
    $t = trim((string)preg_replace('/\s+/u', ' ', $texte));
    return [
        'min' => $a ?? $b, 'max' => $b ?? $a, 'devise' => $devise,
        'periode' => in_array($periode, PERIODES_SALAIRE, true) ? $periode : null,
        'texte' => $t !== '' ? couper($t, 300) : null, 'source' => $source,
    ];
}

/** La période d'un salaire telle que l'écrivent les API et les fiches (YEAR, per-year-salary, annual, 1 MONTH, weekly, Y…). */
function periode_salaire(string $v): ?string
{
    $v = strtolower(trim($v));
    $lettres = ['y' => 'an', 'a' => 'an', 'm' => 'mois', 'w' => 'semaine', 'd' => 'jour', 'h' => 'heure'];
    if (isset($lettres[$v])) {
        return $lettres[$v];
    }
    if (preg_match('/\b(years?|yearly|annual|annually|annum|jahr|jaar|annuel)\b|per-year|par an\b/u', $v)) {
        return 'an';
    }
    if (preg_match('/\b(months?|monthly|mois|mensuel|monat)\b|per-month/u', $v)) {
        return 'mois';
    }
    if (preg_match('/\b(weeks?|weekly|semaine|hebdomadaire|woche)\b|per-week/u', $v)) {
        return 'semaine';
    }
    if (preg_match('/\b(days?|daily|jour|journalier)\b|per-day/u', $v)) {
        return 'jour';
    }
    if (preg_match('/\b(hours?|hourly|heure|horaire|stunde)\b|per-hour/u', $v)) {
        return 'heure';
    }
    return null;
}

/** baseSalary d'une fiche JSON-LD (MonetaryAmount). estimatedSalary, une estimation, n'est jamais lu. */
function salaire_jsonld($bs, string $source): ?array
{
    if (!is_array($bs)) {
        return null;
    }
    if (isset($bs[0]) && is_array($bs[0])) {
        $bs = $bs[0];
    }
    $dev = (string)($bs['currency'] ?? '');
    $v = $bs['value'] ?? null;
    if (is_array($v)) {
        return salaire_champ($v['minValue'] ?? $v['value'] ?? null, $v['maxValue'] ?? $v['value'] ?? null,
            $dev !== '' ? $dev : (string)($v['currency'] ?? ''), periode_salaire((string)($v['unitText'] ?? $bs['unitText'] ?? '')), $source);
    }
    return salaire_champ($v, $v, $dev, periode_salaire((string)($bs['unitText'] ?? '')), $source);
}

/** Fourchettes Greenhouse (pay_transparency=true) : en centimes ; la période est lue dans l'intitulé ou la note. */
function salaire_greenhouse($plages): ?array
{
    if (!is_array($plages) || !isset($plages[0]) || !is_array($plages[0])) {
        return null;
    }
    $r = $plages[0];
    $note = (string)($r['title'] ?? '') . ' ' . html_vers_texte((string)($r['blurb'] ?? ''), 600);
    $min = nombre_salaire($r['min_cents'] ?? null);
    $max = nombre_salaire($r['max_cents'] ?? null);
    return salaire_champ($min !== null ? $min / 100 : null, $max !== null ? $max / 100 : null, (string)($r['currency_type'] ?? ''), periode_salaire($note), 'Greenhouse', (string)($r['title'] ?? ''));
}

/** Rémunération Ashby (includeCompensation=true) : la composante « Salary » seulement. */
function salaire_ashby($c): ?array
{
    if (!is_array($c)) {
        return null;
    }
    foreach ((array)($c['summaryComponents'] ?? []) as $s) {
        if (is_array($s) && strcasecmp((string)($s['compensationType'] ?? ''), 'Salary') === 0) {
            return salaire_champ($s['minValue'] ?? null, $s['maxValue'] ?? null, (string)($s['currencyCode'] ?? ''), periode_salaire((string)($s['interval'] ?? '')), 'Ashby', (string)($c['compensationTierSummary'] ?? ''));
        }
    }
    return salaire_texte((string)($c['scrapeableCompensationSalarySummary'] ?? $c['compensationTierSummary'] ?? ''), 'Ashby');
}

/** Les phrases d'un texte complet qui donnent un montant de rémunération (trois au plus). */
function phrases_salaire(string $texte, int $max = 3): string
{
    $mots = '/(salaire|salary|salaries|\bpay\b|paid|rémunér|remuner|compensation|hiring range|pay range|wage|\brate\b|tarif|\btjm\b|gratification|stipend|honoraires|\bbrut|gross|per annum|salaris|vergoeding|gehalt|vergütung|\blohn\b|salario|retribuci|sueldo|stipendio|retribuzion|wynagrodzen|\blön\b)/iu';
    $argent = '/(?:€|£|\$|\b(?:EUR|GBP|USD|CHF|CAD|PLN|SEK|DKK|NOK|AUD|CZK)\b|zł)\s?\d|\d[\d .,\'\x{202F}\x{00A0}]*\s?[kK]?\s?(?:€|£|\$|\b(?:EUR|GBP|USD|CHF|CAD|PLN|SEK|DKK|NOK|AUD|CZK)\b|zł|\bkr\b|euros?\b)/u';
    $gardees = [];
    foreach (preg_split('/(?<=[.!?])\s+|\n+|•/u', $texte) ?: [] as $p) {
        $p = trim($p);
        if ($p === '' || mb_strlen($p, 'UTF-8') > 400 || !preg_match($argent, $p) || !preg_match($mots, $p)) {
            continue;
        }
        $gardees[] = $p;
        if (count($gardees) >= $max) {
            break;
        }
    }
    return implode("\n", $gardees);
}

function nouvel_etat_source(string $id, string $nom, string $acces, string $couverture): array
{
    return [
        'id' => $id, 'nom' => $nom, 'acces' => $acces, 'couverture' => $couverture, 'statut' => 'erreur',
        'derniereVerification' => null, 'nbOffres' => 0, 'message' => 'Pas encore lue.', 'prerequis' => [],
    ];
}

function etat_ok(array $etat, int $examinees, int $retenues, string $detail = ''): array
{
    $etat['statut'] = 'ok';
    $etat['derniereVerification'] = maintenant();
    $etat['nbOffres'] = $retenues;
    $etat['message'] = $examinees . ' annonce' . ($examinees > 1 ? 's' : '') . ' examinée' . ($examinees > 1 ? 's' : '')
        . ', ' . $retenues . ' retenue' . ($retenues > 1 ? 's' : '') . ' pour Joanna.' . ($detail !== '' ? ' ' . $detail : '');
    return $etat;
}

function etat_erreur(array $etat, string $pourquoi): array
{
    $etat['statut'] = 'erreur';
    $etat['message'] = 'Lecture impossible pour l’instant (' . $pourquoi . '). Les annonces déjà vérifiées restent affichées si elles sont récentes.';
    return $etat;
}

// ─── Source : AnimatedJobs (plan du site + fiches) ───────────────────────────
/** AnimatedJobs : site d'annonces entièrement consacré à l'animation (plan du site + fiche JSON-LD). */
function source_animatedjobs(): array
{
    $src = ['id' => 'animatedjobs', 'nom' => 'AnimatedJobs'];
    $etat = nouvel_etat_source('animatedjobs', 'AnimatedJobs', 'page_publique', 'Annonces d’animation 2D et 3D, studios du monde entier');
    // Le site répond parfois très lentement depuis l'hébergeur : on retente sur l'autre nom d'hôte.
    $r = http_get('https://animatedjobs.com/sitemap-jobs.xml', 40);
    if ($r['code'] !== 200 || strpos($r['corps'], '<urlset') === false) {
        $r = http_get('https://www.animatedjobs.com/sitemap-jobs.xml', 40);
    }
    if ($r['code'] !== 200 || strpos($r['corps'], '<urlset') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'plan du site indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>#', $r['corps'], $m, PREG_SET_ORDER);
    $limite = strtotime('-' . AGE_MAX_AGREGATEUR . ' days');
    // Les métiers de Joanna, reconnus dans l'adresse de la fiche (elle reprend le titre de l'annonce).
    $role = '~animat|storyboard|layout|posing|poseur|cut-?out|harmony|moho|toon-?boom|rigg|character-design|background|motion|illustrat|clean-?up|colo~i';
    $candidats = [];
    foreach ($m as $x) {
        $url = trim($x[1]);
        $lm = strtotime($x[2]);
        if ($lm === false || $lm < $limite || strpos($url, '/job/') === false || !preg_match($role, $url)) {
            continue;
        }
        $candidats[] = ['url' => $url, 'lm' => $lm];
    }
    usort($candidats, fn($a, $b) => $b['lm'] <=> $a['lm']);
    $examinees = count($candidats);
    $candidats = array_slice($candidats, 0, 40);
    $pages = $candidats ? http_multi(array_column($candidats, 'url'), 6, 25) : [];
    $offres = [];
    foreach ($candidats as $c) {
        $p = $pages[$c['url']] ?? null;
        if ($p === null || $p['code'] < 200 || $p['code'] >= 300 || page_fermee($p['corps'])) {
            continue;
        }
        $ld = trouver_job_posting($p['corps']);
        if ($ld === null) {
            continue;
        }
        $o = offre_depuis_jsonld($ld, $src, $c['url']);
        if ($o === null) {
            continue;
        }
        $o['id'] = 'anij-' . substr(md5($o['urlOrigine']), 0, 10);
        $o['_verifie'] = true;
        if (count($o['contacts']) === 0) {
            $o['contactsNote'] = 'Candidature via le lien de l’annonce.';
        }
        $offres[] = $o;
    }
    $offres = filtrer_offres($offres, 'agregateur');
    return ['offres' => $offres, 'etat' => etat_ok($etat, $examinees, count($offres), $examinees . ' fiche(s) d’animation repérée(s) dans le plan du site.')];
}

// ─── Source : JobVFX (plan du site + fiches) ─────────────────────────────────
function source_jobvfx(): array
{
    $src = ['id' => 'jobvfx', 'nom' => 'JobVFX'];
    $etat = nouvel_etat_source('jobvfx', 'JobVFX', 'page_publique', 'Animation, jeu vidéo et effets visuels en Europe');
    $r = http_get('https://jobvfx.com/sitemaps/jobs-1.xml', 40);
    if ($r['code'] !== 200 || strpos($r['corps'], '<urlset') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'plan du site indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>#', $r['corps'], $m, PREG_SET_ORDER);
    $limite = strtotime('-' . AGE_MAX_AGREGATEUR . ' days');
    $largeRole = '~animat|2d|storyboard|layout|rigg|motion|illustr|character-design|concept|background|clean|colo|mapping|art-director|production-designer|visual-dev|poseur|posing|decor|graphiste~i';
    $coeurRole = '~animator-2d|2d-animator|cut-?out|harmony|storyboard|layout-(artist|supervisor)(?!-3d)|rigging-artist-2d|poseur|posing|layout-supervisor-2d~i';
    $candidats = [];
    foreach ($m as $x) {
        $url = trim($x[1]);
        $lm = strtotime($x[2]);
        if ($lm === false || $lm < $limite) {
            continue;
        }
        $pos = strpos($url, '/jobs/');
        if ($pos === false) {
            continue;
        }
        $slug = trim(substr($url, $pos + 6), '/');
        $code = null;
        foreach (PAYS_SLUG as $mot => $c) {
            if (strpos($slug, '-' . $mot . '-') !== false) {
                $code = $c;
                break;
            }
        }
        if ($code === null) {
            continue;
        }
        $regle = in_array($code, FRANCOPHONE, true) ? $largeRole : $coeurRole;
        if (!preg_match($regle, $slug)) {
            continue;
        }
        $candidats[] = ['url' => $url, 'lm' => $lm];
    }
    usort($candidats, function ($a, $b) {
        return $b['lm'] <=> $a['lm'];
    });
    $examinees = count($candidats);
    $candidats = array_slice($candidats, 0, 55);
    $pages = http_multi(array_column($candidats, 'url'), 6, 25);
    $offres = [];
    $mortes = 0;
    foreach ($candidats as $c) {
        $p = $pages[$c['url']] ?? null;
        if ($p === null || $p['code'] < 200 || $p['code'] >= 300) {
            $mortes++;
            continue;
        }
        $ld = trouver_job_posting($p['corps']);
        if ($ld === null) {
            continue;
        }
        $o = offre_depuis_jsonld($ld, $src, $c['url']);
        if ($o === null) {
            continue;
        }
        $o['id'] = 'jvfx-' . substr(md5($o['urlOrigine']), 0, 10);
        $o['_verifie'] = true;
        // Le bouton « postuler » de la fiche donne soit la page de l'employeur, soit son adresse e-mail.
        $o['_employeur'] = null;
        if (preg_match('#<(?:button|a)[^>]*id="slug-apply-btn"[^>]*>#i', $p['corps'], $bm)) {
            if (preg_match('#data-url="([^"]+)"#', $bm[0], $um)) {
                $o['_employeur'] = html_entity_decode($um[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
            if (preg_match('#data-email-b64="([^"]+)"#', $bm[0], $em)) {
                $dec = base64_decode($em[1], true);
                if (is_string($dec) && filter_var(trim($dec), FILTER_VALIDATE_EMAIL)) {
                    $mail = strtolower(trim($dec));
                    $deja = false;
                    foreach ($o['contacts'] as $ct) {
                        if ($ct['valeur'] === $mail) {
                            $deja = true;
                        }
                    }
                    if (!$deja) {
                        array_unshift($o['contacts'], ['type' => 'email', 'valeur' => $mail, 'libelle' => 'Candidature : adresse indiquée par l’employeur']);
                    }
                }
            }
        }
        $offres[] = $o;
    }
    $offres = filtrer_offres($offres, 'agregateur');

    // Page de l'employeur : si elle répond et n'est pas « pourvue », c'est elle l'annonce d'origine.
    $aVerifier = [];
    foreach ($offres as $i => $o) {
        if (!empty($o['_employeur']) && autoriser_hote_externe($o['_employeur'])) {
            $aVerifier[$i] = $o['_employeur'];
        }
    }
    $reponses = http_multi(array_values($aVerifier), 6, 20);
    $directs = 0;
    foreach ($aVerifier as $i => $u) {
        $r = $reponses[$u] ?? null;
        $verdict = $r === null ? 'inconnu' : verdict_page_employeur($r, $u);
        if ($verdict === 'mort') {
            note('annonce retirée par l’employeur, écartée : ' . $offres[$i]['titre'] . ' (' . $offres[$i]['entreprise'] . ')');
            unset($offres[$i]);
            $mortes++;
        } elseif ($verdict === 'ok') {
            $offres[$i]['urlOrigine'] = $u;
            $directs++;
            if (count($offres[$i]['contacts']) === 0) {
                $offres[$i]['contactsNote'] = 'Candidature via la page de l’employeur (lien « Voir l’annonce »).';
            }
        }
    }
    $offres = array_values($offres);
    foreach ($offres as $k => $o) {
        if (count($o['contacts']) === 0 && empty($o['contactsNote'])) {
            $offres[$k]['contactsNote'] = 'Candidature via le lien de l’annonce.';
        }
    }
    $detail = ($mortes > 0 ? $mortes . ' annonce(s) disparue(s) écartée(s). ' : '') . $directs . ' lien(s) direct(s) vers l’employeur.';
    return ['offres' => $offres, 'etat' => etat_ok($etat, $examinees, count($offres), $detail)];
}

/** 'ok' : la page de l'employeur répond normalement ; 'mort' : supprimée ou pourvue ; 'inconnu' : impossible de savoir. */
function verdict_page_employeur(array $r, string $urlAttendue): string
{
    if ($r['code'] === 404 || $r['code'] === 410) {
        return 'mort';
    }
    if ($r['code'] < 200 || $r['code'] >= 300) {
        return 'inconnu';
    }
    if (page_fermee($r['corps'])) {
        return 'mort';
    }
    // Une offre fermée renvoie souvent vers la liste des offres (chemin plus court que celui demandé).
    $avant = array_values(array_filter(explode('/', (string)parse_url($urlAttendue, PHP_URL_PATH))));
    $apres = array_values(array_filter(explode('/', (string)parse_url($r['url'], PHP_URL_PATH))));
    if (hote_de($r['url']) === hote_de($urlAttendue) && count($apres) < count($avant) && count($avant) >= 2) {
        return 'mort';
    }
    return 'ok';
}

// ─── Sources : flux Teamtailor (Ankama…) ─────────────────────────────────────
function source_teamtailor(array $s): array
{
    $src = ['id' => $s['id'], 'nom' => $s['nom']];
    $etat = nouvel_etat_source($s['id'], $s['nom'], 'flux_ats', 'Annonces du studio ' . $s['entreprise']);
    $r = http_get($s['flux'], 30);
    if ($r['code'] !== 200 || strpos($r['corps'], '<item>') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<item>(.*?)</item>#s', $r['corps'], $items);
    $examinees = count($items[1]);
    $retenues = [];
    foreach ($items[1] as $it) {
        $titre = html_vers_texte(balise($it, 'title'), 200);
        $lien = trim(balise($it, 'link'));
        $desc = html_vers_texte(balise($it, 'description'), 2500);
        if ($titre === '' || $lien === '') {
            continue;
        }
        $p = pertinence($titre, $desc . ' ' . balise($it, 'tt:department'));
        if (!$p['ok']) {
            continue;
        }
        $pub = date_vers_iso(balise($it, 'pubDate'));
        $age = jours_depuis($pub);
        if ($age !== null && $age > AGE_MAX_FLUX_ATS) {
            continue;
        }
        $ville = html_vers_texte(balise($it, 'tt:city'), 80);
        $paysBrut = html_vers_texte(balise($it, 'tt:country'), 80);
        $code = $paysBrut !== '' ? code_pays($paysBrut) : null;
        if ($paysBrut !== '' && $code === null) {
            continue;                                        // poste hors d'Europe (le studio a aussi des bureaux ailleurs)
        }
        $remote = strtolower(balise($it, 'remoteStatus'));
        $tele = $remote === 'hybrid' ? 'hybride' : (($remote === 'full' || $remote === 'fully' || $remote === 'remote') ? 'total' : ($remote === 'none' ? 'sur_site' : detecter_teletravail($desc)));
        $contrat = detecter_contrat($titre, $desc);
        $num = preg_match('#/jobs/(\d+)#', $lien, $mm) ? $mm[1] : substr(md5($lien), 0, 8);
        $retenues[] = [
            'id' => $s['id'] . '-' . $num,
            '_texte' => $titre . ' ' . $desc,
            '_fin' => null,
            '_verifie' => true,
            'origine' => 'reelle',
            'titre' => couper($titre, 200),
            'entreprise' => $s['entreprise'],
            'lieu' => ['ville' => $ville !== '' ? $ville : null, 'pays' => $code !== null ? NOMS_PAYS[$code] : null, 'codePays' => $code],
            'teletravail' => $tele,
            'contrat' => $contrat,
            'dureeLibelle' => null,
            'experienceLibelle' => null,
            'datePublication' => $pub,
            'description' => $desc,
            'urlOrigine' => $lien,
            'sources' => [['sourceId' => $src['id'], 'nom' => $src['nom'], 'url' => $lien, 'vuLe' => gmdate('Y-m-d')]],
            'contacts' => extraire_contacts($desc),
            'contactsNote' => 'Candidature via le bouton « Postuler » de la page de recrutement du studio.',
        ];
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Sources : WeRecruit (Superprod…) ────────────────────────────────────────
/** Extrait la liste JSON des offres incluse dans la page (à partir du premier objet « Title »). */
function tableau_json_dans_page(string $html, string $debutObjet): ?array
{
    $pos = strpos($html, $debutObjet);
    if ($pos === false || $pos < 1 || $html[$pos - 1] !== '[') {
        return null;
    }
    $deb = $pos - 1;
    $profondeur = 0;
    $dansTexte = false;
    $echappe = false;
    $len = strlen($html);
    for ($i = $deb; $i < $len; $i++) {
        $c = $html[$i];
        if ($dansTexte) {
            if ($echappe) {
                $echappe = false;
            } elseif ($c === '\\') {
                $echappe = true;
            } elseif ($c === '"') {
                $dansTexte = false;
            }
            continue;
        }
        if ($c === '"') {
            $dansTexte = true;
        } elseif ($c === '[' || $c === '{') {
            $profondeur++;
        } elseif ($c === ']' || $c === '}') {
            $profondeur--;
            if ($profondeur === 0) {
                $j = json_decode(substr($html, $deb, $i - $deb + 1), true);
                return is_array($j) ? $j : null;
            }
        }
    }
    return null;
}

function source_werecruit(array $s): array
{
    $src = ['id' => $s['id'], 'nom' => $s['nom']];
    $etat = nouvel_etat_source($s['id'], $s['nom'], 'flux_ats', 'Annonces du studio ' . $s['entreprise']);
    $r = http_get($s['liste'], 30);
    if ($r['code'] !== 200) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'page indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $liste = tableau_json_dans_page($r['corps'], '{"Title":{');
    if ($liste === null) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste des offres introuvable dans la page')];
    }
    $examinees = count($liste);
    $retenues = [];
    foreach ($liste as $o) {
        if (!is_array($o)) {
            continue;
        }
        $titre = trim((string)($o['TitleTranslated'] ?? ''));
        $url = trim((string)($o['Url'] ?? ''));
        if ($titre === '' || $url === '' || stripos($url, 'spontaneous') !== false) {
            continue;
        }
        $titreNet = trim((string)preg_replace('#\s*F/M\s*$|\s*F/H\s*$|\s*H/F\s*$#i', '', $titre));
        $pub = date_vers_iso((string)($o['PublicationStartDate'] ?? ''));
        $age = jours_depuis($pub);
        if ($age !== null && $age > AGE_MAX_FLUX_ATS) {
            continue;
        }
        // Page de l'offre : texte complet et vérification que la page répond.
        $page = http_get($url, 25);
        if ($page['code'] < 200 || $page['code'] >= 300 || page_fermee($page['corps'])) {
            continue;
        }
        $texte = html_vers_texte($page['corps'], 6000);
        $desc = $texte;
        if (preg_match('/(Post description|Description du poste)(.*)$/su', $texte, $mm)) {
            $desc = trim($mm[2]);
        }
        $desc = couper($desc, 2500);
        $p = pertinence($titreNet, $desc);
        if (!$p['ok']) {
            continue;
        }
        $ville = trim((string)($o['Address_City'] ?? ''));
        $code = code_pays((string)($o['Address_State'] ?? 'FR'));
        $duree = (int)($o['Duration'] ?? 0);
        $typeLib = trim((string)($o['TypeTranslated'] ?? ''));
        $retenues[] = [
            'id' => $s['id'] . '-' . substr((string)($o['Slug'] ?? md5($url)), 0, 12),
            '_texte' => $titreNet . ' ' . $desc,
            '_fin' => null,
            '_verifie' => true,
            'origine' => 'reelle',
            'titre' => couper($titreNet, 200),
            'entreprise' => $s['entreprise'],
            'lieu' => ['ville' => $ville !== '' ? $ville : null, 'pays' => $code !== null ? NOMS_PAYS[$code] : null, 'codePays' => $code],
            'teletravail' => detecter_teletravail($desc),
            'contrat' => detecter_contrat($titre, $desc, $typeLib),
            'dureeLibelle' => $duree > 0 && stripos($typeLib, 'month') !== false ? $duree . ' mois' : ($typeLib !== '' ? $typeLib : null),
            'experienceLibelle' => null,
            'datePublication' => $pub,
            'description' => $desc,
            'urlOrigine' => $url,
            'sources' => [['sourceId' => $src['id'], 'nom' => $src['nom'], 'url' => $url, 'vuLe' => gmdate('Y-m-d')]],
            'contacts' => extraire_contacts($desc),
            'contactsNote' => 'Candidature uniquement via le formulaire en ligne de l’annonce.',
        ];
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Sources : pages carrières publiques des studios (Lever, Greenhouse, Ashby, BambooHR, SmartRecruiters, Workable) ─
// Ces plateformes publient la liste des offres d'un studio en accès libre, pour l'afficher sur son site.
// Ajouter un studio = ajouter une ligne ici (type + identifiant du studio sur la plateforme).

/** Liste des offres d'un studio sur sa plateforme de recrutement. */
function url_liste_ats(array $s): string
{
    $g = rawurlencode($s['slug']);
    switch ($s['type']) {
        case 'lever':           return 'https://api.' . (!empty($s['eu']) ? 'eu.' : '') . 'lever.co/v0/postings/' . $g . '?mode=json';
        case 'greenhouse':      return 'https://boards-api.greenhouse.io/v1/boards/' . $g . '/jobs?content=true&pay_transparency=true';
        case 'ashby':           return 'https://api.ashbyhq.com/posting-api/job-board/' . $g . '?includeCompensation=true';
        case 'bamboohr':        return 'https://' . $g . '.bamboohr.com/careers/list';
        case 'smartrecruiters': return 'https://api.smartrecruiters.com/v1/companies/' . $g . '/postings?limit=100';
        case 'workable':        return 'https://apply.workable.com/api/v1/widget/accounts/' . $g . '?details=true';
        case 'recruitee':       return 'https://' . $g . '.recruitee.com/api/offers/';
        case 'personio':        return 'https://' . $g . '.jobs.personio.de/xml';
    }
    return '';
}

/** Le flux XML de Personio en tableau : positions[] avec id, name, office, texte, createdAt, employmentType. */
function personio_vers_tableau(string $xml): ?array
{
    if (!str_contains($xml, '<workzag-jobs')) {
        return null;
    }
    preg_match_all('#<position>(.*?)</position>#s', $xml, $m);
    $pos = [];
    foreach ($m[1] as $p) {
        preg_match_all('#<value>(.*?)</value>#s', $p, $v);
        $texte = '';
        foreach ($v[1] as $x) {
            $texte .= ' ' . html_vers_texte((string)preg_replace('#^\s*<!\[CDATA\[(.*)\]\]>\s*$#s', '$1', $x), 3000);
        }
        $pos[] = ['id' => balise($p, 'id'), 'name' => html_vers_texte(balise($p, 'name'), 300), 'office' => balise($p, 'office'),
            'texte' => trim($texte . ' ' . balise($p, 'keywords')), 'createdAt' => balise($p, 'createdAt'), 'employmentType' => balise($p, 'employmentType')];
    }
    return ['positions' => $pos];
}

/** Les adresses à lire pour un studio : une seule, ou une par recherche (SmartRecruiters, option « q »). */
function urls_liste_ats(array $s): array
{
    if ($s['type'] === 'smartrecruiters' && !empty($s['q'])) {
        $g = rawurlencode($s['slug']);
        return array_map(fn($q) => 'https://api.smartrecruiters.com/v1/companies/' . $g . '/postings?limit=100&q=' . rawurlencode($q), $s['q']);
    }
    $u = url_liste_ats($s);
    return $u === '' ? [] : [$u];
}

/** Les listes de tous les studios, lues en parallèle une seule fois par relecture. */
function listes_ats(): array
{
    static $cache = null;
    if ($cache === null) {
        $urls = [];
        foreach (STUDIOS_ATS as $s) {
            foreach (urls_liste_ats($s) as $u) {
                $urls[] = $u;
            }
        }
        $cache = http_multi($urls, 6, 25);
    }
    return $cache;
}

/** Villes européennes fréquentes dans les annonces, pour situer une offre dont le pays n'est pas écrit. */
const VILLES_EUROPE = [
    'paris' => 'FR', 'lyon' => 'FR', 'montpellier' => 'FR', 'angouleme' => 'FR', 'bordeaux' => 'FR', 'lille' => 'FR',
    'roubaix' => 'FR', 'tourcoing' => 'FR', 'nantes' => 'FR', 'angers' => 'FR', 'rennes' => 'FR', 'toulouse' => 'FR',
    'marseille' => 'FR', 'annecy' => 'FR', 'valence' => 'FR', 'avignon' => 'FR', 'grenoble' => 'FR', 'montreuil' => 'FR', 'strasbourg' => 'FR', 'nice' => 'FR', 'arles' => 'FR',
    'london' => 'GB', 'londres' => 'GB', 'manchester' => 'GB', 'bristol' => 'GB', 'guildford' => 'GB', 'leamington' => 'GB',
    'dundee' => 'GB', 'edinburgh' => 'GB', 'glasgow' => 'GB', 'cardiff' => 'GB', 'brighton' => 'GB',
    'dublin' => 'IE', 'kilkenny' => 'IE', 'galway' => 'IE', 'ghent' => 'BE', 'gent' => 'BE', 'brussels' => 'BE',
    'bruxelles' => 'BE', 'liege' => 'BE', 'antwerp' => 'BE', 'anvers' => 'BE', 'barcelona' => 'ES', 'barcelone' => 'ES',
    'madrid' => 'ES', 'valencia' => 'ES', 'las palmas' => 'ES', 'tenerife' => 'ES', 'bilbao' => 'ES', 'malaga' => 'ES',
    'lisbon' => 'PT', 'lisboa' => 'PT', 'lisbonne' => 'PT', 'porto' => 'PT', 'berlin' => 'DE', 'hamburg' => 'DE',
    'munich' => 'DE', 'cologne' => 'DE', 'stuttgart' => 'DE', 'frankfurt' => 'DE', 'amsterdam' => 'NL',
    'utrecht' => 'NL', 'rotterdam' => 'NL', 'copenhagen' => 'DK', 'stockholm' => 'SE', 'malmo' => 'SE', 'oslo' => 'NO',
    'helsinki' => 'FI', 'espoo' => 'FI', 'warsaw' => 'PL', 'varsovie' => 'PL', 'krakow' => 'PL', 'wroclaw' => 'PL',
    'prague' => 'CZ', 'budapest' => 'HU', 'vienna' => 'AT', 'vienne' => 'AT', 'milan' => 'IT', 'rome' => 'IT',
    'turin' => 'IT', 'tallinn' => 'EE', 'riga' => 'LV', 'vilnius' => 'LT', 'bucharest' => 'RO', 'sofia' => 'BG',
    'athens' => 'GR', 'geneva' => 'CH', 'geneve' => 'CH', 'zurich' => 'CH', 'lausanne' => 'CH', 'luxembourg' => 'LU',
    'limassol' => 'CY', 'valletta' => 'MT', 'ljubljana' => 'SI', 'zagreb' => 'HR', 'bratislava' => 'SK',
];
/** Pays nommés en entier hors d'Europe : ils l'emportent sur un code à deux lettres trompeur (« CH - Shanghai, China »). */
const HORS_EUROPE = '/\b(china|chine|india|inde|united states|usa|etats-unis|canada|brazil|brasil|bresil|mexico|mexique|japan|japon|korea|coree|vietnam|viet nam|singapore|singapour|australia|australie|indonesia|indonesie|philippines|malaysia|malaisie|thailand|thailande|turkey|turkiye|turquie|ukraine|belarus|bielorussie|russia|russie|israel|united arab emirates|emirats|egypt|egypte|south africa|afrique du sud|argentina|argentine|colombia|colombie|chile|chili|new zealand|nouvelle-zelande|serbia|serbie|morocco|maroc|tunisia|tunisie|algeria|algerie|taiwan|hong kong)\b/u';

/**
 * Situe une annonce. Retourne ['ok' => bool, 'code' => ?string, 'ville' => ?string].
 * Règle stricte : une offre n'est gardée que si on sait qu'elle est en Europe, ou à distance depuis l'Europe / partout.
 */
function lieu_europeen(string $ville, string $pays, string $texteLieu, bool $distance): array
{
    $pays = trim($pays);
    $code = $pays !== '' ? code_pays($pays) : null;
    // Pays donné en code à deux lettres hors d'Europe et hors outre-mer (US, CA, TR…) : l'offre n'est pas pour Joanna.
    if ($code === null && strlen($pays) === 2) {
        return ['ok' => false, 'code' => null, 'ville' => null];
    }
    $tout = norm($ville . ' , ' . $pays . ' , ' . $texteLieu);
    if ($code === null && preg_match('/\b(la reunion|reunion island|guadeloupe|martinique|guyane|french guiana|mayotte|polynesie|polynesia|tahiti|papeete|caledonie|caledonia|noumea|saint-pierre-et-miquelon|saint-barthelemy|fort-de-france|pointe-a-pitre|cayenne|mamoudzou|outre-mer|dom-tom)\b/u', $tout, $om)) {
        $noms = ['la reunion' => 'La Réunion', 'reunion island' => 'La Réunion', 'guyane' => 'Guyane', 'french guiana' => 'Guyane',
            'polynesie' => 'Polynésie française', 'polynesia' => 'Polynésie française', 'caledonie' => 'Nouvelle-Calédonie',
            'caledonia' => 'Nouvelle-Calédonie', 'noumea' => 'Nouméa', 'papeete' => 'Papeete', 'saint-barthelemy' => 'Saint-Barthélemy',
            'fort-de-france' => 'Fort-de-France', 'pointe-a-pitre' => 'Pointe-à-Pitre', 'outre-mer' => 'Outre-mer', 'dom-tom' => 'Outre-mer'];
        $nom = $noms[$om[1]] ?? mb_convert_case($om[1], MB_CASE_TITLE, 'UTF-8');
        return ['ok' => true, 'code' => 'FR', 'ville' => trim($ville) !== '' ? couper(trim($ville), 80) : $nom];
    }
    if ($code === null && preg_match('/\b(us only|usa only|u\.s\. only|united states only|us-based|based in the us|must reside in the us|canada only|latam only|north america only|americas only|us citizens?|us time ?zones?)\b/u', $tout)) {
        return ['ok' => false, 'code' => null, 'ville' => null];
    }
    if ($code === null) {
        // Les noms entiers d'abord (« Spain », « Barcelona »), les codes à deux lettres ensuite :
        // « CH - Shanghai, China » est en Chine, pas en Suisse.
        $morceaux = array_values(array_filter(array_map('trim', preg_split('/\s*[,;\/|•\-–()]\s*/u', $tout)), fn($m) => $m !== ''));
        usort($morceaux, fn($a, $b) => (strlen($a) <= 2) <=> (strlen($b) <= 2));
        foreach ($morceaux as $morceau) {
            if (strlen($morceau) <= 2 && preg_match(HORS_EUROPE, $tout)) {
                return ['ok' => false, 'code' => null, 'ville' => null];
            }
            $c = code_pays($morceau);
            if ($c === null && isset(VILLES_EUROPE[$morceau])) {
                $c = VILLES_EUROPE[$morceau];
            }
            if ($c !== null) {
                $code = $c;
                break;
            }
        }
    }
    if ($code === null) {
        foreach (VILLES_EUROPE as $v => $c) {
            if (preg_match('/\b' . preg_quote($v, '/') . '\b/u', $tout)) {
                $code = $c;
                break;
            }
        }
    }
    $villeNette = trim($ville) !== '' ? couper(trim($ville), 80) : null;
    if ($code !== null) {
        return ['ok' => in_array($code, EUROPE, true), 'code' => $code, 'ville' => $villeNette];
    }
    // À distance : seulement si l'annonce s'ouvre à l'Europe (ou au monde entier).
    if ($distance || preg_match('/\b(remote|teletravail|a distance)\b/u', $tout)) {
        if (preg_match('/\b(europe|european union|union europeenne|emea|eu|anywhere|worldwide|partout|monde|world|global)\b/u', $tout)) {
            return ['ok' => true, 'code' => null, 'ville' => 'À distance'];
        }
    }
    return ['ok' => false, 'code' => null, 'ville' => $villeNette];
}

/** Ville lisible à partir d'un lieu écrit « ES - Barcelona, Spain » : « Barcelona » (le pays s'affiche à part). */
function ville_affichee(string $lieu): string
{
    $v = trim((string)preg_replace('/^[A-Z]{2}\s+-\s+/', '', trim($lieu)));
    $bouts = array_map('trim', explode(',', $v));
    if (count($bouts) > 1 && code_pays(end($bouts)) !== null) {
        array_pop($bouts);
    }
    return implode(', ', $bouts);
}

/** Fabrique l'annonce dans le format du site (même forme que les autres sources). */
function offre_ats(array $s, string $sourceId, string $nomSource, array $x): array
{
    $lieu = $x['lieu'];
    return [
        'id' => $sourceId . '-' . substr(md5($x['lien']), 0, 10),
        '_texte' => $x['titre'] . ' ' . $x['desc'],
        '_fin' => null,
        '_verifie' => true,
        'origine' => 'reelle',
        'titre' => couper($x['titre'], 200),
        'entreprise' => $x['entreprise'] ?? $s['entreprise'],
        'lieu' => ['ville' => $lieu['ville'], 'pays' => $lieu['code'] !== null ? (NOMS_PAYS[$lieu['code']] ?? null) : null, 'codePays' => $lieu['code']],
        'teletravail' => $x['distance'] ? 'total' : detecter_teletravail($x['desc']),
        'contrat' => detecter_contrat($x['titre'], $x['desc'], $x['type'] ?? ''),
        'dureeLibelle' => null,
        'experienceLibelle' => null,
        'datePublication' => $x['pub'],
        'description' => couper($x['desc'], 2500),
        'urlOrigine' => $x['lien'],
        'sources' => [['sourceId' => $sourceId, 'nom' => $nomSource, 'url' => $x['lien'], 'vuLe' => gmdate('Y-m-d')]],
        'contacts' => extraire_contacts($x['desc']),
        'contactsNote' => 'Candidature via la page de recrutement officielle du studio.',
        'salairePublie' => $x['salaire'] ?? null,
    ];
}

/** Lit les offres d'un studio, quelle que soit sa plateforme de recrutement. */
function source_ats(array $s, bool $lectureIsolee = false): array
{
    $id = $s['type'] . '-' . $s['slug'];
    $nom = $s['entreprise'] . ' — recrutement';
    $etat = nouvel_etat_source($id, $nom, 'flux_ats', 'Annonces du studio ' . $s['entreprise']);
    $d = null;
    $r = ['code' => 0, 'erreur' => 'aucune adresse'];
    foreach (urls_liste_ats($s) as $url) {
        $r = $lectureIsolee ? http_get($url, 15) : (listes_ats()[$url] ?? http_get($url, 25));
        $j = $r['code'] !== 200 ? null : ($s['type'] === 'personio' ? personio_vers_tableau($r['corps']) : json_decode($r['corps'], true));
        if (!is_array($j)) {
            continue;
        }
        if ($d === null) {
            $d = $j;
        } elseif ($s['type'] === 'smartrecruiters') {
            $d['content'] = array_merge($d['content'] ?? [], $j['content'] ?? []);   // plusieurs recherches : on additionne
        }
    }
    if ($d === null) {
        return ['offres' => [], 'etat' => etat_erreur($etat, $r['code'] !== 200 ? 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'] : 'réponse illisible')];
    }
    if ($s['type'] === 'smartrecruiters') {
        $uniques = [];
        foreach (($d['content'] ?? []) as $o) {
            $uniques[(string)($o['id'] ?? count($uniques))] = $o;
        }
        $d['content'] = array_values($uniques);
    }
    $g = rawurlencode($s['slug']);
    $brutes = [];      // chaque élément : titre, lien, desc, ville, pays, texteLieu, distance, pub, type, detail (url à lire pour le texte)
    switch ($s['type']) {
        case 'lever':
            foreach ($d as $o) {
                $listes = '';
                foreach (($o['lists'] ?? []) as $l) {
                    $listes .= "\n" . ($l['text'] ?? '') . "\n" . html_vers_texte((string)($l['content'] ?? ''), 2000);
                }
                $cat = $o['categories'] ?? [];
                $brutes[] = [
                    'titre' => trim((string)($o['text'] ?? '')), 'lien' => (string)($o['hostedUrl'] ?? ''),
                    'desc' => trim((string)($o['descriptionPlain'] ?? '') . $listes . "\n" . (string)($o['additionalPlain'] ?? '')),
                    'ville' => (string)($cat['location'] ?? ''), 'pays' => (string)($o['country'] ?? ''),
                    'texteLieu' => implode(', ', (array)($cat['allLocations'] ?? [])),
                    'distance' => ($o['workplaceType'] ?? '') === 'remote',
                    'pub' => isset($o['createdAt']) ? gmdate('Y-m-d', (int)($o['createdAt'] / 1000)) : null,
                    'type' => (string)($cat['commitment'] ?? ''),
                    'salaire' => is_array($o['salaryRange'] ?? null)
                        ? salaire_champ($o['salaryRange']['min'] ?? null, $o['salaryRange']['max'] ?? null, (string)($o['salaryRange']['currency'] ?? ''), periode_salaire((string)($o['salaryRange']['interval'] ?? '')), 'Lever', (string)($o['salaryDescriptionPlain'] ?? ''))
                        : salaire_texte((string)($o['salaryDescriptionPlain'] ?? ''), 'Lever'),
                ];
            }
            break;
        case 'greenhouse':
            foreach (($d['jobs'] ?? []) as $o) {
                $nomLieu = (string)($o['location']['name'] ?? '');
                $brutes[] = [
                    'titre' => trim((string)($o['title'] ?? '')), 'lien' => (string)($o['absolute_url'] ?? ''),
                    'desc' => html_vers_texte((string)($o['content'] ?? ''), 6000),
                    'ville' => ville_affichee($nomLieu), 'pays' => '', 'texteLieu' => $nomLieu,
                    'distance' => false,
                    'pub' => date_vers_iso((string)($o['first_published'] ?? $o['updated_at'] ?? '')),
                    'type' => '',
                    'salaire' => salaire_greenhouse($o['pay_input_ranges'] ?? null),
                ];
            }
            break;
        case 'ashby':
            foreach (($d['jobs'] ?? []) as $o) {
                if (($o['isListed'] ?? true) === false) {
                    continue;
                }
                $adr = $o['address']['postalAddress'] ?? [];
                $autres = [];
                foreach (($o['secondaryLocations'] ?? []) as $sl) {
                    $autres[] = (string)($sl['location'] ?? '');
                }
                $brutes[] = [
                    'titre' => trim((string)($o['title'] ?? '')), 'lien' => (string)($o['jobUrl'] ?? ''),
                    'desc' => (string)($o['descriptionPlain'] ?? '') !== '' ? (string)$o['descriptionPlain'] : html_vers_texte((string)($o['descriptionHtml'] ?? ''), 6000),
                    'ville' => (string)($adr['addressLocality'] ?? $o['location'] ?? ''), 'pays' => (string)($adr['addressCountry'] ?? ''),
                    'texteLieu' => (string)($o['location'] ?? '') . ', ' . implode(', ', $autres),
                    'distance' => !empty($o['isRemote']) || ($o['workplaceType'] ?? '') === 'Remote',
                    'pub' => date_vers_iso((string)($o['publishedAt'] ?? '')),
                    'type' => (string)($o['employmentType'] ?? ''),
                    'salaire' => salaire_ashby($o['compensation'] ?? null),
                ];
            }
            break;
        case 'bamboohr':
            foreach (($d['result'] ?? []) as $o) {
                $loc = $o['atsLocation'] ?? ($o['location'] ?? []);
                $num = (string)($o['id'] ?? '');
                $brutes[] = [
                    'titre' => trim((string)($o['jobOpeningName'] ?? '')), 'lien' => 'https://' . $g . '.bamboohr.com/careers/' . rawurlencode($num),
                    'desc' => '', 'detail' => 'https://' . $g . '.bamboohr.com/careers/' . rawurlencode($num) . '/detail',
                    'ville' => (string)($loc['city'] ?? ''), 'pays' => (string)($loc['country'] ?? ''),
                    'texteLieu' => (string)($loc['state'] ?? '') . ', ' . (string)($s['lieu'] ?? ''),
                    'distance' => (bool)($o['isRemote'] ?? false), 'pub' => null,
                    'type' => (string)($o['employmentStatusLabel'] ?? ''),
                ];
            }
            break;
        case 'smartrecruiters':
            foreach (($d['content'] ?? []) as $o) {
                $num = (string)($o['id'] ?? '');
                $loc = $o['location'] ?? [];
                $brutes[] = [
                    'titre' => trim((string)($o['name'] ?? '')), 'lien' => 'https://jobs.smartrecruiters.com/' . $g . '/' . rawurlencode($num),
                    'desc' => '', 'detail' => (string)($o['ref'] ?? ''),
                    'ville' => (string)($loc['city'] ?? ''), 'pays' => (string)($loc['country'] ?? ''), 'texteLieu' => '',
                    'distance' => (bool)($loc['remote'] ?? false),
                    'pub' => date_vers_iso((string)($o['releasedDate'] ?? '')),
                    'type' => (string)($o['typeOfEmployment']['label'] ?? ''),
                ];
            }
            break;
        case 'personio':
            foreach (($d['positions'] ?? []) as $o) {
                $brutes[] = [
                    'titre' => trim((string)$o['name']), 'lien' => 'https://' . $g . '.jobs.personio.de/job/' . rawurlencode((string)$o['id']),
                    'desc' => $o['texte'], 'ville' => (string)$o['office'], 'pays' => '', 'texteLieu' => (string)$o['office'],
                    'distance' => false, 'pub' => date_vers_iso((string)$o['createdAt']), 'type' => (string)$o['employmentType'],
                ];
            }
            break;
        case 'recruitee':
            foreach (($d['offers'] ?? []) as $o) {
                if (($o['status'] ?? 'published') !== 'published') {
                    continue;
                }
                $lieux = [];
                foreach (($o['locations'] ?? []) as $l) {
                    $lieux[] = trim((string)($l['city'] ?? '') . ' ' . (string)($l['country'] ?? ''));
                }
                $brutes[] = [
                    'titre' => trim((string)($o['title'] ?? '')), 'lien' => (string)($o['careers_url'] ?? ''),
                    'desc' => html_vers_texte((string)($o['description'] ?? '') . ' ' . (string)($o['requirements'] ?? ''), 6000),
                    'ville' => (string)($o['city'] ?? ''), 'pays' => (string)($o['country_code'] ?? ''),
                    'texteLieu' => implode(', ', $lieux),
                    'distance' => false,
                    'pub' => date_vers_iso((string)($o['published_at'] ?? $o['created_at'] ?? '')),
                    'type' => (string)($o['employment_type_code'] ?? ''),
                ];
            }
            break;
        case 'workable':
            foreach (($d['jobs'] ?? []) as $o) {
                $l0 = $o['locations'][0] ?? [];
                $brutes[] = [
                    'titre' => trim((string)($o['title'] ?? '')), 'lien' => (string)($o['url'] ?? $o['shortlink'] ?? ''),
                    'desc' => html_vers_texte((string)($o['description'] ?? ''), 6000),
                    'ville' => (string)($o['city'] ?? $l0['city'] ?? ''), 'pays' => (string)($l0['countryCode'] ?? $o['country'] ?? ''), 'texteLieu' => '',
                    'distance' => (bool)($o['telecommuting'] ?? false),
                    'pub' => date_vers_iso((string)($o['published_on'] ?? $o['created_at'] ?? '')),
                    'type' => (string)($o['employment_type'] ?? ''),
                ];
            }
            break;
    }

    $examinees = count($brutes);
    // Le titre seul dit déjà si l'annonce peut convenir (sans mot du métier dans le titre, le score ne peut pas atteindre le seuil).
    $candidates = [];
    foreach ($brutes as $x) {
        if ($x['titre'] === '' || $x['lien'] === '' || !preg_match('#^https://#', $x['lien'])) {
            continue;
        }
        if (pertinence($x['titre'], '')['score'] < 2) {
            continue;
        }
        $candidates[] = $x;
    }
    // Plateformes dont la liste ne donne pas le texte : on lit la fiche de chaque candidate.
    $details = [];
    foreach ($candidates as $x) {
        if (!empty($x['detail']) && hote_autorise($x['detail'])) {
            $details[] = $x['detail'];
        }
    }
    $pages = count($details) > 0 ? http_multi($details, 5, 20) : [];
    $retenues = [];
    foreach ($candidates as $x) {
        if (!empty($x['detail'])) {
            $p = $pages[$x['detail']] ?? null;
            if ($p === null || $p['code'] !== 200) {
                continue;                                    // fiche qui ne répond pas : on ne montre pas l'offre
            }
            $j = json_decode($p['corps'], true);
            if ($s['type'] === 'bamboohr') {
                $jo = $j['result']['jobOpening'] ?? [];
                $x['desc'] = html_vers_texte((string)($jo['description'] ?? ''), 6000);
                $x['pub'] = date_vers_iso((string)($jo['datePosted'] ?? '')) ?? $x['pub'];
                $x['lien'] = (string)($jo['jobOpeningShareUrl'] ?? $x['lien']);
                if ($x['ville'] === '') {
                    $x['ville'] = (string)($jo['location']['city'] ?? '');
                    $x['pays'] = (string)($jo['location']['country'] ?? $x['pays']);
                }
            } else {
                $txt = '';
                foreach (($j['jobAd']['sections'] ?? []) as $sec) {
                    $txt .= "\n" . html_vers_texte((string)($sec['text'] ?? ''), 3000);
                }
                $x['desc'] = trim($txt);
                if (!empty($j['postingUrl'])) {
                    $x['lien'] = (string)$j['postingUrl'];
                }
            }
        }
        if (!pertinence($x['titre'], $x['desc'])['ok']) {
            continue;
        }
        $age = jours_depuis($x['pub']);
        if ($age !== null && $age > AGE_MAX_FLUX_ATS) {
            continue;
        }
        $x['lieu'] = lieu_europeen($x['ville'], $x['pays'], $x['texteLieu'], $x['distance']);
        if (!$x['lieu']['ok']) {
            continue;
        }
        $retenues[] = offre_ats($s, $id, $nom, $x);
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Sources : sites d'offres à distance (flux RSS publics) ───────────────────
function source_flux_distance(array $f): array
{
    $etat = nouvel_etat_source($f['id'], $f['nom'], 'page_publique', 'Offres à distance ouvertes à l’Europe');
    $r = http_get($f['flux'], 25);
    if ($r['code'] !== 200 || strpos($r['corps'], '<item') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<item\b[^>]*>(.*?)</item>#s', $r['corps'], $items);
    $examinees = count($items[1]);
    $retenues = [];
    foreach ($items[1] as $it) {
        $brut = html_vers_texte(balise($it, 'title'), 300);
        $lien = trim(balise($it, 'link'));
        $desc = html_vers_texte(balise($it, 'description'), 4000);
        $entreprise = '';
        $titre = $brut;
        $texteLieu = balise($it, 'region') . ', ' . balise($it, 'country');
        if (preg_match('/^(.*?) is hiring for a position of (.*?)(?: in (.*))?$/u', $brut, $m)) {          // Dribbble
            [$entreprise, $titre, $texteLieu] = [trim($m[1]), trim($m[2]), trim($m[3] ?? '')];
        } elseif (preg_match('/^([^:]{2,80}):\s*(.+)$/u', $brut, $m)) {                                  // We Work Remotely
            [$entreprise, $titre] = [trim($m[1]), trim($m[2])];
        }
        if ($titre === '' || $entreprise === '' || !preg_match('#^https://#', $lien)) {
            continue;
        }
        if (!pertinence($titre, $desc)['ok']) {
            continue;
        }
        $pub = date_vers_iso(balise($it, 'pubDate'));
        $age = jours_depuis($pub);
        if ($age === null || $age > AGE_MAX_AGREGATEUR) {
            continue;
        }
        $lieu = lieu_europeen('', '', $texteLieu . ' ' . mb_substr($desc, 0, 400, 'UTF-8'), true);
        if (!$lieu['ok']) {
            continue;
        }
        $x = ['titre' => $titre, 'lien' => $lien, 'desc' => $desc, 'lieu' => $lieu, 'distance' => $lieu['code'] === null, 'pub' => $pub, 'type' => '', 'entreprise' => couper($entreprise, 120)];
        $retenues[] = offre_ats(['entreprise' => $entreprise], $f['id'], $f['nom'], $x);
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Sources : grands sites d'annonces qui publient leurs offres en accès libre (API) ─
// ArtStation (art du jeu vidéo, de l'animation et de l'illustration), Himalayas, Jobicy et Remote OK (offres à
// distance), EURES (le portail européen de l'emploi, qui reprend les offres des services publics de l'emploi d'Europe).
// Chaque site est cité comme source et chaque annonce renvoie vers sa page d'origine, comme ces sites le demandent.

/** Plusieurs requêtes POST JSON vers la même adresse (au plus $simultanes à la fois). Retourne clé => réponse. */
function http_multi_post_json(string $url, array $corpsParCle, int $simultanes = 4, int $delai = 20, bool $suivre = false): array
{
    $resultats = [];
    if (!hote_autorise($url)) {
        foreach (array_keys($corpsParCle) as $k) {
            $resultats[$k] = ['code' => 0, 'url' => $url, 'corps' => '', 'erreur' => 'hôte non autorisé'];
        }
        return $resultats;
    }
    $file = $corpsParCle;
    $mh = curl_multi_init();
    $enCours = [];
    do {
        while (count($file) > 0 && count($enCours) < $simultanes) {
            $cle = array_key_first($file);
            $corps = $file[$cle];
            unset($file[$cle]);
            $ch = curl_init();
            $o = options_curl($url, $delai);
            $o[CURLOPT_FOLLOWLOCATION] = $suivre;
            $o[CURLOPT_POST] = true;
            $o[CURLOPT_POSTFIELDS] = json_encode($corps, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $o[CURLOPT_HTTPHEADER] = ['Accept: application/json', 'Content-Type: application/json', 'Accept-Language: fr,en;q=0.7'];
            curl_setopt_array($ch, $o);
            curl_multi_add_handle($mh, $ch);
            $enCours[spl_object_id($ch)] = [$cle, $ch];
        }
        $actif = 0;
        curl_multi_exec($mh, $actif);
        while (($info = curl_multi_info_read($mh)) !== false) {
            $ch = $info['handle'];
            $id = spl_object_id($ch);
            if (isset($enCours[$id])) {
                $resultats[$enCours[$id][0]] = reponse_curl($ch, (int)$info['result'], curl_multi_getcontent($ch));
                unset($enCours[$id]);
            }
            curl_multi_remove_handle($mh, $ch);
        }
        if (count($enCours) > 0 && curl_multi_select($mh, 1.0) === -1) {
            usleep(30000);
        }
    } while (count($enCours) > 0 || count($file) > 0);
    curl_multi_close($mh);
    return $resultats;
}

/** Date venue d'un nombre (secondes ou millisecondes depuis 1970) ou d'un texte ; null si illisible. */
function date_souple($v): ?string
{
    if (is_int($v) || is_float($v) || (is_string($v) && preg_match('/^\d{9,13}$/', $v))) {
        $n = (float)$v;
        if ($n > 1e11) {
            $n /= 1000;                                  // millisecondes
        }
        return $n > 0 ? gmdate('Y-m-d', (int)$n) : null;
    }
    return is_string($v) ? date_vers_iso($v) : null;
}

/**
 * Garde ce qui convient à Joanna parmi les annonces d'un site : son métier, l'Europe (ou le télétravail ouvert à
 * l'Europe), une annonce encore valable (date de fin à venir, sinon publiée depuis moins de AGE_MAX_AGREGATEUR jours).
 */
/** Mode diagnostic (variable KAMI_DIAG, seulement sur GitHub) : garde la trace des annonces écartées et de la raison. */
function diag_rejet(string $source, array $x, string $raison): void
{
    $f = getenv('KAMI_DIAG');
    if ($f === false || $f === '') {
        return;
    }
    @file_put_contents($f, json_encode(['s' => $source, 'r' => $raison, 't' => $x['titre'], 'l' => trim((string)($x['ville'] ?? '') . ' ' . (string)($x['pays'] ?? '') . ' ' . mb_substr((string)($x['texteLieu'] ?? ''), 0, 60, 'UTF-8'))], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND);
}

function retenir_agregateur(array $brutes, string $sourceId, string $nomSource, string $note, bool $sansDateAdmise = false): array
{
    $retenues = [];
    $vus = [];
    foreach ($brutes as $x) {
        $x['titre'] = trim((string)preg_replace('/\s+/u', ' ', $x['titre']));
        if ($x['titre'] === '' || $x['lien'] === '' || !preg_match('#^https://#', $x['lien']) || isset($vus[$x['lien']])) {
            continue;
        }
        $vus[$x['lien']] = true;
        $pert = pertinence($x['titre'], $x['desc']);
        if (!$pert['ok']) {
            diag_rejet($sourceId, $x, 'pertinence ' . $pert['score']);
            continue;
        }
        $fin = $x['fin'] ?? null;
        if ($fin !== null && strtotime($fin) !== false) {
            if (strtotime($fin) < time()) {
                continue;
            }
        } else {
            $age = jours_depuis($x['pub']);
            // Google Jobs ne montre que des annonces en ligne, souvent sans date : gardées sans date inventée (« Repérée le »).
            if (($age === null && !$sansDateAdmise) || ($age !== null && $age > AGE_MAX_AGREGATEUR)) {
                diag_rejet($sourceId, $x, 'age ' . var_export($age, true));
                continue;
            }
        }
        $x['lieu'] = lieu_europeen($x['ville'], $x['pays'], $x['texteLieu'], $x['distance']);
        if (!$x['lieu']['ok']) {
            diag_rejet($sourceId, $x, 'lieu');
            continue;
        }
        $x['entreprise'] = couper(trim($x['entreprise']) !== '' ? trim($x['entreprise']) : 'Employeur non précisé', 120);
        $o = offre_ats(['entreprise' => $x['entreprise']], $sourceId, $nomSource, $x);
        $o['_fin'] = $fin;
        $o['contactsNote'] = count($o['contacts']) === 0 ? $note : null;
        $retenues[] = $o;
    }
    return $retenues;
}

/** Le texte d'une annonce à distance dit-il qu'elle est ouverte au monde entier ou à l'Europe ? */
function ouverte_a_l_europe(string $texte): bool
{
    return (bool)preg_match('/\b(worldwide|anywhere|europe|european|emea|eu[- ]based|remote from anywhere|partout dans le monde|monde entier|teletravail depuis l europe)\b/u', norm($texte));
}

function source_artstation(): array
{
    $id = 'artstation';
    $nom = 'ArtStation — offres';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Jeu vidéo, animation et illustration : studios d’Europe et télétravail ouvert à l’Europe');
    $urls = [];
    for ($p = 1; $p <= 3; $p++) {
        $urls[] = 'https://www.artstation.com/api/v2/jobs/public/jobs.json?page=' . $p . '&per_page=100&sorting=recent';
    }
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['data'] ?? null)) {
            continue;
        }
        $lues++;
        foreach ($d['data'] as $o) {
            if (!is_array($o) || ($o['job_state'] ?? 'approved') !== 'approved' || !empty($o['deleted_at'])) {
                continue;
            }
            $hash = (string)($o['hash_id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9]{2,24}$/', $hash)) {
                continue;
            }
            $desc = html_vers_texte((string)($o['description'] ?? '') . "\n" . (string)($o['how_to_apply'] ?? ''), 6000);
            $distance = !empty($o['work_remotely']);
            // Lieu : le premier lieu européen de l'annonce ; sinon le télétravail, s'il est ouvert à l'Europe.
            $ville = '';
            $pays = '';
            $noms = [];
            foreach ((array)($o['recruitment_localities'] ?? []) as $rl) {
                $loc = is_array($rl['locality'] ?? null) ? $rl['locality'] : [];
                $cc = strtoupper((string)($loc['country_code'] ?? ''));
                $noms[] = (string)($loc['formatted_name'] ?? '');
                if ($cc !== '' && ($pays === '' || (!in_array($pays, EUROPE, true) && in_array($cc, EUROPE, true)))) {
                    $pays = $cc;
                    $ville = (string)($loc['city_name'] ?? '');
                }
            }
            if ($pays !== '' && !in_array($pays, EUROPE, true) && $distance && ouverte_a_l_europe($desc)) {
                [$pays, $ville] = ['', ''];
            }
            $type = ['permanent' => 'permanent', 'contract' => 'fixed-term', 'freelance' => 'freelance', 'internship' => 'internship'][(string)($o['job_type'] ?? '')] ?? '';
            $place = is_array($o['listing_placement'] ?? null) ? $o['listing_placement'] : [];
            $brutes[] = [
                'titre' => (string)($o['title'] ?? ''), 'lien' => 'https://www.artstation.com/jobs/' . $hash, 'desc' => $desc,
                'entreprise' => (string)($o['company_name'] ?? ''),
                'ville' => $ville, 'pays' => $pays, 'texteLieu' => implode(', ', $noms) . ($distance ? ', remote' : ''), 'distance' => $distance && $pays === '',
                'pub' => date_souple($place['posted_at'] ?? $o['updated_at'] ?? $o['created_at'] ?? ''),
                'fin' => date_souple($place['expired_at'] ?? ''),
                'type' => $type,
            ];
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature : voir « comment postuler » sur la page ArtStation de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

/** Recherches faites chez Himalayas (offres à distance) : mots de recherche => nombre de pages de 20 annonces. */
const HIMALAYAS_RECHERCHES = [
    '2d animator' => 3, '2d artist' => 2, 'animator' => 3, 'storyboard' => 2, 'motion designer' => 2, 'illustrator' => 2,
    'character designer' => 1, 'concept artist' => 1, 'spine animator' => 1, 'layout artist' => 1, 'cartoon' => 1, 'projection mapping' => 1,
];

// ─── Sources : API officielles avec clé (France Travail, Adzuna), clés posées dans la chambre ─
function cles_api(): array
{
    global $CLES_API;
    $c = lire_json($CLES_API, []);
    return is_array($c) ? $c : [];
}

/** GET avec en-têtes (Authorization) ; renvoie le même format que http_get. */
function http_get_entetes(string $url, array $entetes, int $delai = 25): array
{
    if (!hote_autorise($url)) {
        return ['code' => 0, 'url' => $url, 'corps' => '', 'erreur' => 'hôte non autorisé', 'entetes' => []];
    }
    $ch = curl_init();
    $o = options_curl($url, $delai);
    $o[CURLOPT_HTTPHEADER] = array_merge(['Accept: application/json'], $entetes);
    $repEntetes = [];
    $o[CURLOPT_HEADERFUNCTION] = static function ($curl, string $ligne) use (&$repEntetes): int {
        $sep = strpos($ligne, ':');
        if ($sep !== false) {
            $nom = strtolower(trim(substr($ligne, 0, $sep)));
            $val = trim(substr($ligne, $sep + 1));
            if ($nom !== '') {
                $repEntetes[$nom] = $val;
            }
        }
        return strlen($ligne);
    };
    curl_setopt_array($ch, $o);
    $corps = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $err = curl_error($ch);
    unset($ch);
    return ['code' => $code, 'url' => $url, 'corps' => is_string($corps) ? $corps : '', 'erreur' => $err, 'entetes' => $repEntetes];
}

/** Jeton d'accès France Travail (client_credentials, endpoint officiel authentification-partenaire). Renvoie [jeton, erreur, expireDansSec]. */
function jeton_france_travail(string $id, string $secret): array
{
    $ch = curl_init('https://authentification-partenaire.francetravail.io/connexion/oauth2/access_token?realm=%2Fpartenaire');
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_TIMEOUT => 20, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_USERAGENT => AGENT,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded', 'Accept: application/json'],
        CURLOPT_POSTFIELDS => http_build_query(['grant_type' => 'client_credentials', 'client_id' => $id, 'client_secret' => $secret, 'scope' => 'api_offresdemploiv2 o2dsoffre'])]);
    $corps = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    unset($ch);
    $j = is_string($corps) ? json_decode($corps, true) : null;
    $jeton = is_array($j) ? (string)($j['access_token'] ?? '') : '';
    $ttl = is_array($j) && isset($j['expires_in']) ? max(60, (int)$j['expires_in']) : 1500;
    $cause = is_array($j) ? preg_replace('/[^a-z_]/', '', strtolower((string)($j['error'] ?? ''))) : '';
    return $jeton !== '' ? [$jeton, '', $ttl] : ['', 'jeton refusé (HTTP ' . $code . ($cause !== '' ? ', ' . $cause : '') . ')', 0];
}

// Codes ROME vérifiés (L1510: Films d'animation/VFX, E1205: Contenus multimédias, E1104: Conception multimédia, L1509: Régie générale, L1504: Éclairage/mapping).
const FT_CODES_ROME = ['L1510', 'E1205', 'E1104', 'L1509', 'L1504'];
const FT_RECHERCHES = [
    'animateur 2D', 'animateur cut-out', 'animation 2D', 'animatrice',
    'layout artist', 'layout posing', 'storyboard', 'illustrateur',
    'character designer', 'motion design', 'motion designer', 'vidéo mapping',
    'Toon Boom Harmony', 'TVPaint', 'After Effects',
    'régisseur vidéo', 'technicien vidéo', 'graphiste animation', 'décorateur animation',
];
const FT_PAGE_TAILLE = 150;
const FT_MAX_PAGES = 5;          // Jusqu'à 750 offres par requête (pagination range + HTTP 206).
const FT_DELAI_US = 270000;      // ~3,7 req/s, sous le plafond officiel de 4 appels/s par application.

/** Exécute un GET France Travail avec respect du quota (<= 4 req/s), renouvellement 401 et repli Retry-After sur 429. */
function ft_requete_paginee(string $url, string &$jeton, int &$expireLe, string $id, string $secret): array
{
    if (time() >= $expireLe - 60) {
        [$nouveau, , $ttl] = jeton_france_travail($id, $secret);
        if ($nouveau !== '') {
            $jeton = $nouveau;
            $expireLe = time() + $ttl;
        }
    }
    usleep(FT_DELAI_US);
    $r = http_get_entetes($url, ['Authorization: Bearer ' . $jeton]);
    if ($r['code'] === 401) {
        [$nouveau, , $ttl] = jeton_france_travail($id, $secret);
        if ($nouveau !== '') {
            $jeton = $nouveau;
            $expireLe = time() + $ttl;
            usleep(FT_DELAI_US);
            $r = http_get_entetes($url, ['Authorization: Bearer ' . $jeton]);
        }
    } elseif ($r['code'] === 429) {
        $retry = (int)($r['entetes']['retry-after'] ?? 2);
        sleep(max(1, min(8, $retry)));
        $r = http_get_entetes($url, ['Authorization: Bearer ' . $jeton]);
    }
    return $r;
}

/** Parse l'en-tête Content-Range ("offres 0-149/412") et retourne le total si connu, sinon null. */
function ft_total_content_range(array $entetes): ?int
{
    $cr = (string)($entetes['content-range'] ?? '');
    return preg_match('#/\s*(\d+)\s*$#', $cr, $m) ? (int)$m[1] : null;
}

function source_france_travail(): array
{
    $id = 'france-travail';
    $nom = 'France Travail — API officielle';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Toutes les offres publiées sur France Travail (API Offres d’emploi v2)');
    $c = cles_api()['francetravail'] ?? [];
    if (empty($c['id']) || empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'France Travail restreint l’API « Offres d’emploi » : demander l’accès sur francetravail.io/contact, puis enregistrer les clés dans /chambre.';
        return ['offres' => [], 'etat' => $etat];
    }
    [$jeton, $err, $ttl] = jeton_france_travail((string)$c['id'], (string)$c['secret']);
    if ($jeton === '') {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'connexion à l’API impossible : ' . $err)];
    }
    $expireLe = time() + $ttl;
    $brutes = [];
    $vusIds = [];
    $lues = 0;
    $requetes = [];
    foreach (FT_CODES_ROME as $rome) {
        $requetes[] = 'codeROME=' . rawurlencode($rome);
    }
    foreach (FT_RECHERCHES as $mots) {
        $requetes[] = 'motsCles=' . rawurlencode($mots);
    }
    $refus403 = false;
    foreach ($requetes as $filtre) {
        for ($page = 0; $page < FT_MAX_PAGES; $page++) {
            $debut = $page * FT_PAGE_TAILLE;
            $fin = $debut + FT_PAGE_TAILLE - 1;
            $url = 'https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search?' . $filtre . '&range=' . $debut . '-' . $fin . '&publieeDepuis=31';
            $r = ft_requete_paginee($url, $jeton, $expireLe, (string)$c['id'], (string)$c['secret']);
            if ($r['code'] === 204) {
                $lues++;
                break;
            }
            if ($r['code'] === 403) {
                $refus403 = true;
                break 2;
            }
            $d = ($r['code'] === 200 || $r['code'] === 206) ? json_decode($r['corps'], true) : null;
            if (!is_array($d)) {
                break;
            }
            $lues++;
            $res = $d['resultats'] ?? [];
            foreach ($res as $o) {
                if (!is_array($o) || empty($o['id'])) {
                    continue;
                }
                $oid = (string)$o['id'];
                if (isset($vusIds[$oid])) {
                    continue;
                }
                $vusIds[$oid] = true;
                $lien = (string)($o['origineOffre']['urlOrigine'] ?? '');
                if (!preg_match('#^https://#', $lien)) {
                    $lien = 'https://candidat.francetravail.fr/offres/recherche/detail/' . rawurlencode($oid);
                }
                $libelle = (string)($o['lieuTravail']['libelle'] ?? '');
                $brutes[] = [
                    'titre' => (string)($o['intitule'] ?? ''), 'lien' => $lien,
                    'desc' => trim((string)($o['description'] ?? '') . "\n" . (string)($o['contact']['courriel'] ?? '')),
                    'entreprise' => (string)($o['entreprise']['nom'] ?? ''),
                    'ville' => trim((string)preg_replace('/^\d{2,3}\s*-\s*/', '', $libelle)), 'pays' => 'FR', 'texteLieu' => $libelle . ', France', 'distance' => false,
                    'pub' => date_souple($o['dateCreation'] ?? ''), 'fin' => null,
                    'type' => (string)($o['typeContratLibelle'] ?? $o['typeContrat'] ?? ''),
                ];
            }
            $total = ft_total_content_range($r['entetes'] ?? []);
            if ($r['code'] === 200 || count($res) < FT_PAGE_TAILLE || ($total !== null && ($fin + 1) >= $total)) {
                break;
            }
        }
    }
    if ($refus403) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'API Offres d’emploi v2 non autorisée sur l’application Kami (HTTP 403).')];
    }
    if ($lues === 0) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible')];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Contacts et candidature sur la page France Travail de l’offre.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' page(s) lue(s) (ROME + mots-clés).')];
}

/** Adzuna : un moteur d'annonces européen ; pays et mots de recherche. */
const ADZUNA_RECHERCHES = [
    // Les trois spécialités de Joanna : animation 2D cut-out, chara layout / posing, vidéo mapping.
    'fr' => ['animateur 2D', 'animation 2D', 'cut-out', 'layout animation', 'character design', 'storyboard', 'motion design', 'mapping video', 'regie video', 'illustrateur'],
    'be' => ['animation 2D', 'layout animation', 'motion design'],
    'ch' => ['animation 2D', 'motion design'],
    'gb' => ['2D animator', 'layout artist', 'storyboard artist', 'character designer', 'motion designer'],
    'de' => ['2D animator', 'layout artist', 'motion designer'],
    'es' => ['animador 2D', 'layout', 'motion designer'],
    'nl' => ['2D animator', 'motion designer'],
    'it' => ['animatore 2D', 'motion designer'],
];

/** Devise des salaires Adzuna selon le pays interrogé. */
const ADZUNA_DEVISES = ['gb' => 'GBP', 'ch' => 'CHF', 'pl' => 'PLN'];

/** Nombre de recherches Adzuna par relecture : tient dans les 25 appels d'essai et dans les 500 par jour de l'offre payante. */
const ADZUNA_PAR_PASSAGE = 16;

/** Une annonce Adzuna au format commun des agrégateurs. */
function adzuna_brute(array $o, string $pays): array
{
    return [
        'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['redirect_url'] ?? ''),
        'desc' => html_vers_texte((string)($o['description'] ?? ''), 3000),
        'entreprise' => (string)($o['company']['display_name'] ?? ''),
        'ville' => (string)($o['location']['display_name'] ?? ''), 'pays' => strtoupper($pays === 'gb' ? 'GB' : $pays), 'texteLieu' => (string)($o['location']['display_name'] ?? ''), 'distance' => false,
        'pub' => date_souple($o['created'] ?? ''), 'fin' => null,
        'type' => (string)($o['contract_type'] ?? ''),
        // Adzuna estime parfois le salaire (salary_is_predicted = 1) : seule la valeur publiée est gardée.
        'salaire' => (string)($o['salary_is_predicted'] ?? '1') === '0'
            ? salaire_champ($o['salary_min'] ?? null, $o['salary_max'] ?? null, ADZUNA_DEVISES[$pays] ?? 'EUR', 'an', 'Adzuna')
            : null,
    ];
}

function source_adzuna(): array
{
    $id = 'adzuna';
    $nom = 'Adzuna — moteur d’annonces';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces de nombreux sites d’emploi en France et en Europe');
    $c = cles_api()['adzuna'] ?? [];
    if (empty($c['id']) || empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clés Adzuna à poser dans la chambre (tiroir Mes comptes emploi) : inscription sur developer.adzuna.com, 25 appels d’essai puis 8 £ par mois pour l’accès complet.';
        return ['offres' => [], 'etat' => $etat];
    }
    // Adzuna compte chaque recherche dans un quota (25 appels d'essai, 500 par jour une fois abonné).
    // On en lit donc au plus ADZUNA_PAR_PASSAGE par relecture, en tournant : tout le tour est couvert
    // en quelques passages, et la France revient à chaque fois.
    global $PRIVE;
    $toutes = [];
    foreach (ADZUNA_RECHERCHES as $pays => $mots) {
        foreach ($mots as $m) {
            $toutes[] = [$pays, $m];
        }
    }
    $fixes = array_values(array_filter($toutes, fn($t) => $t[0] === 'fr'));
    $tournantes = array_values(array_filter($toutes, fn($t) => $t[0] !== 'fr'));
    $memoRot = $PRIVE . '/adzuna_tour.json';
    $depart = (int)(lire_json($memoRot, [])['depart'] ?? 0);
    $place = max(0, ADZUNA_PAR_PASSAGE - count($fixes));
    $choisies = $fixes;
    for ($i = 0; $i < min($place, count($tournantes)); $i++) {
        $choisies[] = $tournantes[($depart + $i) % count($tournantes)];
    }
    if (count($tournantes) > 0) {
        if (!is_dir(dirname($memoRot))) {
            @mkdir(dirname($memoRot), 0750, true);
        }
        ecrire_json($memoRot, ['depart' => ($depart + $place) % count($tournantes)]);
    }
    $urls = [];
    foreach ($choisies as [$pays, $m]) {
        $urls[$pays . '|' . $m] = 'https://api.adzuna.com/v1/api/jobs/' . $pays . '/search/1?' . http_build_query(['app_id' => (string)$c['id'], 'app_key' => (string)$c['secret'], 'what' => $m, 'results_per_page' => 50, 'max_days_old' => 60, 'content-type' => 'application/json']);
    }
    $pages = http_multi(array_values($urls), 4, 20);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $cle => $u) {
        $pays = explode('|', $cle)[0];
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['results'] ?? null)) {
            continue;
        }
        $lues++;
        foreach ($d['results'] as $o) {
            if (is_array($o)) {
                $brutes[] = adzuna_brute($o, $pays);
            }
        }
    }
    if ($lues === 0) {
        $r = $pages[array_values($urls)[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Description d’Adzuna parfois tronquée : l’annonce complète est sur le site d’origine.');
    $bilan = etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count($toutes) . ' (le tour se fait sur plusieurs relectures).');
    $bilan['lecturePartielle'] = $lues < count($urls);
    return ['offres' => $retenues, 'etat' => $bilan];
}

// ─── Google Jobs (payant) : SerpApi et DataForSEO ───────────────────────────────────────────────────────────
// Google ne vend aucun accès à Google Jobs : deux services l'interrogent pour nous, chacun avec sa clé posée dans
// la chambre. Google Jobs rassemble en quelques heures les annonces de HelloWork, Welcome to the Jungle, Indeed,
// LinkedIn, France Travail et des sites des studios. Règles :
//  - un plafond de dépense par mois (la source se met en pause à 90 %) ;
//  - LinkedIn, Indeed et Glassdoor ne sont jamais visités par le serveur : leur lien est gardé tel quel, l'annonce
//    est dite « non contrôlée », et le lien du studio ou d'un autre site passe avant quand Google en donne un ;
//  - les doublons gardent la version des flux directs (Google Jobs passe après eux) ;
//  - aucune date ni aucun salaire inventés : une annonce sans date publiée est écartée.

/** Recherches : [mots, pays]. La France à chaque passage ; l'Europe tourne. */
const GOOGLE_JOBS_RECHERCHES = [
    ['animateur 2D', 'FR'], ['animation 2D cut-out', 'FR'], ['Toon Boom Harmony', 'FR'], ['layout animation', 'FR'], ['storyboarder', 'FR'],
    ['character designer animation', 'FR'], ['motion designer', 'FR'], ['mapping vidéo', 'FR'], ['régisseur vidéo', 'FR'], ['série animée', 'FR'],
    ['animation 2D', 'BE'], ['animation 2D', 'CH'], ['2D animator', 'GB'], ['layout artist animation', 'GB'], ['storyboard artist', 'GB'],
    ['2D animator', 'IE'], ['2D Animator', 'DE'], ['animador 2D', 'ES'], ['2D animator', 'NL'], ['animatore 2D', 'IT'], ['animador 2D', 'PT'],
];
/** Pays : nom pour Google, code gl, langue. */
const GOOGLE_JOBS_PAYS = [
    'FR' => ['France', 'fr', 'fr'], 'BE' => ['Belgium', 'be', 'fr'], 'CH' => ['Switzerland', 'ch', 'fr'], 'GB' => ['United Kingdom', 'uk', 'en'],
    'IE' => ['Ireland', 'ie', 'en'], 'DE' => ['Germany', 'de', 'de'], 'ES' => ['Spain', 'es', 'es'], 'NL' => ['Netherlands', 'nl', 'nl'],
    'IT' => ['Italy', 'it', 'it'], 'PT' => ['Portugal', 'pt', 'pt'],
];
/** Plafonds par défaut (modifiables dans cles_api.json, champ « plafond ») : SerpApi en recherches par mois, DataForSEO en dollars par mois. */
const SERPAPI_PLAFOND_DEFAUT = 240;
const SERPAPI_PAR_PASSAGE = 4;
const DATAFORSEO_PLAFOND_DEFAUT = 5.0;
const DATAFORSEO_PROFONDEUR = 30;

/** Dépense du mois en cours par service (remise à zéro le 1er). */
function gj_budget(string $service, ?float $ajout = null): float
{
    global $PRIVE;
    $f = $PRIVE . '/google_jobs_budget.json';
    $b = lire_json($f, []);
    $b = is_array($b) ? $b : [];
    $mois = gmdate('Y-m');
    if (($b['mois'] ?? '') !== $mois) {
        $b = ['mois' => $mois];
    }
    $v = (float)($b[$service] ?? 0);
    if ($ajout !== null && $ajout > 0) {
        $v += $ajout;
        $b[$service] = round($v, 6);
        if (!is_dir(dirname($f))) {
            @mkdir(dirname($f), 0750, true);
        }
        ecrire_json($f, $b);
    }
    return $v;
}

/** Date de publication : absolue (« 2026-11-04 21:44:32 +00:00 ») ou relative (« 3 days ago », « il y a 2 jours », « vor 5 Tagen »…). */
function gj_date(string $t): ?string
{
    $t = trim($t);
    if ($t === '') {
        return null;
    }
    if (preg_match('/^\d{4}-\d{2}-\d{2}/', $t)) {
        return substr($t, 0, 10);
    }
    $n = norm($t);
    if (preg_match('/\b(today|aujourd|just posted|a l instant|heute|hoy|oggi|vandaag|hoje)\b/', $n)) {
        return gmdate('Y-m-d');
    }
    if (preg_match('/\b(yesterday|hier|gestern|ayer|ieri|gisteren|ontem)\b/', $n)) {
        return gmdate('Y-m-d', time() - 86400);
    }
    if (!preg_match('/(\d+)\+?\s*([a-z]+)/', $n, $m)) {
        return null;
    }
    $k = (int)$m[1];
    $u = $m[2];
    $jours = preg_match('/^(min|minute|h|hr|hour|heure|stunde|hora|ora|ore|uur)/', $u) ? 0
        : (preg_match('/^(d|day|jour|tag|dia|dí|giorn|dag)/', $u) ? $k
        : (preg_match('/^(w|week|semaine|woche|semana|settiman)/', $u) ? 7 * $k
        : (preg_match('/^(mo|month|mois|monat|mes|mese|maand)/', $u) ? 30 * $k : null)));
    return $jours === null ? null : gmdate('Y-m-d', time() - $jours * 86400);
}

/** Le lien gardé : le premier que la veille peut visiter (site du studio, HelloWork…) ; sinon celui de LinkedIn ou Indeed, non contrôlé. */
function gj_lien(array $liens): array
{
    $https = array_values(array_filter(array_map('strval', $liens), fn($l) => preg_match('#^https://#', $l)));
    foreach ($https as $l) {
        if (!sans_visite('', $l) && !preg_match('#^https://(www\.)?google\.[a-z.]+/#', $l)) {
            return [$l, false];
        }
    }
    foreach ($https as $l) {
        if (!preg_match('#^https://(www\.)?google\.[a-z.]+/#', $l)) {
            return [$l, true];
        }
    }
    return ['', false];
}

/** Une annonce de Google Jobs au format commun des agrégateurs. */
function gj_brute(string $titre, string $entreprise, string $lieu, string $pays, string $via, array $liens, string $desc, string $quand, string $salaire, string $type, string $fournisseur): array
{
    [$lien, $nonControle] = gj_lien($liens);
    $distance = (bool)preg_match('/\b(anywhere|remote|teletravail|a distance|home ?office)\b/', norm($lieu . ' ' . $type));
    $ville = trim(explode(',', $lieu)[0] ?? '');
    return [
        'titre' => html_vers_texte($titre, 300), 'lien' => $lien, 'desc' => html_vers_texte($desc, 3000),
        'entreprise' => $entreprise, 'ville' => $distance ? '' : $ville, 'pays' => $pays, 'texteLieu' => $lieu, 'distance' => $distance,
        'pub' => gj_date($quand), 'fin' => null, 'type' => $type,
        'salaire' => trim($salaire) !== '' ? salaire_champ(null, null, '', null, 'Google Jobs', trim($salaire)) : null,
        'via' => trim((string)preg_replace('/^(via|über|a través de|tramite|par)\s+/iu', '', trim($via))),
        'nonControle' => $nonControle, 'fournisseur' => $fournisseur,
    ];
}

/** Garde les annonces utiles et dit d'où elles viennent (« Google Jobs, via HelloWork »). */
function gj_retenir(array $brutes, string $id, string $nom, array &$ecarts = []): array
{
    $retenues = [];
    $ecarts = ['sans lien' => 0, 'sans date' => 0, 'hors métier' => 0, 'lieu ou âge' => 0];
    foreach ($brutes as $x) {
        if ($x['lien'] === '') { $ecarts['sans lien']++; continue; }
        if (!pertinence($x['titre'], $x['desc'])['ok']) { $ecarts['hors métier']++; continue; }
        $avant = count($retenues);
        $via = $x['via'] !== '' ? $x['via'] : 'site non précisé';
        $note = $x['nonControle']
            ? 'Annonce vue sur Google Jobs (via ' . $via . '). La veille ne visite jamais ' . $via . ' : ouvre le lien pour vérifier qu’elle est toujours en ligne.'
            : 'Annonce vue sur Google Jobs (via ' . $via . ') : l’annonce complète et les contacts sont sur le site d’origine.';
        foreach (retenir_agregateur([$x], $id, $nom, $note, true) as $o) {
            $o['sources'][0]['nom'] = 'Google Jobs, via ' . $via;
            $o['contactsNote'] = $note;
            if ($x['nonControle']) {
                $o['_nonControle'] = true;
            }
            $retenues[] = $o;
        }
        if (count($retenues) === $avant) {
            $ecarts['lieu ou âge']++;
        }
    }
    return $retenues;
}

/** « écartées : 5 hors métier, 2 sans date » : pourquoi des annonces de Google Jobs ne sont pas gardées. */
function gj_ecarts(array $ecarts): string
{
    $t = [];
    foreach ($ecarts as $raison => $n) {
        if ($n > 0) {
            $t[] = $n . ' ' . $raison;
        }
    }
    return $t ? ' Écartées : ' . implode(', ', $t) . '.' : '';
}

/** Les recherches de ce passage : toute la France, puis quelques recherches européennes à tour de rôle. */
function gj_recherches(string $service, int $max): array
{
    global $PRIVE;
    $fixes = array_values(array_filter(GOOGLE_JOBS_RECHERCHES, fn($r) => $r[1] === 'FR'));
    $tournantes = array_values(array_filter(GOOGLE_JOBS_RECHERCHES, fn($r) => $r[1] !== 'FR'));
    if ($max <= count($fixes)) {
        // Petit budget : tout tourne, France comprise.
        $fixes = [];
        $tournantes = GOOGLE_JOBS_RECHERCHES;
    }
    $f = $PRIVE . '/google_jobs_tour_' . $service . '.json';
    $depart = (int)(lire_json($f, [])['depart'] ?? 0);
    $place = max(0, $max - count($fixes));
    $choisies = $fixes;
    for ($i = 0; $i < min($place, count($tournantes)); $i++) {
        $choisies[] = $tournantes[($depart + $i) % count($tournantes)];
    }
    if (count($tournantes) > 0) {
        if (!is_dir(dirname($f))) {
            @mkdir(dirname($f), 0750, true);
        }
        ecrire_json($f, ['depart' => ($depart + $place) % count($tournantes)]);
    }
    return $choisies;
}

/** SerpApi : moteur « google_jobs », réponse immédiate, une recherche décomptée par appel. */
function source_google_jobs_serpapi(): array
{
    $id = 'google-jobs-serpapi';
    $nom = 'Google Jobs — SerpApi';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Google Jobs : HelloWork, Welcome to the Jungle, Indeed, LinkedIn, France Travail, sites des studios');
    $c = cles_api()['serpapi'] ?? [];
    if (empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clé SerpApi à poser dans la chambre (tiroir Mes comptes emploi, Google Jobs).';
        return ['offres' => [], 'etat' => $etat];
    }
    $plafond = (float)($c['plafond'] ?? SERPAPI_PLAFOND_DEFAUT);
    $deja = gj_budget('serpapi');
    $reste = (int)floor($plafond * 0.9 - $deja);
    if ($reste <= 0) {
        $etat['statut'] = 'ok';
        $etat['message'] = 'En pause jusqu’au mois prochain : ' . (int)$deja . ' recherches sur ' . (int)$plafond . ' ce mois-ci (pause à 90 % du plafond).';
        return ['offres' => [], 'etat' => $etat];
    }
    $urls = [];
    foreach (gj_recherches('serpapi', min(SERPAPI_PAR_PASSAGE, $reste)) as [$mots, $pays]) {
        [$lieu, $gl] = GOOGLE_JOBS_PAYS[$pays];
        // Interface en anglais : SerpApi ne relève la date (« 3 days ago ») et le salaire qu'en anglais. Les annonces restent celles du pays.
        $urls[$pays . '|' . $mots] = 'https://serpapi.com/search.json?' . http_build_query(['engine' => 'google_jobs', 'q' => $mots, 'location' => $lieu, 'gl' => $gl, 'hl' => 'en', 'api_key' => (string)$c['secret']]);
    }
    $pages = http_multi(array_values($urls), 4, 30);
    $brutes = [];
    $lues = 0;
    $erreur = '';
    $lus = [];
    foreach ($urls as $cle => $u) {
        $pays = explode('|', $cle)[0];
        $r = $pages[$u] ?? null;
        $d = $r !== null ? json_decode($r['corps'], true) : null;
        if ($r !== null && $r['code'] > 0) {
            gj_budget('serpapi', 1);                      // une recherche partie compte, même sans résultat
        }
        if (!is_array($d) || ($r['code'] ?? 0) !== 200) {
            $erreur = is_array($d) && isset($d['error']) ? mb_substr((string)$d['error'], 0, 120) : 'HTTP ' . (int)($r['code'] ?? 0);
            continue;
        }
        $lues++;
        $lus[] = explode('|', $cle)[1] . ' (' . $pays . ', ' . count(is_array($d['jobs_results'] ?? null) ? $d['jobs_results'] : []) . ')';
        foreach ((is_array($d['jobs_results'] ?? null) ? $d['jobs_results'] : []) as $j) {
            if (!is_array($j)) {
                continue;
            }
            $liens = array_column(is_array($j['apply_options'] ?? null) ? $j['apply_options'] : [], 'link');
            $ext = is_array($j['detected_extensions'] ?? null) ? $j['detected_extensions'] : [];
            // Sans date relevée par SerpApi, on la cherche dans les mentions de Google (« il y a 3 jours », « 3 days ago »).
            if (empty($ext['posted_at'])) {
                foreach ((is_array($j['extensions'] ?? null) ? $j['extensions'] : []) as $mention) {
                    if (is_string($mention) && preg_match('/\d|today|yesterday|aujourd|hier/i', $mention) && gj_date($mention) !== null && !preg_match('/€|\$|£|\d\s*k\b|salaire|salary|per hour|an hour|de l.heure|par heure/i', $mention)) {
                        $ext['posted_at'] = $mention;
                        break;
                    }
                }
            }
            $brutes[] = gj_brute((string)($j['title'] ?? ''), (string)($j['company_name'] ?? ''), (string)($j['location'] ?? ''), $pays, (string)($j['via'] ?? ''),
                $liens, (string)($j['description'] ?? ''), (string)($ext['posted_at'] ?? ''), (string)($ext['salary'] ?? ''),
                trim((string)($ext['schedule_type'] ?? '') . (!empty($ext['work_from_home']) ? ' remote' : '')), 'SerpApi');
        }
    }
    if ($lues === 0) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche refusée (' . $erreur . ')')];
    }
    $ecarts = [];
    $retenues = gj_retenir($brutes, $id, 'Google Jobs', $ecarts);
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) : ' . implode(', ', $lus) . ' ; ' . (int)gj_budget('serpapi') . ' sur ' . (int)$plafond . ' ce mois-ci.' . gj_ecarts($ecarts))];
}

/** Appel DataForSEO (authentification Basic). */
function dfs_appel(string $chemin, array $c, ?array $corps = null): ?array
{
    $url = 'https://api.dataforseo.com/v3/' . $chemin;
    if (!hote_autorise($url)) {
        return null;
    }
    $ch = curl_init();
    $o = options_curl($url, 30);
    $o[CURLOPT_HTTPHEADER] = ['Accept: application/json', 'Content-Type: application/json', 'Authorization: Basic ' . base64_encode((string)$c['id'] . ':' . (string)$c['secret'])];
    if ($corps !== null) {
        $o[CURLOPT_POST] = true;
        $o[CURLOPT_POSTFIELDS] = json_encode($corps, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    curl_setopt_array($ch, $o);
    $r = curl_exec($ch);
    unset($ch);
    $d = is_string($r) ? json_decode($r, true) : null;
    return is_array($d) ? $d : null;
}

/**
 * DataForSEO : file d'attente (moins d'un centime le lot de 10 annonces). Chaque passage relève les recherches
 * envoyées au passage précédent, puis en envoie de nouvelles : les annonces arrivent avec un passage de décalage.
 */
function source_google_jobs_dataforseo(): array
{
    global $PRIVE;
    $id = 'google-jobs-dataforseo';
    $nom = 'Google Jobs — DataForSEO';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Google Jobs : HelloWork, Welcome to the Jungle, Indeed, LinkedIn, France Travail, sites des studios');
    $c = cles_api()['dataforseo'] ?? [];
    if (empty($c['id']) || empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Identifiant et mot de passe d’API DataForSEO à poser dans la chambre (tiroir Mes comptes emploi, Google Jobs).';
        return ['offres' => [], 'etat' => $etat];
    }
    $plafond = (float)($c['plafond'] ?? DATAFORSEO_PLAFOND_DEFAUT);
    // 1. Relever les résultats prêts.
    $brutes = [];
    $releves = 0;
    $pret = dfs_appel('serp/google/jobs/tasks_ready', $c);
    if ($pret === null) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'DataForSEO ne répond pas')];
    }
    if ((int)($pret['status_code'] ?? 0) !== 20000) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'refus de DataForSEO : ' . mb_substr((string)($pret['status_message'] ?? ''), 0, 120))];
    }
    $prets = [];
    foreach ((array)($pret['tasks'] ?? []) as $t) {
        foreach ((array)($t['result'] ?? []) as $r) {
            if (is_array($r) && str_starts_with((string)($r['tag'] ?? ''), 'kami|') && preg_match('/^[0-9a-f-]{36}$/', (string)($r['id'] ?? ''))) {
                $prets[] = $r;
            }
        }
    }
    foreach (array_slice($prets, 0, 40) as $r) {
        $pays = explode('|', (string)$r['tag'])[1] ?? 'FR';
        $d = dfs_appel('serp/google/jobs/task_get/advanced/' . $r['id'], $c);
        foreach ((array)($d['tasks'] ?? []) as $t) {
            foreach ((array)($t['result'] ?? []) as $res) {
                $releves++;
                foreach ((array)($res['items'] ?? []) as $j) {
                    if (!is_array($j) || ($j['type'] ?? '') !== 'google_jobs_item') {
                        continue;
                    }
                    $brutes[] = gj_brute((string)($j['title'] ?? ''), (string)($j['employer_name'] ?? ''), (string)($j['location'] ?? ''), isset(GOOGLE_JOBS_PAYS[$pays]) ? $pays : 'FR',
                        (string)($j['source_name'] ?? ''), [(string)($j['source_url'] ?? '')], '', (string)($j['timestamp'] ?? $j['time_ago'] ?? ''),
                        (string)($j['salary'] ?? ''), (string)($j['contract_type'] ?? ''), 'DataForSEO');
                }
            }
        }
    }
    // 2. Envoyer les recherches du prochain passage, dans le plafond.
    $depense = gj_budget('dataforseo');
    $envoyees = 0;
    $pause = $depense >= $plafond * 0.9;
    if (!$pause) {
        $taches = [];
        foreach (gj_recherches('dataforseo', count(GOOGLE_JOBS_RECHERCHES)) as [$mots, $pays]) {
            [$lieu, , $hl] = GOOGLE_JOBS_PAYS[$pays];
            $taches[] = ['keyword' => $mots, 'location_name' => $lieu, 'language_code' => $hl, 'depth' => DATAFORSEO_PROFONDEUR, 'tag' => 'kami|' . $pays . '|' . mb_substr($mots, 0, 60)];
        }
        $p = dfs_appel('serp/google/jobs/task_post', $c, $taches);
        if (is_array($p)) {
            gj_budget('dataforseo', (float)($p['cost'] ?? 0));
            foreach ((array)($p['tasks'] ?? []) as $t) {
                if ((int)($t['status_code'] ?? 0) === 20100) {
                    $envoyees++;
                }
            }
            if ($envoyees === 0 && $releves === 0) {
                $t0 = (array)(($p['tasks'] ?? [])[0] ?? []);
                return ['offres' => [], 'etat' => etat_erreur($etat, 'recherches refusées : ' . mb_substr((string)($t0['status_message'] ?? $p['status_message'] ?? ''), 0, 140))];
            }
        }
    }
    $ecarts = [];
    $retenues = gj_retenir($brutes, $id, 'Google Jobs', $ecarts);
    $detail = $releves . ' recherche(s) relevée(s), ' . $envoyees . ' envoyée(s) pour le prochain passage ; '
        . number_format(gj_budget('dataforseo'), 2, ',', ' ') . ' $ sur ' . number_format($plafond, 2, ',', ' ') . ' $ ce mois-ci'
        . ($pause ? ' (en pause à 90 % du plafond).' : '.')
        . gj_ecarts($ecarts);
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $detail)];
}

// ─── TheirStack (payant) : Indeed, LinkedIn, Welcome to the Jungle, HelloWork, sites carrière, doublons fusionnés ──
// Une clé posée dans la chambre ; chaque annonce rendue coûte un crédit : plafond par mois, pause à 90 %.
const THEIRSTACK_TITRES = ['animateur 2D', 'animatrice 2D', '2D animator', 'animation 2D', 'cut-out', 'Toon Boom', 'Harmony animator', 'layout artist', 'layout animation',
    'storyboard', 'storyboarder', 'character designer', 'character design', 'motion designer', 'video mapping', 'mapping vidéo', 'régisseur vidéo', 'décorateur animation', 'background artist', 'clean-up animation', 'intervalliste'];
const THEIRSTACK_PAYS = ['FR', 'BE', 'CH', 'LU', 'GB', 'IE', 'DE', 'ES', 'PT', 'IT', 'NL', 'DK', 'SE', 'NO', 'FI', 'PL', 'CZ', 'AT'];
const THEIRSTACK_PAR_PASSAGE = 40;
const THEIRSTACK_PLAFOND_DEFAUT = 1500;
/** Pause possible (aucun crédit consommé). Réactivée le 6 novembre 2026 à la demande du propriétaire, qui assume la consommation visible par TheirStack. */
const THEIRSTACK_EN_PAUSE = true; // 6 novembre 2026 : abonnement remboursé, plus aucun crédit utilisé

function source_theirstack(): array
{
    $id = 'theirstack';
    $nom = 'TheirStack — Indeed, LinkedIn, WTTJ, HelloWork…';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces d’Indeed, LinkedIn, Welcome to the Jungle, HelloWork et des sites carrière, doublons fusionnés');
    if (THEIRSTACK_EN_PAUSE) {
        $etat['statut'] = 'ok';
        $etat['message'] = 'En pause à la demande du propriétaire : aucun crédit utilisé.';
        return ['offres' => [], 'etat' => $etat];
    }
    $c = cles_api()['theirstack'] ?? [];
    if (empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clé TheirStack à poser dans la chambre (tiroir Mes comptes emploi).';
        return ['offres' => [], 'etat' => $etat];
    }
    $plafond = (float)($c['plafond'] ?? THEIRSTACK_PLAFOND_DEFAUT);
    $deja = gj_budget('theirstack');
    $reste = (int)floor($plafond * 0.9 - $deja);
    if ($reste <= 0) {
        $etat['statut'] = 'ok';
        $etat['message'] = 'En pause jusqu’au mois prochain : ' . (int)$deja . ' annonces sur ' . (int)$plafond . ' ce mois-ci (pause à 90 % du plafond).';
        return ['offres' => [], 'etat' => $etat];
    }
    $url = 'https://api.theirstack.com/v1/jobs/search';
    if (!hote_autorise($url)) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'hôte non autorisé')];
    }
    // Les annonces déjà rendues ne sont pas redemandées (chaque annonce coûte un crédit).
    global $PRIVE;
    $memo = $PRIVE . '/theirstack_vus.json';
    $vus = lire_json($memo, []);
    $vus = is_array($vus) ? array_slice($vus, -3000) : [];
    $corps = ['job_title_or' => THEIRSTACK_TITRES, 'job_country_code_or' => THEIRSTACK_PAYS, 'posted_at_max_age_days' => 30,
        'limit' => min(THEIRSTACK_PAR_PASSAGE, $reste), 'page' => 0, 'order_by' => [['field' => 'date_posted', 'desc' => true]],
        'include_total_results' => false, 'blur_company_data' => false];
    if ($vus) {
        $corps['job_id_not'] = array_values(array_map('intval', array_filter($vus, 'is_numeric')));
    }
    $ch = curl_init();
    $o = options_curl($url, 40);
    $o[CURLOPT_POST] = true;
    $o[CURLOPT_POSTFIELDS] = json_encode($corps, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $o[CURLOPT_HTTPHEADER] = ['Accept: application/json', 'Content-Type: application/json', 'Authorization: Bearer ' . (string)$c['secret']];
    curl_setopt_array($ch, $o);
    $brut = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    unset($ch);
    $d = is_string($brut) ? json_decode($brut, true) : null;
    if ($code !== 200 || !is_array($d)) {
        $msg = is_array($d) ? (string)($d['detail'] ?? $d['message'] ?? $d['error'] ?? '') : '';
        if (is_array($msg)) $msg = json_encode($msg);
        return ['offres' => [], 'etat' => etat_erreur($etat, 'refus de TheirStack (HTTP ' . $code . ($msg !== '' ? ' : ' . mb_substr((string)$msg, 0, 120) : '') . ')')];
    }
    $jobs = is_array($d['data'] ?? null) ? $d['data'] : [];
    gj_budget('theirstack', count($jobs));
    $brutes = [];
    foreach ($jobs as $j) {
        if (!is_array($j)) continue;
        if (isset($j['id'])) $vus[] = (string)$j['id'];
        $liens = array_values(array_filter([(string)($j['final_url'] ?? ''), (string)($j['url'] ?? ''), (string)($j['source_url'] ?? '')]));
        $entreprise = is_array($j['company_object'] ?? null) ? (string)($j['company_object']['name'] ?? '') : '';
        if ($entreprise === '') $entreprise = is_string($j['company'] ?? null) ? $j['company'] : '';
        $lieu = (string)($j['long_location'] ?? $j['location'] ?? $j['short_location'] ?? '');
        $pays = strtoupper((string)($j['country_code'] ?? ''));
        $salaire = '';
        $x = gj_brute((string)($j['job_title'] ?? ''), $entreprise, $lieu, $pays, (string)(parse_url((string)($j['url'] ?? ''), PHP_URL_HOST) ?: 'TheirStack'),
            $liens, (string)($j['description'] ?? ''), (string)($j['date_posted'] ?? ''), $salaire, (!empty($j['remote']) ? 'remote ' : '') . (string)($j['employment_statuses'][0] ?? ''), 'TheirStack');
        $min = $j['min_annual_salary'] ?? null; $max = $j['max_annual_salary'] ?? null; $dev = (string)($j['salary_currency'] ?? '');
        $x['salaire'] = ($min || $max) && $dev !== '' ? salaire_champ($min, $max, $dev, 'an', 'TheirStack', (string)($j['salary_string'] ?? ''))
            : (!empty($j['salary_string']) ? salaire_champ(null, null, '', null, 'TheirStack', (string)$j['salary_string']) : null);
        $x['via'] = preg_replace('/^www\./', '', (string)$x['via']);
        $brutes[] = $x;
    }
    if (!is_dir(dirname($memo))) @mkdir(dirname($memo), 0750, true);
    ecrire_json($memo, array_values(array_unique($vus)));
    $ecarts = [];
    $retenues = [];
    foreach (gj_retenir($brutes, $id, 'TheirStack', $ecarts) as $r) {
        $r['sources'][0]['nom'] = str_replace('Google Jobs, via', 'TheirStack, via', $r['sources'][0]['nom']);
        $r['contactsNote'] = str_replace('Annonce vue sur Google Jobs', 'Annonce relevée par TheirStack', (string)$r['contactsNote']);
        $retenues[] = $r;
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), count($jobs) . ' nouvelle(s) annonce(s) rendue(s) ; ' . (int)gj_budget('theirstack') . ' crédits sur ' . (int)$plafond . ' ce mois-ci.' . gj_ecarts($ecarts))];
}

/** Careerjet : moteur d'annonces dans de nombreux pays ; une clé, l'adresse IP du serveur déclarée chez eux. */
const CAREERJET_RECHERCHES = [
    // Les trois spécialités de Joanna : animation 2D cut-out, chara layout / posing, vidéo mapping (orienté le 28 oct. 2026).
    ['fr_FR', 'animateur 2D'], ['fr_FR', 'animation 2D cut-out'], ['fr_FR', 'Toon Boom Harmony'], ['fr_FR', 'layout animation'], ['fr_FR', 'layout posing'],
    ['fr_FR', 'storyboard'], ['fr_FR', 'storyboarder'], ['fr_FR', 'character designer'], ['fr_FR', 'décorateur animation'], ['fr_FR', 'motion designer'],
    ['fr_FR', 'mapping vidéo'], ['fr_FR', 'régisseur vidéo'], ['fr_FR', 'illustrateur animation'], ['fr_FR', 'série animée'],
    ['fr_BE', 'animation 2D'], ['fr_BE', 'motion designer'], ['fr_CH', 'animation 2D'], ['fr_CH', 'motion designer'],
    ['en_GB', '2D animator'], ['en_GB', 'layout artist'], ['en_GB', 'storyboard artist'], ['en_GB', 'Toon Boom'], ['en_GB', 'motion designer'],
    ['en_IE', '2D animator'], ['en_IE', 'animation'],
    ['de_DE', '2D animator'], ['de_DE', 'Trickfilm'], ['de_DE', 'Motion Designer'], ['es_ES', 'animador 2D'], ['es_ES', 'storyboard'],
    ['nl_NL', '2D animator'], ['nl_NL', 'motion designer'], ['it_IT', 'animatore 2D'], ['pt_PT', 'animador 2D'], ['pl_PL', 'animator 2D'],
];

/** Annonces d'une réponse Careerjet (type JOBS) au format commun des agrégateurs. */
function careerjet_brutes(array $d, string $loc): array
{
    $pays = strtoupper(substr($loc, 3, 2));
    $brutes = [];
    foreach ((is_array($d['jobs'] ?? null) ? $d['jobs'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['url'] ?? ''),
            'desc' => html_vers_texte((string)($o['description'] ?? ''), 3000),
            'entreprise' => (string)($o['company'] ?? ''),
            'ville' => (string)($o['locations'] ?? ''), 'pays' => $pays, 'texteLieu' => (string)($o['locations'] ?? ''), 'distance' => false,
            'pub' => date_souple($o['date'] ?? ''), 'fin' => null, 'type' => '',
            'salaire' => salaire_champ($o['salary_min'] ?? null, $o['salary_max'] ?? null, (string)($o['salary_currency_code'] ?? ''), periode_salaire((string)($o['salary_type'] ?? '')), 'Careerjet', (string)($o['salary'] ?? '')),
        ];
    }
    return $brutes;
}

function source_careerjet(): array
{
    $id = 'careerjet';
    $nom = 'Careerjet — moteur d’annonces';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces de nombreux sites d’emploi en France et en Europe');
    $c = cles_api()['careerjet'] ?? [];
    if (empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clé Careerjet à poser dans la chambre (tiroir Mes comptes emploi) : inscription gratuite sur careerjet.com/partners, puis déclarer l’adresse IP du serveur.';
        return ['offres' => [], 'etat' => $etat];
    }
    // Careerjet exige le site déclaré comme référent (Referer), en plus de l'IP du serveur.
    $entetes = ['Authorization: Basic ' . base64_encode((string)$c['secret'] . ':'), 'Referer: https://kamicastle.art/'];
    $ip = (string)($_SERVER['SERVER_ADDR'] ?? '') ?: '198.177.120.66';
    $brutes = [];
    $lues = 0;
    $dernier = ['code' => 0, 'erreur' => ''];
    $urls = [];
    foreach (CAREERJET_RECHERCHES as [$loc, $m]) {
        $urls[$loc . '|' . $m] = 'https://search.api.careerjet.net/v4/query?' . http_build_query(['locale_code' => $loc, 'keywords' => $m, 'sort' => 'date', 'page_size' => 50, 'fragment_size' => 400, 'user_ip' => $ip, 'user_agent' => AGENT]);
    }
    $pages = http_multi(array_values($urls), 8, 12, $entetes);
    foreach ($urls as $cle => $u) {
        $loc = explode('|', $cle)[0];
        $r = $pages[$u] ?? ['code' => 0, 'erreur' => '', 'corps' => ''];
        $dernier = $r;
        $d = $r['code'] === 200 ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || ($d['type'] ?? '') !== 'JOBS' || !is_array($d['jobs'] ?? null)) {
            continue;
        }
        $lues++;
        array_push($brutes, ...careerjet_brutes($d, $loc));
    }
    if ($lues === 0) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $dernier['code'] . ' ' . $dernier['erreur'] . ' ' . couper(trim((string)preg_replace('/\s+/', ' ', strip_tags((string)($dernier['corps'] ?? '')))), 120))];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Extrait fourni par Careerjet : l’annonce complète est sur le site d’origine.');
    $bilan = etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(CAREERJET_RECHERCHES) . '.');
    $bilan['lecturePartielle'] = $lues < count($urls);
    return ['offres' => $retenues, 'etat' => $bilan];
}

/** Jooble : moteur d'annonces ; une clé donne 500 requêtes au total, donc une lecture par jour au plus, réponses gardées entre-temps. */
const JOOBLE_RECHERCHES = [
    // « animateur 2D » seul ramenait surtout de l'animation périscolaire (0 sur 40) : on cherche par outil et par métier.
    ['animation 2D cut-out', 'France'], ['Toon Boom Harmony', 'France'], ['storyboard animation', 'France'], ['2D animator', 'United Kingdom'],
];
const JOOBLE_INTERVALLE = 86400;

/** Annonces d'une réponse Jooble au format commun des agrégateurs. */
function jooble_brutes(array $d, string $lieu): array
{
    $pays = ['France' => 'FR', 'United Kingdom' => 'GB'][$lieu] ?? '';
    $brutes = [];
    foreach ((is_array($d['jobs'] ?? null) ? $d['jobs'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['link'] ?? ''),
            'desc' => html_vers_texte((string)($o['snippet'] ?? ''), 3000),
            'entreprise' => (string)($o['company'] ?? ''),
            'ville' => (string)($o['location'] ?? ''), 'pays' => $pays, 'texteLieu' => (string)($o['location'] ?? ''), 'distance' => false,
            'pub' => date_souple($o['updated'] ?? ''), 'fin' => null, 'type' => (string)($o['type'] ?? ''),
            'salaire' => salaire_texte((string)($o['salary'] ?? ''), 'Jooble'),
        ];
    }
    return $brutes;
}

function source_jooble(): array
{
    global $PRIVE;
    $id = 'jooble';
    $nom = 'Jooble — moteur d’annonces';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces de nombreux sites d’emploi en France et au Royaume-Uni');
    $c = cles_api()['jooble'] ?? [];
    if (empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clé Jooble à poser dans la chambre (tiroir Mes comptes emploi) : demande gratuite sur jooble.org/api/about, 500 requêtes au total.';
        return ['offres' => [], 'etat' => $etat];
    }
    $memo = $PRIVE . '/jooble.json';
    $m = lire_json($memo, []);
    $m = is_array($m) ? $m : [];
    $brutes = is_array($m['brutes'] ?? null) ? $m['brutes'] : [];
    $depuis = time() - (int)strtotime((string)($m['maj'] ?? '1970-01-01'));
    $note = '';
    if ($depuis >= JOOBLE_INTERVALLE || $brutes === []) {
        $url = 'https://jooble.org/api/' . rawurlencode((string)$c['secret']);
        $nouvelles = [];
        $lues = 0;
        $dernier = ['code' => 0, 'corps' => ''];
        foreach (JOOBLE_RECHERCHES as [$mots, $lieu]) {
            if (!hote_autorise($url)) {
                break;
            }
            $ch = curl_init();
            $o = options_curl($url, 20);
            $o[CURLOPT_POST] = true;
            $o[CURLOPT_POSTFIELDS] = json_encode(['keywords' => $mots, 'location' => $lieu], JSON_UNESCAPED_UNICODE);
            $o[CURLOPT_HTTPHEADER] = ['Content-Type: application/json', 'Accept: application/json'];
            curl_setopt_array($ch, $o);
            $corps = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            unset($ch);
            $dernier = ['code' => $code, 'corps' => is_string($corps) ? $corps : ''];
            $d = $code === 200 && is_string($corps) ? json_decode($corps, true) : null;
            if (!is_array($d) || !is_array($d['jobs'] ?? null)) {
                continue;
            }
            $lues++;
            array_push($nouvelles, ...jooble_brutes($d, $lieu));
        }
        $m['appels'] = (int)($m['appels'] ?? 0) + count(JOOBLE_RECHERCHES);
        if ($lues > 0) {
            $brutes = $nouvelles;
            $m['brutes'] = $nouvelles;
            $m['maj'] = gmdate('c');
            $note = $lues . ' recherche(s) lue(s) sur ' . count(JOOBLE_RECHERCHES) . ' ; ';
        } elseif ($brutes === []) {
            ecrire_json($memo, $m);
            return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $dernier['code'] . ' ' . couper(trim((string)preg_replace('/\s+/', ' ', strip_tags($dernier['corps']))), 120))];
        }
        if (!is_dir(dirname($memo))) {
            @mkdir(dirname($memo), 0750, true);
        }
        ecrire_json($memo, $m);
    } else {
        $note = 'réponses de moins de 24 h réutilisées (économie des 500 requêtes) ; ';
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Extrait fourni par Jooble : l’annonce complète est sur le site d’origine.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $note . 'environ ' . (int)($m['appels'] ?? 0) . ' requête(s) utilisée(s) sur 500.')];
}

/** Reed.co.uk : grand moteur d'annonces du Royaume-Uni ; une clé (authentification Basic, mot de passe vide). */
const REED_RECHERCHES = ['2D animator', 'animator', 'Toon Boom', 'layout artist', 'storyboard artist', 'motion designer', 'motion graphics', 'character designer', 'background artist', '2D artist', 'projection mapping'];

/** Date Reed (jj/mm/aaaa) en AAAA-MM-JJ. */
function date_reed($v): ?string
{
    return is_string($v) && preg_match('#^(\d{2})/(\d{2})/(\d{4})$#', trim($v), $m) ? $m[3] . '-' . $m[2] . '-' . $m[1] : date_souple($v);
}

/** Annonces d'une réponse Reed au format commun des agrégateurs. */
function reed_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['results'] ?? null) ? $d['results'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['jobTitle'] ?? ''), 300), 'lien' => (string)($o['jobUrl'] ?? ''),
            'desc' => html_vers_texte((string)($o['jobDescription'] ?? ''), 3000),
            'entreprise' => (string)($o['employerName'] ?? ''),
            'ville' => (string)($o['locationName'] ?? ''), 'pays' => 'GB', 'texteLieu' => (string)($o['locationName'] ?? ''), 'distance' => false,
            'pub' => date_reed($o['date'] ?? ''), 'fin' => date_reed($o['expirationDate'] ?? ''), 'type' => '',
            'salaire' => salaire_champ($o['minimumSalary'] ?? null, $o['maximumSalary'] ?? null, (string)($o['currency'] ?? 'GBP'), null, 'Reed'),
        ];
    }
    return $brutes;
}

function source_reed(): array
{
    $id = 'reed';
    $nom = 'Reed.co.uk — moteur d’annonces';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces du Royaume-Uni');
    $c = cles_api()['reed'] ?? [];
    if (empty($c['secret'])) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Clé Reed à poser dans la chambre (tiroir Mes comptes emploi) : inscription gratuite sur reed.co.uk/developers/jobseeker.';
        return ['offres' => [], 'etat' => $etat];
    }
    $entetes = ['Authorization: Basic ' . base64_encode((string)$c['secret'] . ':')];
    $brutes = [];
    $lues = 0;
    $dernier = ['code' => 0, 'erreur' => '', 'corps' => ''];
    $urls = array_map(fn($m) => 'https://www.reed.co.uk/api/1.0/search?' . http_build_query(['keywords' => $m, 'resultsToTake' => 100]), REED_RECHERCHES);
    $pages = http_multi($urls, 5, 20, $entetes);
    foreach ($urls as $u) {
        $r = $pages[$u] ?? ['code' => 0, 'erreur' => '', 'corps' => ''];
        $dernier = $r;
        $d = $r['code'] === 200 ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['results'] ?? null)) {
            continue;
        }
        $lues++;
        array_push($brutes, ...reed_brutes($d));
    }
    if ($lues === 0) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $dernier['code'] . ' ' . $dernier['erreur'] . ' ' . couper(trim((string)preg_replace('/\s+/', ' ', strip_tags((string)$dernier['corps']))), 120))];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Extrait fourni par Reed : l’annonce complète est sur reed.co.uk.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(REED_RECHERCHES) . '.')];
}

// ─── Sources ouvertes sans clé : Arbeitnow, Remotive, Bundesagentur für Arbeit, JobTech (Suède) ─

/** Arbeitnow : annonces d'Europe (surtout Allemagne), les plus récentes d'abord, sans recherche par mot. */
function arbeitnow_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['data'] ?? null) ? $d['data'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $distance = !empty($o['remote']);
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['url'] ?? ''),
            'desc' => html_vers_texte((string)($o['description'] ?? '') . ' ' . implode(' ', array_map('strval', (array)($o['tags'] ?? []))), 4000),
            'entreprise' => (string)($o['company_name'] ?? ''),
            'ville' => (string)($o['location'] ?? ''), 'pays' => 'DE', 'texteLieu' => ($distance ? 'remote, ' : '') . (string)($o['location'] ?? ''), 'distance' => $distance,
            'pub' => date_souple($o['created_at'] ?? ''), 'fin' => null, 'type' => implode(' ', array_map('strval', (array)($o['job_types'] ?? []))),
        ];
    }
    return $brutes;
}

function source_arbeitnow(): array
{
    $id = 'arbeitnow';
    $nom = 'Arbeitnow — annonces en Europe';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces récentes en Allemagne et en Europe');
    $urls = ['https://www.arbeitnow.com/api/job-board-api?page=1', 'https://www.arbeitnow.com/api/job-board-api?page=2', 'https://www.arbeitnow.com/api/job-board-api?page=3'];
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (is_array($d) && is_array($d['data'] ?? null)) {
            $lues++;
            array_push($brutes, ...arbeitnow_brutes($d));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Arbeitnow de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' page(s) lue(s).')];
}

/** Remotive : offres en télétravail ; le lieu exigé du candidat décide si l'Europe est ouverte. */
function remotive_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['jobs'] ?? null) ? $d['jobs'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['url'] ?? ''),
            'desc' => html_vers_texte((string)($o['description'] ?? '') . ' ' . (is_array($o['tags'] ?? null) ? implode(' ', array_map('strval', $o['tags'])) : (string)($o['tags'] ?? '')), 6000),
            'entreprise' => (string)($o['company_name'] ?? ''),
            'ville' => '', 'pays' => '', 'texteLieu' => 'remote, ' . (string)($o['candidate_required_location'] ?? ''), 'distance' => true,
            'pub' => date_souple($o['publication_date'] ?? ''), 'fin' => null, 'type' => (string)($o['job_type'] ?? ''),
            'salaire' => salaire_texte((string)($o['salary'] ?? ''), 'Remotive'),
        ];
    }
    return $brutes;
}

function source_remotive(): array
{
    $id = 'remotive';
    $nom = 'Remotive — offres à distance';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres à distance en design et animation');
    $urls = ['https://remotive.com/api/remote-jobs?category=design', 'https://remotive.com/api/remote-jobs?search=animation', 'https://remotive.com/api/remote-jobs?search=motion'];
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (is_array($d) && is_array($d['jobs'] ?? null)) {
            $lues++;
            array_push($brutes, ...remotive_brutes($d));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Remotive de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s).')];
}

/** Bundesagentur für Arbeit (service public allemand) : API publique de la Jobbörse, clé publique documentée. */
const BA_RECHERCHES = ['2D Animator', 'Animation', 'Animator', 'Trickfilm', 'Zeichentrick', 'Toon Boom', 'Layout Artist', 'Storyboard', 'Motion Designer', 'Illustrator', 'Projection Mapping'];

function ba_brutes(array $d): array
{
    // Format de l'API v6 (celui du site arbeitsagentur.de) : ergebnisliste, stellenangebotsTitel, stellenlokationen, referenznummer.
    $brutes = [];
    foreach ((is_array($d['ergebnisliste'] ?? null) ? $d['ergebnisliste'] : []) as $o) {
        if (!is_array($o) || empty($o['referenznummer'])) {
            continue;
        }
        $adr = is_array($o['stellenlokationen'][0]['adresse'] ?? null) ? $o['stellenlokationen'][0]['adresse'] : [];
        $metiers = implode(' ', array_map('strval', (array)($o['alleBerufe'] ?? [])));
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['stellenangebotsTitel'] ?? $o['hauptberuf'] ?? ''), 300),
            'lien' => 'https://www.arbeitsagentur.de/jobsuche/jobdetail/' . rawurlencode((string)$o['referenznummer']),
            'desc' => html_vers_texte((string)($o['stellenangebotsTitel'] ?? '') . ' ' . $metiers, 1000),
            'entreprise' => (string)($o['firma'] ?? ''),
            'ville' => (string)($adr['ort'] ?? ''), 'pays' => 'DE', 'texteLieu' => trim((string)($adr['ort'] ?? '') . ' Deutschland'), 'distance' => false,
            'pub' => date_souple($o['veroeffentlichungszeitraum']['von'] ?? $o['datumErsteVeroeffentlichung'] ?? ''), 'fin' => null, 'type' => '',
        ];
    }
    return $brutes;
}

function source_bundesagentur(): array
{
    $id = 'bundesagentur';
    $nom = 'Bundesagentur für Arbeit — service public allemand';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces du service public de l’emploi allemand');
    $brutes = [];
    $lues = 0;
    $dernier = ['code' => 0, 'erreur' => ''];
    $urls = array_map(fn($m) => 'https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs?' . http_build_query(['was' => $m, 'size' => 100]), BA_RECHERCHES);
    $pages = http_multi($urls, 4, 20, ['X-API-Key: jobboerse-jobsuche', 'Origin: https://www.arbeitsagentur.de', 'Referer: https://www.arbeitsagentur.de/jobsuche/']);
    foreach ($urls as $u) {
        $r = $pages[$u] ?? ['code' => 0, 'erreur' => '', 'corps' => ''];
        $dernier = $r;
        $d = $r['code'] === 200 ? json_decode($r['corps'], true) : null;
        if (!is_array($d)) {
            continue;
        }
        $lues++;
        array_push($brutes, ...ba_brutes($d));
    }
    if ($lues === 0) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $dernier['code'] . ' ' . $dernier['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Contacts et candidature sur la page de l’annonce (arbeitsagentur.de).');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(BA_RECHERCHES) . '.')];
}

/** JobTech (Arbetsförmedlingen, service public suédois) : API ouverte sans clé. */
const JOBTECH_RECHERCHES = ['2D animator', 'animatör', 'animation', 'storyboard', 'motion designer', 'motion design', 'illustratör'];

function jobtech_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['hits'] ?? null) ? $d['hits'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $adr = is_array($o['workplace_address'] ?? null) ? $o['workplace_address'] : [];
        $lien = (string)($o['webpage_url'] ?? '');
        if ($lien === '' && !empty($o['id'])) {
            $lien = 'https://arbetsformedlingen.se/platsbanken/annonser/' . rawurlencode((string)$o['id']);
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['headline'] ?? ''), 300), 'lien' => $lien,
            'desc' => html_vers_texte((string)($o['description']['text'] ?? ''), 4000),
            'entreprise' => (string)($o['employer']['name'] ?? ''),
            'ville' => (string)($adr['municipality'] ?? $adr['city'] ?? ''), 'pays' => 'SE', 'texteLieu' => trim((string)($adr['municipality'] ?? '') . ' Sverige'), 'distance' => false,
            'pub' => date_souple($o['publication_date'] ?? ''), 'fin' => date_souple($o['application_deadline'] ?? ''), 'type' => (string)($o['employment_type']['label'] ?? ''),
        ];
    }
    return $brutes;
}

function source_jobtech(): array
{
    $id = 'jobtech';
    $nom = 'JobTech — service public suédois';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces du service public de l’emploi suédois');
    $urls = [];
    foreach (JOBTECH_RECHERCHES as $m) {
        $urls[] = 'https://jobsearch.api.jobtechdev.se/search?' . http_build_query(['q' => $m, 'limit' => 100]);
    }
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (is_array($d) && is_array($d['hits'] ?? null)) {
            $lues++;
            array_push($brutes, ...jobtech_brutes($d));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Contacts et candidature sur la page de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(JOBTECH_RECHERCHES) . '.')];
}

/** jobs.ch : premier site d'emploi suisse, recherche publique sans clé. */
const JOBSCH_RECHERCHES = ['animateur 2D', 'animation 2D', '2D Animator', 'Animation', 'Toon Boom', 'storyboard', 'motion designer', 'Motion Design', 'Illustrator', 'layout', 'projection mapping'];

function jobsch_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['documents'] ?? null) ? $d['documents'] : []) as $o) {
        if (!is_array($o) || empty($o['job_id']) || ($o['is_active'] ?? true) === false) {
            continue;
        }
        $lien = (string)($o['_links']['detail_fr']['href'] ?? $o['_links']['detail_de']['href'] ?? '');
        if ($lien === '') {
            $lien = 'https://www.jobs.ch/fr/offres-emplois/detail/' . rawurlencode((string)$o['job_id']) . '/';
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => $lien,
            'desc' => html_vers_texte((string)($o['preview'] ?? ''), 3000),
            'entreprise' => (string)($o['company_name'] ?? ''),
            'ville' => (string)($o['place'] ?? ''), 'pays' => 'CH', 'texteLieu' => trim((string)($o['place'] ?? '') . ' Suisse'), 'distance' => false,
            'pub' => date_souple($o['publication_date'] ?? $o['initial_publication_date'] ?? ''), 'fin' => null, 'type' => '',
        ];
    }
    return $brutes;
}

function source_jobsch(): array
{
    $id = 'jobsch';
    $nom = 'jobs.ch — annonces en Suisse';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Annonces du premier site d’emploi suisse');
    $urls = [];
    foreach (JOBSCH_RECHERCHES as $m) {
        $urls[] = 'https://www.jobs.ch/api/v1/public/search?' . http_build_query(['query' => $m]);
    }
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (is_array($d) && is_array($d['documents'] ?? null)) {
            $lues++;
            array_push($brutes, ...jobsch_brutes($d));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Contacts et candidature sur la page jobs.ch de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(JOBSCH_RECHERCHES) . '.')];
}

/**
 * Sites du métier de l'animation (éditeur de Harmony, associations de studios, presse spécialisée) :
 * on ne garde que les articles qui annoncent des postes (« hiring », « recrute », « Job Connections »…),
 * pas les actualités.
 */
const FLUX_METIER_ANIMATION = [
    ['id' => 'toonboom', 'nom' => 'Toon Boom — Job Connections', 'flux' => 'https://www.toonboom.com/feed'],
    ['id' => 'animationireland', 'nom' => 'Animation Ireland — offres des studios', 'flux' => 'https://animationireland.com/feed/'],
    ['id' => 'telegael', 'nom' => 'Telegael — recrutement', 'flux' => 'https://www.telegael.com/blog-1?format=rss'],
    ['id' => 'skwigly', 'nom' => 'Skwigly — offres', 'flux' => 'https://www.skwigly.co.uk/feed/'],
    ['id' => 'cartoonbrew', 'nom' => 'Cartoon Brew — offres', 'flux' => 'https://www.cartoonbrew.com/feed'],
    ['id' => 'awn', 'nom' => 'AWN — offres', 'flux' => 'https://www.awn.com/rss.xml'],
    ['id' => 'animationmagazine', 'nom' => 'Animation Magazine — offres', 'flux' => 'https://www.animationmagazine.net/feed/'],
];

/** Le titre de l'article annonce-t-il des postes ? (et pas une actualité, une critique, un festival). */
function article_de_recrutement(string $titre): bool
{
    if (str_starts_with($titre, 'CLOSED') || preg_match('/\b(closed|pourvu|fermé)\b/i', $titre)) {
        return false;
    }
    return (bool)preg_match('/\b(hiring|is hiring|are hiring|now hiring|job connections|jobs? roundup|recrute|recrutement|on recrute|offres? d.emploi|vacanc(y|ies)|we.re looking for|is looking for|are looking for|join (our|the) team|open positions|call for (artists|animators)|apply now)\b/i', $titre);
}

function flux_metier_brutes(string $xml): array
{
    preg_match_all('#<item\b[^>]*>(.*?)</item>#s', $xml, $items);
    $brutes = [];
    foreach ($items[1] as $it) {
        $titre = html_vers_texte(balise($it, 'title'), 300);
        if (!article_de_recrutement($titre)) {
            continue;
        }
        $desc = html_vers_texte(balise($it, 'content:encoded') !== '' ? balise($it, 'content:encoded') : balise($it, 'description'), 6000);
        $brutes[] = [
            'titre' => $titre, 'lien' => trim(balise($it, 'link')), 'desc' => $desc,
            'entreprise' => preg_match('/^(.{2,60}?)\s+(?:(?:is|are|now)\s+)?hiring\b/i', $titre, $m) ? trim($m[1]) : '',
            'ville' => '', 'pays' => '', 'texteLieu' => mb_substr($titre . ' ' . $desc, 0, 1500, 'UTF-8'), 'distance' => false,
            'pub' => date_vers_iso(balise($it, 'pubDate')), 'fin' => null, 'type' => '',
        ];
    }
    return [count($items[1]), $brutes];
}

function source_flux_metier(array $f): array
{
    $etat = nouvel_etat_source($f['id'], $f['nom'], 'page_publique', 'Articles qui annoncent des postes dans l’animation');
    $r = http_get($f['flux'], 25);
    if ($r['code'] !== 200 || strpos($r['corps'], '<item') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    [$examines, $brutes] = flux_metier_brutes($r['corps']);
    $retenues = retenir_agregateur($brutes, $f['id'], $f['nom'], 'Article qui annonce des postes : ouvre-le pour voir le détail et la candidature.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examines, count($retenues), count($brutes) . ' article(s) de recrutement repéré(s).')];
}

// ─── Sources ouvertes, deuxième vague : Working Nomads, The Muse, Jobindex (Danemark), Coroflot ─

/** Working Nomads : offres à distance (liste publique en JSON). */
function workingnomads_brutes(array $d): array
{
    $brutes = [];
    foreach ($d as $o) {
        if (!is_array($o)) {
            continue;
        }
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['title'] ?? ''), 300), 'lien' => (string)($o['url'] ?? ''),
            'desc' => html_vers_texte((string)($o['description'] ?? '') . ' ' . (string)($o['tags'] ?? '') . ' ' . (string)($o['category_name'] ?? ''), 6000),
            'entreprise' => (string)($o['company_name'] ?? ''),
            'ville' => '', 'pays' => '', 'texteLieu' => 'remote, ' . (string)($o['location'] ?? ''), 'distance' => true,
            'pub' => date_souple($o['pub_date'] ?? ''), 'fin' => null, 'type' => '',
        ];
    }
    return $brutes;
}

function source_workingnomads(): array
{
    $id = 'workingnomads';
    $nom = 'Working Nomads — offres à distance';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres à distance, dont design et animation');
    $r = http_get('https://www.workingnomads.com/api/exposed_jobs/', 25);
    $d = $r['code'] === 200 ? json_decode($r['corps'], true) : null;
    if (!is_array($d)) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $brutes = workingnomads_brutes($d);
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Working Nomads de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

/** The Muse : grandes entreprises, catégories design et arts. */
function themuse_brutes(array $d): array
{
    $brutes = [];
    foreach ((is_array($d['results'] ?? null) ? $d['results'] : []) as $o) {
        if (!is_array($o)) {
            continue;
        }
        $lieux = [];
        foreach (($o['locations'] ?? []) as $l) {
            $lieux[] = (string)($l['name'] ?? '');
        }
        $texteLieu = implode(', ', $lieux);
        $brutes[] = [
            'titre' => html_vers_texte((string)($o['name'] ?? ''), 300), 'lien' => (string)($o['refs']['landing_page'] ?? ''),
            'desc' => html_vers_texte((string)($o['contents'] ?? ''), 6000),
            'entreprise' => (string)($o['company']['name'] ?? ''),
            'ville' => ville_affichee($lieux[0] ?? ''), 'pays' => '', 'texteLieu' => $texteLieu, 'distance' => (bool)preg_match('/remote|flexible/i', $texteLieu),
            'pub' => date_souple($o['publication_date'] ?? ''), 'fin' => null, 'type' => (string)($o['type'] ?? ''),
        ];
    }
    return $brutes;
}

function source_themuse(): array
{
    $id = 'themuse';
    $nom = 'The Muse — offres';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres design et arts des grandes entreprises');
    $urls = [];
    foreach (['Design and UX', 'Arts', 'Creative & Design'] as $cat) {
        foreach ([1, 2] as $page) {
            $urls[] = 'https://www.themuse.com/api/public/jobs?' . http_build_query(['category' => $cat, 'page' => $page]);
        }
    }
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (is_array($d) && is_array($d['results'] ?? null)) {
            $lues++;
            array_push($brutes, ...themuse_brutes($d));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' page(s) lue(s).')];
}

/** Flux RSS dont le titre vaut « Poste, Employeur » (Jobindex) ou « Employeur is seeking a Poste » (Coroflot). */
function flux_offres_brutes(string $xml, string $pays): array
{
    preg_match_all('#<item\b[^>]*>(.*?)</item>#s', $xml, $items);
    $brutes = [];
    foreach ($items[1] as $it) {
        $brut = html_vers_texte(balise($it, 'title'), 300);
        $desc = html_vers_texte(balise($it, 'description'), 4000);
        $entreprise = '';
        $titre = $brut;
        $lieu = '';
        if (preg_match('/^(.{2,80}?) is seeking (?:an? )?(.+)$/u', $brut, $m)) {
            [$entreprise, $titre, $lieu] = [trim($m[1]), trim($m[2]), $desc];
        } elseif (preg_match('/^(.+),\s*([^,]{2,80})$/u', $brut, $m)) {
            [$titre, $entreprise] = [trim($m[1]), trim($m[2])];
        }
        $brutes[] = [
            'titre' => $titre, 'lien' => trim(balise($it, 'link')), 'desc' => $desc,
            'entreprise' => $entreprise === 'Confidential' ? '' : $entreprise,
            'ville' => '', 'pays' => $pays, 'texteLieu' => $lieu !== '' ? $lieu : mb_substr($desc, 0, 300, 'UTF-8'), 'distance' => false,
            'pub' => date_vers_iso(balise($it, 'pubDate')), 'fin' => null, 'type' => '',
        ];
    }
    return $brutes;
}

const JOBINDEX_RECHERCHES = ['animation', 'animator', '2D animator', 'Toon Boom', 'storyboard', 'motion designer', 'tegnefilm', 'illustrator'];

function source_jobindex(): array
{
    $id = 'jobindex';
    $nom = 'Jobindex — annonces au Danemark';
    $etat = nouvel_etat_source($id, $nom, 'page_publique', 'Premier site d’emploi danois');
    $urls = [];
    foreach (JOBINDEX_RECHERCHES as $m) {
        $urls[] = 'https://www.jobindex.dk/jobsoegning.rss?' . http_build_query(['q' => $m]);
    }
    $pages = http_multi($urls, 3, 25);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        if ($r !== null && $r['code'] === 200 && str_contains($r['corps'], '<rss')) {
            $lues++;
            array_push($brutes, ...flux_offres_brutes($r['corps'], 'DK'));
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Jobindex de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s) sur ' . count(JOBINDEX_RECHERCHES) . '.')];
}

function source_coroflot(): array
{
    $id = 'coroflot';
    $nom = 'Coroflot — offres design';
    $etat = nouvel_etat_source($id, $nom, 'page_publique', 'Offres de design, d’illustration et d’animation');
    $r = http_get('https://www.coroflot.com/jobs/rss', 25);
    if ($r['code'] !== 200 || !str_contains($r['corps'], '<item')) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $brutes = flux_offres_brutes($r['corps'], '');
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Coroflot de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

// ─── Sites des studios eux-mêmes : flux de leur rubrique carrières, ou fiches de poste au format standard ─
/** Une ligne = un studio. 'flux' : chaque article de la rubrique carrières est un poste ; 'page' : fiches JobPosting dans la page. */
const PAGES_STUDIOS = [
    ['id'=>'fortiche', 'nom'=>'Fortiche — recrutement', 'entreprise'=>'Fortiche', 'pays'=>'FR', 'flux'=>'https://forticheprod.com/job-offers/feed/'],
    ['id' => 'aproductions', 'nom' => 'A Productions — recrutement', 'entreprise' => 'A Productions', 'pays' => 'GB', 'flux' => 'https://aproductions.co.uk/careers/feed/'],
    ['id' => 'platige', 'nom' => 'Platige Image — recrutement', 'entreprise' => 'Platige Image', 'pays' => 'PL', 'flux' => 'https://platige.com/careers/feed/'],
    ['id' => 'studio100', 'nom' => 'Studio 100 — recrutement', 'entreprise' => 'Studio 100', 'pays' => 'BE', 'page' => 'https://studio100.com/be-nl/werken-bij-studio-100/vacatures'],
];

/** Toutes les fiches JobPosting d'une page (une page carrières en contient souvent plusieurs). */
function tous_job_postings(string $html): array
{
    $trouvees = [];
    if (!preg_match_all('#<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>#is', $html, $m)) {
        return [];
    }
    foreach ($m[1] as $brut) {
        $j = json_decode((string)preg_replace('/[\x00-\x1F]+/', ' ', $brut), true);
        if (!is_array($j)) {
            continue;
        }
        $pile = [$j];
        while ($pile !== []) {
            $x = array_pop($pile);
            if (!is_array($x)) {
                continue;
            }
            $t = $x['@type'] ?? null;
            if ($t === 'JobPosting' || (is_array($t) && in_array('JobPosting', $t, true))) {
                $trouvees[] = $x;
                continue;
            }
            foreach ($x as $v) {
                if (is_array($v)) {
                    $pile[] = $v;
                }
            }
        }
    }
    return $trouvees;
}

function jobposting_brute(array $ld, string $urlPage, string $entreprise, string $pays): array
{
    $lieu = premier($ld['jobLocation'] ?? []);
    $adr = is_array($lieu) ? ($lieu['address'] ?? []) : [];
    $ville = is_array($adr) ? (string)($adr['addressLocality'] ?? '') : '';
    $p = is_array($adr) ? ($adr['addressCountry'] ?? '') : '';
    $org = $ld['hiringOrganization'] ?? [];
    $url = trim((string)($ld['url'] ?? ''));
    return [
        'titre' => html_vers_texte((string)($ld['title'] ?? ''), 300),
        // Sans adresse propre, toutes les fiches partagent celle de la page : on les distingue par une ancre.
        'lien' => preg_match('#^https://#', $url) ? $url : $urlPage . '#poste-' . substr(md5((string)($ld['title'] ?? '')), 0, 8),
        'desc' => html_vers_texte((string)($ld['description'] ?? ''), 6000),
        'entreprise' => is_array($org) && !empty($org['name']) ? (string)$org['name'] : $entreprise,
        'ville' => $ville, 'pays' => is_array($p) ? (string)($p['name'] ?? $pays) : ((string)$p !== '' ? (string)$p : $pays),
        'texteLieu' => $ville, 'distance' => stripos((string)($ld['jobLocationType'] ?? ''), 'TELECOMMUTE') !== false,
        'pub' => date_vers_iso((string)($ld['datePosted'] ?? '')), 'fin' => date_vers_iso((string)($ld['validThrough'] ?? '')), 'type' => '',
        'salaire' => salaire_jsonld($ld['baseSalary'] ?? null, 'fiche de l’annonce'),
    ];
}

function source_page_studio(array $s): array
{
    $etat = nouvel_etat_source($s['id'], $s['nom'], 'page_publique', 'Postes publiés sur le site de ' . $s['entreprise']);
    $u = (string)($s['flux'] ?? $s['page']);
    $r = http_get($u, 25);
    if ($r['code'] !== 200) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'page indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $brutes = [];
    if (isset($s['flux'])) {
        preg_match_all('#<item\b[^>]*>(.*?)</item>#s', $r['corps'], $items);
        foreach ($items[1] as $it) {
            $titre = html_vers_texte(balise($it, 'title'), 300);
            $desc = html_vers_texte(balise($it, 'content:encoded') !== '' ? balise($it, 'content:encoded') : balise($it, 'description'), 6000);
            $brutes[] = ['titre' => $titre, 'lien' => trim(balise($it, 'link')), 'desc' => $titre . ' ' . $desc, 'entreprise' => $s['entreprise'],
                'ville' => '', 'pays' => $s['pays'], 'texteLieu' => mb_substr($desc, 0, 600, 'UTF-8'), 'distance' => false,
                'pub' => date_vers_iso(balise($it, 'pubDate')), 'fin' => null, 'type' => ''];
        }
    } else {
        foreach (tous_job_postings($r['corps']) as $ld) {
            $brutes[] = jobposting_brute($ld, $u, $s['entreprise'], $s['pays']);
        }
    }
    $retenues = retenir_agregateur($brutes, $s['id'], $s['nom'], 'Candidature sur le site du studio.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

// ─── Source : le robot des comptes de Joanna (sur son ordinateur, comptes connectés à la main) ─
/** Sites acceptés, et le domaine que doivent avoir leurs liens. */
const SITES_ROBOT = [
    'hellowork' => ['HelloWork', 'hellowork.com'], 'wttj' => ['Welcome to the Jungle', 'welcometothejungle.com'], 'apec' => ['Apec', 'apec.fr'],
    'cadremploi' => ['Cadremploi', 'cadremploi.fr'], 'meteojob' => ['Meteojob', 'meteojob.com'], 'jooble' => ['Jooble', 'jooble.org'],
    'monster' => ['Monster', 'monster.fr'], 'profilculture' => ['Profilculture', 'profilculture.com'], 'indeed' => ['Indeed', 'indeed.com'],
    'linkedin' => ['LinkedIn', 'linkedin.com'], 'glassdoor' => ['Glassdoor', 'glassdoor.fr'], 'malt' => ['Malt', 'malt.fr'],
    'jobteaser' => ['JobTeaser', 'jobteaser.com'], 'francetravail' => ['France Travail', 'francetravail.fr'],
];

/** Le lien est-il bien sur le site annoncé (hellowork.com, fr.indeed.com, indeed.fr, linkedin.com…) ? */
function lien_du_site(string $lien, string $domaine): bool
{
    $hote = strtolower((string)parse_url($lien, PHP_URL_HOST));
    $base = explode('.', $domaine)[0];
    foreach (array_unique([$domaine, $base . '.com', $base . '.fr', $base . '.org', $base . '.be', $base . '.ch', $base . '.de', $base . '.es', $base . '.it', $base . '.nl', $base . '.lu', $base . '.co.uk']) as $d) {
        if ($hote === $d || str_ends_with($hote, '.' . $d)) {
            return true;
        }
    }
    return false;
}

/** Reçoit un lot d'annonces du robot : POST ?a=importer, Authorization: Bearer <jeton>, {site, annonces[]} ou {site, arret}. */
function importer_robot(): void
{
    global $COMPTES, $JETON_ROBOT;
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        sortir(['ok' => false, 'err' => 'methode'], 405);
    }
    $jeton = trim((string)@file_get_contents($JETON_ROBOT));
    $recu = preg_replace('/^Bearer\s+/i', '', (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? ''));
    if (strlen($jeton) < 32 || !hash_equals($jeton, trim((string)$recu))) {
        sortir(['ok' => false, 'err' => 'jeton'], 403);
    }
    $corps = (string)file_get_contents('php://input', false, null, 0, 2 * 1024 * 1024 + 1);
    $p = strlen($corps) <= 2 * 1024 * 1024 ? json_decode($corps, true) : null;
    $site = is_array($p) ? (string)($p['site'] ?? '') : '';
    if (!isset(SITES_ROBOT[$site])) {
        sortir(['ok' => false, 'err' => 'site'], 400);
    }
    $memo = lire_json($COMPTES, []);
    $memo = is_array($memo) ? $memo : [];
    $entree = is_array($memo[$site] ?? null) ? $memo[$site] : ['annonces' => []];
    if (time() - (int)strtotime((string)($entree['maj'] ?? '1970-01-01')) < 120 && ($entree['envois'] ?? 0) >= 20) {
        sortir(['ok' => false, 'err' => 'trop'], 429);
    }
    $entree['envois'] = time() - (int)strtotime((string)($entree['maj'] ?? '1970-01-01')) < 3600 ? (int)($entree['envois'] ?? 0) + 1 : 1;
    $entree['maj'] = gmdate('c');
    if (!empty($p['arret'])) {
        $entree['arret'] = couper((string)$p['arret'], 60);
        $memo[$site] = $entree;
        ecrire_json($COMPTES, $memo);
        @chmod($COMPTES, 0600);
        sortir(['ok' => true, 'recues' => 0, 'gardees' => count($entree['annonces'])]);
    }
    $entree['arret'] = '';
    $domaine = SITES_ROBOT[$site][1];
    $parLien = [];
    foreach ($entree['annonces'] as $a) {
        if (is_array($a) && time() - (int)strtotime((string)($a['vu'] ?? '1970-01-01')) < 30 * 86400) {
            $parLien[$a['lien']] = $a;
        }
    }
    $recues = 0;
    foreach (array_slice(is_array($p['annonces'] ?? null) ? $p['annonces'] : [], 0, 500) as $x) {
        if (!is_array($x)) {
            continue;
        }
        $lien = trim((string)($x['lien'] ?? ''));
        if (!preg_match('#^https://#', $lien) || !lien_du_site($lien, $domaine)) {
            continue;
        }
        $recues++;
        $parLien[$lien] = [
            'titre' => couper(trim((string)($x['titre'] ?? '')), 200), 'lien' => couper($lien, 500),
            'desc' => couper(trim((string)($x['desc'] ?? '')), 6000), 'entreprise' => couper(trim((string)($x['entreprise'] ?? '')), 120),
            'ville' => couper(trim((string)($x['ville'] ?? '')), 80), 'pays' => preg_match('/^[A-Z]{2}$/', (string)($x['pays'] ?? '')) ? $x['pays'] : '',
            'texteLieu' => couper(trim((string)($x['texteLieu'] ?? '')), 200), 'distance' => !empty($x['distance']),
            'pub' => date_souple($x['pub'] ?? '') ?? gmdate('Y-m-d'), 'fin' => date_souple($x['fin'] ?? ''), 'type' => couper((string)($x['type'] ?? ''), 60),
            'vu' => gmdate('c'),
        ];
    }
    $entree['annonces'] = array_slice(array_values($parLien), -800);
    $memo[$site] = $entree;
    ecrire_json($COMPTES, $memo);
    @chmod($COMPTES, 0600);
    sortir(['ok' => true, 'recues' => $recues, 'gardees' => count($entree['annonces'])]);
}

/** Les annonces envoyées par le robot, triées comme celles des autres sites (métier, Europe, date). */
function source_comptes(): array
{
    global $COMPTES;
    $memo = lire_json($COMPTES, []);
    $offres = [];
    $etats = [];
    foreach ((is_array($memo) ? $memo : []) as $site => $e) {
        if (!isset(SITES_ROBOT[$site]) || !is_array($e)) {
            continue;
        }
        $nom = SITES_ROBOT[$site][0] . ' — ton compte';
        $etat = nouvel_etat_source('compte-' . $site, $nom, 'compte', 'Annonces vues depuis ton compte ' . SITES_ROBOT[$site][0] . ' (robot de ton ordinateur)');
        $brutes = array_values(array_filter(is_array($e['annonces'] ?? null) ? $e['annonces'] : [], 'is_array'));
        $retenues = retenir_agregateur($brutes, 'compte-' . $site, $nom, 'Candidature sur la page de l’annonce, depuis ton compte.');
        $etat = etat_ok($etat, count($brutes), count($retenues), !empty($e['arret']) ? 'Dernier passage arrêté : ' . $e['arret'] . '.' : '');
        $etats[] = $etat;
        foreach ($retenues as $o) {
            $offres[] = $o;
        }
    }
    $etat = nouvel_etat_source('comptes', 'Tes comptes (robot)', 'compte', 'Annonces vues depuis tes comptes connectés');
    if (!$etats) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Le robot de ton ordinateur n’a encore rien envoyé (chambre, tiroir Mes comptes emploi).';
        return ['offres' => [], 'etat' => $etat];
    }
    return ['offres' => $offres, 'etat' => etat_ok($etat, count($offres), count($offres), count($etats) . ' compte(s).'), 'etats_extra' => $etats];
}

function source_himalayas(): array
{
    $id = 'himalayas';
    $nom = 'Himalayas — offres à distance';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres à distance ouvertes au monde entier ou à l’Europe');
    $urls = [];
    foreach (HIMALAYAS_RECHERCHES as $q => $n) {
        for ($p = 1; $p <= $n; $p++) {
            $urls[] = 'https://himalayas.app/jobs/api/search?q=' . rawurlencode($q) . ($p > 1 ? '&page=' . $p : '');
        }
    }
    $pages = http_multi($urls, 6, 20);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['jobs'] ?? null)) {
            continue;
        }
        $lues++;
        foreach ($d['jobs'] as $o) {
            if (!is_array($o)) {
                continue;
            }
            $lien = (string)($o['guid'] ?? '');
            if (!preg_match('#^https://himalayas\.app/#', $lien)) {
                $lien = (string)preg_replace('/[?&]utm_source=api$/', '', (string)($o['applicationLink'] ?? ''));
            }
            $pays = array_values(array_filter(array_map('strval', (array)($o['locationRestrictions'] ?? []))));
            $brutes[] = [
                'titre' => (string)($o['title'] ?? ''), 'lien' => $lien,
                'desc' => html_vers_texte((string)($o['description'] ?? $o['excerpt'] ?? ''), 6000),
                'entreprise' => (string)($o['companyName'] ?? ''),
                'ville' => '', 'pays' => '', 'texteLieu' => count($pays) === 0 ? 'remote worldwide' : 'remote, ' . implode(', ', $pays), 'distance' => true,
                'pub' => date_souple($o['pubDate'] ?? ''), 'fin' => date_souple($o['expiryDate'] ?? ''),
                'type' => (string)($o['employmentType'] ?? ''),
                // Himalayas publie la fourchette de l'employeur (minSalary, maxSalary, currency, salaryPeriod).
                'salaire' => salaire_champ($o['minSalary'] ?? null, $o['maxSalary'] ?? null, (string)($o['currency'] ?? $o['salaryCurrency'] ?? ''), periode_salaire((string)($o['salaryPeriod'] ?? '')), 'Himalayas'),
            ];
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Himalayas de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s).')];
}

function source_jobicy(): array
{
    $id = 'jobicy';
    $nom = 'Jobicy — offres à distance';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres à distance en design et multimédia');
    $urls = [
        'https://jobicy.com/api/v2/remote-jobs?count=100&industry=design-multimedia',
        'https://jobicy.com/api/v2/remote-jobs?count=50&tag=animation',
        'https://jobicy.com/api/v2/remote-jobs?count=50&tag=illustration',
    ];
    $pages = http_multi($urls, 3, 20);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['jobs'] ?? null)) {
            continue;
        }
        $lues++;
        foreach ($d['jobs'] as $o) {
            if (!is_array($o)) {
                continue;
            }
            $brutes[] = [
                'titre' => html_entity_decode((string)($o['jobTitle'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'), 'lien' => (string)($o['url'] ?? ''),
                'desc' => html_vers_texte((string)($o['jobDescription'] ?? $o['jobExcerpt'] ?? ''), 6000),
                'entreprise' => html_entity_decode((string)($o['companyName'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'),
                'ville' => '', 'pays' => '', 'texteLieu' => 'remote, ' . (string)($o['jobGeo'] ?? ''), 'distance' => true,
                'pub' => date_souple($o['pubDate'] ?? ''), 'fin' => null,
                'type' => implode(' ', array_map('strval', (array)($o['jobType'] ?? []))),
            ];
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Jobicy de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

function source_remoteok(): array
{
    $id = 'remoteok';
    $nom = 'Remote OK — offres à distance';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres à distance en animation et illustration');
    $urls = ['https://remoteok.com/api?tag=animation', 'https://remoteok.com/api?tag=illustration', 'https://remoteok.com/api?tag=motion'];
    $pages = http_multi($urls, 3, 20);
    $brutes = [];
    $lues = 0;
    foreach ($urls as $u) {
        $r = $pages[$u] ?? null;
        $d = ($r !== null && $r['code'] === 200) ? json_decode($r['corps'], true) : null;
        if (!is_array($d)) {
            continue;
        }
        $lues++;
        foreach ($d as $o) {
            if (!is_array($o) || empty($o['position'])) {
                continue;                                    // le premier élément est la notice légale
            }
            $brutes[] = [
                'titre' => html_entity_decode((string)$o['position'], ENT_QUOTES | ENT_HTML5, 'UTF-8'), 'lien' => (string)($o['url'] ?? ''),
                'desc' => html_vers_texte((string)($o['description'] ?? ''), 6000),
                'entreprise' => html_entity_decode((string)($o['company'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'),
                'ville' => '', 'pays' => '', 'texteLieu' => 'remote, ' . ((string)($o['location'] ?? '') !== '' ? (string)$o['location'] : 'worldwide'), 'distance' => true,
                'pub' => date_souple($o['date'] ?? $o['epoch'] ?? ''), 'fin' => null, 'type' => '',
            ];
        }
    }
    if ($lues === 0) {
        $r = $pages[$urls[0]] ?? ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'liste indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la page Remote OK de l’annonce.');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues))];
}

/** EURES : recherches dans le métier « graphistes et designers multimédia » (ISCO 2166) et « artistes plasticiens » (ISCO 2651). */
const EURES_RECHERCHES = [
    ['C2166', 'animation'], ['C2166', 'animator'], ['C2166', 'animateur'], ['C2166', '2D'], ['C2166', 'motion'],
    ['C2166', 'storyboard'], ['C2166', 'illustrator'], ['C2166', 'illustrateur'], ['C2166', 'mapping'], ['C2651', 'animation'],
    ['C2166', 'toon boom'], ['C2166', 'layout'], ['C2166', 'character design'], ['C2166', 'trickfilm'],
];

function source_eures(): array
{
    $id = 'eures';
    $nom = 'EURES — portail européen de l’emploi';
    $etat = nouvel_etat_source($id, $nom, 'api', 'Offres des services publics de l’emploi d’Europe (France Travail compris)');
    $corps = [];
    foreach (EURES_RECHERCHES as $i => [$isco, $mot]) {
        $corps[$i] = [
            'resultsPerPage' => 50, 'page' => 1, 'sortSearch' => 'MOST_RECENT', 'publicationPeriod' => 'LAST_MONTH',
            'keywords' => [['keyword' => $mot, 'specificSearchCode' => 'EVERYWHERE']],
            'occupationUris' => ['http://data.europa.eu/esco/isco/' . $isco], 'skillUris' => [], 'requiredExperienceCodes' => [],
            'positionScheduleCodes' => [], 'sectorCodes' => [], 'educationAndQualificationLevelCodes' => [], 'positionOfferingCodes' => [],
            'locationCodes' => [], 'euresFlagCodes' => [], 'otherBenefitsCodes' => [], 'requiredLanguages' => [], 'minNumberPost' => null,
            'sessionId' => 'kami-veille',
        ];
    }
    $reponses = http_multi_post_json('https://europa.eu/eures/api/jv-searchengine/public/jv-search/search', $corps, 4, 25);
    $brutes = [];
    $lues = 0;
    foreach ($reponses as $r) {
        $d = $r['code'] === 200 ? json_decode($r['corps'], true) : null;
        if (!is_array($d) || !is_array($d['jvs'] ?? null)) {
            continue;
        }
        $lues++;
        foreach ($d['jvs'] as $o) {
            $num = is_array($o) ? (string)($o['id'] ?? '') : '';
            if (!preg_match('/^[A-Za-z0-9+\/=_-]{8,120}$/', $num)) {
                continue;
            }
            $pays = array_keys(is_array($o['locationMap'] ?? null) ? $o['locationMap'] : []);
            $brutes[] = [
                'titre' => (string)($o['title'] ?? ''), 'lien' => 'https://europa.eu/eures/portal/jv-se/jv-details/' . rawurlencode($num) . '?lang=fr',
                'desc' => html_vers_texte((string)($o['description'] ?? ''), 6000),
                'entreprise' => (string)($o['employer']['name'] ?? ''),
                'ville' => '', 'pays' => (string)($pays[0] ?? ''), 'texteLieu' => implode(', ', $pays), 'distance' => false,
                'pub' => date_souple($o['creationDate'] ?? ''), 'fin' => null,
                'type' => (string)($o['positionOfferingCode'] ?? ''),
            ];
        }
    }
    if ($lues === 0) {
        $r = reset($reponses) ?: ['code' => 0, 'erreur' => ''];
        return ['offres' => [], 'etat' => etat_erreur($etat, 'recherche indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    $retenues = retenir_agregateur($brutes, $id, $nom, 'Candidature via la fiche EURES de l’annonce (coordonnées de l’employeur sur la fiche).');
    return ['offres' => $retenues, 'etat' => etat_ok($etat, count($brutes), count($retenues), $lues . ' recherche(s) lue(s).')];
}

// ─── Source : alertes e-mail (vos comptes Indeed, LinkedIn, HelloWork, Welcome to the Jungle…) ─
// Les alertes emploi arrivent dans la boîte alertes@kamicastle.art (directement, ou transférées par Gmail).
// On y lit seulement les liens d'offres. Rien d'autre de l'e-mail n'est gardé ni publié.

const BOITE_ALERTES      = 'mail/kamicastle.art/alertes';       // dans le dossier personnel du compte
const ALERTES_JOURS      = 45;                                    // une annonce reçue par alerte reste au plus 45 jours
const ALERTES_MAX_MAILS  = 60;                                    // e-mails nouveaux lus par relecture
const ALERTES_MAX_PAGES  = 30;                                    // fiches d'annonces ouvertes par relecture
const ALERTES_MAX_REDIR  = 25;                                    // liens de suivi déroulés par relecture

/** Les plateformes reconnues : domaines d'expéditeur et forme des liens d'offres. */
const PLATEFORMES_ALERTES = [
    'indeed'        => ['nom' => 'Indeed',                'domaines' => ['indeed.com', 'indeed.fr', 'indeedemail.com']],
    'linkedin'      => ['nom' => 'LinkedIn',              'domaines' => ['linkedin.com']],
    'hellowork'     => ['nom' => 'HelloWork',             'domaines' => ['hellowork.com', 'hellowork.net', 'regionsjob.com']],
    'wttj'          => ['nom' => 'Welcome to the Jungle', 'domaines' => ['welcometothejungle.com', 'wttj.co', 'welcomekit.co']],
    'cadremploi'    => ['nom' => 'Cadremploi',            'domaines' => ['cadremploi.fr']],
    'francetravail' => ['nom' => 'France Travail',        'domaines' => ['francetravail.fr', 'pole-emploi.fr', 'francetravail.org']],
    'apec'          => ['nom' => 'Apec',                  'domaines' => ['apec.fr']],
    'meteojob'      => ['nom' => 'Meteojob',              'domaines' => ['meteojob.com']],
    'jobteaser'     => ['nom' => 'JobTeaser',             'domaines' => ['jobteaser.com']],
    'glassdoor'     => ['nom' => 'Glassdoor',             'domaines' => ['glassdoor.com', 'glassdoor.fr']],
    'jooble'        => ['nom' => 'Jooble',                'domaines' => ['jooble.org']],
    'monster'       => ['nom' => 'Monster',               'domaines' => ['monster.fr', 'monster.com']],
    'profilculture' => ['nom' => 'Profilculture',         'domaines' => ['profilculture.com']],
    'artstation'    => ['nom' => 'ArtStation',            'domaines' => ['artstation.com']],
    'malt'          => ['nom' => 'Malt',                  'domaines' => ['malt.fr', 'malt.com']],
];

/** Plateformes dont la veille n'ouvre jamais les pages (leurs conditions interdisent les robots).
 *  Leurs annonces viennent seulement du texte de l'alerte reçue par e-mail. */
const ALERTES_SANS_VISITE = ['linkedin', 'indeed', 'glassdoor'];

/** Vrai si la veille ne doit pas visiter ce lien : plateforme interdite, ou adresse sur un de ses domaines. */
function sans_visite(string $plateforme, string $url): bool
{
    if (in_array($plateforme, ALERTES_SANS_VISITE, true)) {
        return true;
    }
    $hote = strtolower((string)parse_url($url, PHP_URL_HOST));
    foreach (ALERTES_SANS_VISITE as $id) {
        foreach (PLATEFORMES_ALERTES[$id]['domaines'] ?? [] as $d) {
            if ($hote === $d || substr($hote, -strlen($d) - 1) === '.' . $d) {
                return true;
            }
        }
    }
    return false;
}

/** Lien canonique d'une offre si l'URL (même cachée dans un lien de suivi) en désigne une. Sinon null. */
function lien_offre_canonique(string $url): ?array
{
    $essais = [$url];
    $u = $url;
    for ($i = 0; $i < 3; $i++) {
        $u = rawurldecode($u);
        $essais[] = $u;
    }
    foreach ($essais as $e) {
        $e = html_entity_decode($e, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        if (preg_match('#indeed\.[a-z.]+/[^\s"\'<>]*?[?&]jk=([0-9a-f]{16})#i', $e, $m)) {
            return ['indeed', 'https://fr.indeed.com/viewjob?jk=' . strtolower($m[1])];
        }
        if (preg_match('#linkedin\.com/(?:comm/)?jobs/view/(?:[^/?\s"]*?-)?(\d{6,})#i', $e, $m)) {
            return ['linkedin', 'https://www.linkedin.com/jobs/view/' . $m[1] . '/'];
        }
        if (preg_match('#hellowork\.com/fr-fr/emplois/(\d+)\.html#i', $e, $m)) {
            return ['hellowork', 'https://www.hellowork.com/fr-fr/emplois/' . $m[1] . '.html'];
        }
        if (preg_match('#welcometothejungle\.com/([a-z]{2})/companies/([^/?\#\s"]+)/jobs/([^/?\#\s"]+)#i', $e, $m)) {
            return ['wttj', 'https://www.welcometothejungle.com/' . strtolower($m[1]) . '/companies/' . $m[2] . '/jobs/' . $m[3]];
        }
        if (preg_match('#cadremploi\.fr/emploi/detail_offre\?(?:[^\s"]*&)?offreId=(\d+)#i', $e, $m)) {
            return ['cadremploi', 'https://www.cadremploi.fr/emploi/detail_offre?offreId=' . $m[1]];
        }
        if (preg_match('#candidat\.(?:francetravail|pole-emploi)\.fr/offres/recherche/detail/([0-9A-Z]{5,})#i', $e, $m)) {
            return ['francetravail', 'https://candidat.francetravail.fr/offres/recherche/detail/' . strtoupper($m[1])];
        }
        if (preg_match('#apec\.fr/[^\s"]*?detail-offre/([0-9A-Z]{5,})#i', $e, $m)) {
            return ['apec', 'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/' . strtoupper($m[1])];
        }
        if (preg_match('#(https://www\.meteojob\.com/[^\s"?\#]*offre-d-emploi-[^\s"?\#]+)#i', $e, $m)) {
            return ['meteojob', $m[1]];
        }
        if (preg_match('#(https://www\.jobteaser\.com/[a-z]{2}/job-offers/[0-9a-f-]{8,}[^\s"?\#]*)#i', $e, $m)) {
            return ['jobteaser', $m[1]];
        }
        if (preg_match('#glassdoor\.[a-z.]+/[^\s"]*?(?:jobListingId|jl)=(\d{6,})#i', $e, $m)) {
            return ['glassdoor', 'https://www.glassdoor.fr/job-listing/?jl=' . $m[1]];
        }
        if (preg_match('#jooble\.org/(?:desc|away)/(-?\d{6,})#i', $e, $m)) {
            return ['jooble', 'https://fr.jooble.org/desc/' . $m[1]];
        }
        if (preg_match('#(https://www\.profilculture\.com/annonce/[^\s"?\#]+)#i', $e, $m)) {
            return ['profilculture', $m[1]];
        }
        if (preg_match('#(https://www\.artstation\.com/jobs/[A-Za-z0-9]{3,})#', $e, $m)) {
            return ['artstation', $m[1]];
        }
    }
    return null;
}

/** Plateforme d'un e-mail d'après son expéditeur (ou d'après l'expéditeur d'origine d'un transfert). */
function plateforme_expediteur(string $de): ?string
{
    $de = strtolower($de);
    foreach (PLATEFORMES_ALERTES as $id => $p) {
        foreach ($p['domaines'] as $d) {
            if (preg_match('/[@.]' . preg_quote($d, '/') . '\b/', $de)) {
                return $id;
            }
        }
    }
    return null;
}

// ── Lecture des e-mails (format MIME, sans extension PHP particulière) ───────
function mime_decoder_entete(string $v): string
{
    if (function_exists('iconv_mime_decode')) {
        $d = @iconv_mime_decode($v, ICONV_MIME_DECODE_CONTINUE_ON_ERROR, 'UTF-8');
        if (is_string($d) && $d !== '') {
            return $d;
        }
    }
    return function_exists('mb_decode_mimeheader') ? (string)@mb_decode_mimeheader($v) : $v;
}

/** Sépare en-têtes et corps. En-têtes en minuscules ; valeurs décodées. */
function mime_separer(string $brut): array
{
    $pos = strpos($brut, "\r\n\r\n");
    $sep = 4;
    if ($pos === false || (($p2 = strpos($brut, "\n\n")) !== false && $p2 < $pos)) {
        $pos = strpos($brut, "\n\n");
        $sep = 2;
    }
    if ($pos === false) {
        return [[], $brut];
    }
    $tete = (string)preg_replace("/\r?\n[ \t]+/", ' ', substr($brut, 0, $pos));
    $corps = substr($brut, $pos + $sep);
    $h = [];
    foreach (preg_split("/\r?\n/", $tete) as $ligne) {
        if (preg_match('/^([A-Za-z0-9-]+):\s*(.*)$/', $ligne, $m)) {
            $k = strtolower($m[1]);
            if (!isset($h[$k])) {
                $h[$k] = $m[2];
            }
        }
    }
    return [$h, $corps];
}

function mime_param(string $valeur, string $nom): string
{
    if (preg_match('/' . preg_quote($nom, '/') . '\s*=\s*"([^"]*)"/i', $valeur, $m) || preg_match('/' . preg_quote($nom, '/') . '\s*=\s*([^;\s]+)/i', $valeur, $m)) {
        return $m[1];
    }
    return '';
}

/** Toutes les parties texte d'un e-mail : liste de ['type' => 'text/html'|'text/plain', 'texte' => UTF-8]. */
function mime_parties(string $brut, int $profondeur = 0): array
{
    if ($profondeur > 6) {
        return [];
    }
    [$h, $corps] = mime_separer($brut);
    $ct = strtolower($h['content-type'] ?? 'text/plain');
    $type = trim(explode(';', $ct)[0]);
    if (strpos($type, 'multipart/') === 0) {
        $b = mime_param($h['content-type'] ?? '', 'boundary');
        if ($b === '') {
            return [];
        }
        $morceaux = explode('--' . $b, $corps);
        array_shift($morceaux);
        $res = [];
        foreach ($morceaux as $m) {
            if (strpos($m, '--') === 0) {
                break;
            }
            $res = array_merge($res, mime_parties(ltrim($m, "\r\n"), $profondeur + 1));
        }
        return $res;
    }
    if ($type === 'message/rfc822') {
        return mime_parties($corps, $profondeur + 1);
    }
    if ($type !== 'text/html' && $type !== 'text/plain') {
        return [];
    }
    $cte = strtolower(trim($h['content-transfer-encoding'] ?? ''));
    if ($cte === 'base64') {
        $corps = (string)base64_decode((string)preg_replace('/\s+/', '', $corps), false);
    } elseif ($cte === 'quoted-printable') {
        $corps = quoted_printable_decode($corps);
    }
    $cs = strtolower(mime_param($h['content-type'] ?? '', 'charset'));
    if ($cs !== '' && $cs !== 'utf-8' && $cs !== 'us-ascii') {
        $conv = @mb_convert_encoding($corps, 'UTF-8', $cs);
        if (is_string($conv)) {
            $corps = $conv;
        }
    }
    return [['type' => $type, 'texte' => $corps]];
}

/** Lit un fichier e-mail : expéditeur, sujet, date, html, texte. */
function lire_email(string $chemin): ?array
{
    $brut = @file_get_contents($chemin, false, null, 0, 4000000);
    if (!is_string($brut) || $brut === '') {
        return null;
    }
    [$h] = mime_separer($brut);
    $html = '';
    $texte = '';
    foreach (mime_parties($brut) as $p) {
        if ($p['type'] === 'text/html' && strlen($p['texte']) > strlen($html)) {
            $html = $p['texte'];
        } elseif ($p['type'] === 'text/plain' && strlen($p['texte']) > strlen($texte)) {
            $texte = $p['texte'];
        }
    }
    $de = mime_decoder_entete($h['from'] ?? '');
    // Transfert Gmail : l'expéditeur d'origine reste dans « From » ; d'autres renvois le mettent ailleurs.
    $origine = mime_decoder_entete(($h['x-original-from'] ?? '') . ' ' . ($h['x-forwarded-for'] ?? '') . ' ' . ($h['reply-to'] ?? '') . ' ' . ($h['return-path'] ?? ''));
    $t = strtotime((string)($h['date'] ?? ''));
    return [
        'de' => $de, 'origine' => $origine, 'sujet' => mime_decoder_entete($h['subject'] ?? ''),
        'date' => $t !== false ? gmdate('Y-m-d\TH:i:s\Z', $t) : gmdate('Y-m-d\TH:i:s\Z', (int)@filemtime($chemin)),
        'html' => $html, 'texte' => $texte,
    ];
}

/** Repère les e-mails de confirmation (Gmail, sites d'emploi) : code et lien, gardés en privé. */
function confirmation_dans(array $mail): ?array
{
    $sujet = $mail['sujet'];
    $tout = $sujet . ' ' . $mail['texte'] . ' ' . html_vers_texte($mail['html'], 4000);
    if (!preg_match('/confirm|vérif|verif|activ|valid|transfert|forwarding/i', $sujet)) {
        return null;
    }
    $code = null;
    if (preg_match('/\(#\s*(\d{6,12})\)/', $tout, $m) || preg_match('/(?:code|n°|numéro)[^0-9]{0,30}(\d{6,10})/iu', $tout, $m)) {
        $code = $m[1];
    }
    $lien = null;
    $sources = $mail['html'] !== '' ? $mail['html'] : $mail['texte'];
    if (preg_match_all('#https://[^\s"\'<>]+#', html_entity_decode($sources, ENT_QUOTES | ENT_HTML5, 'UTF-8'), $mm)) {
        foreach ($mm[0] as $u) {
            if (preg_match('/confirm|verif|activ|valid|vf-|mail-settings/i', $u) && !preg_match('/unsubscribe|desabonn|privacy|policies/i', $u)) {
                $lien = $u;
                break;
            }
        }
    }
    if ($code === null && $lien === null) {
        return null;
    }
    return ['date' => $mail['date'], 'de' => couper($mail['de'], 120), 'sujet' => couper($sujet, 200), 'code' => $code, 'lien' => $lien];
}

/** Les liens d'offres d'un e-mail, avec le texte du lien (titre) et le texte qui suit (studio, ville…). */
function liens_dans_email(array $mail): array
{
    $vus = [];
    $aDerouler = [];
    $ignorer = '/d[ée]sabonn|unsubscribe|param[eè]tre|settings|pr[ée]f[ée]rence|confidentialit|privacy|aide|help|t[ée]l[ée]charg|app ?store|google play|voir (toutes|plus)|see all|view all|g[ée]rer|manage|mot de passe|password|cgu|conditions/i';
    if ($mail['html'] !== '' && preg_match_all('#<a\b[^>]*?href\s*=\s*(["\'])(.*?)\1[^>]*>(.*?)</a>#is', $mail['html'], $m, PREG_OFFSET_CAPTURE)) {
        foreach ($m[2] as $i => $hrefCap) {
            $href = html_entity_decode(trim($hrefCap[0]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $texteLien = trim(html_vers_texte($m[3][$i][0], 300));
            $fin = $m[0][$i][1] + strlen($m[0][$i][0]);
            $suite = html_vers_texte(substr($mail['html'], $fin, 1800), 500);
            $c = lien_offre_canonique($href);
            if ($c === null) {
                if (preg_match('#^https://#i', $href) && mb_strlen($texteLien, 'UTF-8') >= 8 && !preg_match($ignorer, $texteLien . ' ' . $href)) {
                    $aDerouler[] = ['href' => $href, 'titre' => $texteLien, 'suite' => $suite];
                }
                continue;
            }
            [$plat, $url] = $c;
            $garder = !isset($vus[$url]) || (mb_strlen($texteLien, 'UTF-8') > mb_strlen($vus[$url]['titre'], 'UTF-8') && !preg_match('/^(voir|postuler|view|apply|candidater|d[ée]couvrir)\b/i', $texteLien));
            if ($garder) {
                $vus[$url] = ['plateforme' => $plat, 'url' => $url, 'titre' => $texteLien, 'suite' => $suite];
            }
        }
    }
    if ($mail['html'] === '' && preg_match_all('#https?://[^\s<>"\']+#', $mail['texte'], $m, PREG_OFFSET_CAPTURE)) {
        foreach ($m[0] as $cap) {
            $c = lien_offre_canonique($cap[0]);
            if ($c === null || isset($vus[$c[1]])) {
                continue;
            }
            $avant = substr($mail['texte'], max(0, $cap[1] - 300), min(300, $cap[1]));
            $lignes = array_values(array_filter(array_map('trim', preg_split("/\r?\n/", $avant)), 'strlen'));
            $titre = (string)end($lignes);
            $vus[$c[1]] = ['plateforme' => $c[0], 'url' => $c[1], 'titre' => $titre, 'suite' => trim(substr($mail['texte'], $cap[1] + strlen($cap[0]), 300))];
        }
    }
    return ['offres' => array_values($vus), 'aDerouler' => $aDerouler];
}

/** Suit un lien de suivi (sans rien télécharger de lourd) pour connaître la vraie adresse de l'offre. */
function derouler_lien(string $url): ?string
{
    if (!autoriser_hote_externe($url)) {
        return null;
    }
    $ch = curl_init();
    curl_setopt_array($ch, options_curl($url, 12) + [CURLOPT_NOBODY => false, CURLOPT_RANGE => '0-2000']);
    curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS | CURLPROTO_HTTP);
    curl_setopt($ch, CURLOPT_REDIR_PROTOCOLS, CURLPROTO_HTTPS);
    curl_setopt($ch, CURLOPT_MAXREDIRS, 6);
    $corps = curl_exec($ch);
    $fin = (string)curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
    unset($ch);
    if ($fin !== '' && lien_offre_canonique($fin) !== null) {
        return $fin;
    }
    // Redirection écrite dans la page (meta refresh / JavaScript).
    if (is_string($corps) && preg_match('#(?:url=|location(?:\.href)?\s*=\s*["\'])(https://[^"\'\s>]+)#i', $corps, $m)) {
        return $m[1];
    }
    return null;
}

/** Fabrique l'annonce à partir de ce que dit l'e-mail (quand la fiche en ligne ne se laisse pas lire). */
function offre_depuis_email(array $x, string $recuLe): ?array
{
    $titre = trim((string)preg_replace('/\s+/', ' ', $x['titre']));
    if (mb_strlen($titre, 'UTF-8') < 3 || preg_match('/^(voir|postuler|view|apply|candidater)\b/i', $titre)) {
        return null;
    }
    $lignes = array_values(array_filter(array_map('trim', preg_split('/\n|•|\|/u', $x['suite'])), function ($l) { return $l !== '' && mb_strlen($l, 'UTF-8') <= 90; }));
    $entreprise = '';
    $lieuTxt = '';
    foreach ($lignes as $i => $l) {
        if (norm($l) === norm($titre) || preg_match('/^(nouveau|new|urgent|voir|postuler|candidature|il y a|\d+ ?(h|j|jours?|days?) )/i', $l)) {
            continue;
        }
        if ($entreprise === '') {
            $entreprise = $l;
            $lieuTxt = implode(' , ', array_slice($lignes, $i + 1, 2));
            break;
        }
    }
    $p = PLATEFORMES_ALERTES[$x['plateforme']]['nom'] ?? 'Alerte e-mail';
    return [
        '_texte' => $titre . ' ' . $x['suite'],
        '_fin' => null,
        'origine' => 'reelle',
        'titre' => couper($titre, 200),
        'entreprise' => $entreprise !== '' ? couper($entreprise, 120) : 'Entreprise non précisée',
        'lieu' => ['ville' => null, 'pays' => null, 'codePays' => null, '_texte' => $lieuTxt],
        'teletravail' => detecter_teletravail($x['suite']),
        'contrat' => detecter_contrat($titre, $x['suite']),
        'dureeLibelle' => null,
        'experienceLibelle' => null,
        'datePublication' => substr($recuLe, 0, 10),
        'description' => couper(trim($x['suite']), 1200),
        'urlOrigine' => $x['url'],
        'sources' => [['sourceId' => 'alerte-' . $x['plateforme'], 'nom' => $p . ' (alerte e-mail)', 'url' => $x['url'], 'vuLe' => gmdate('Y-m-d')]],
        'contacts' => [],
        'contactsNote' => 'Annonce reçue par alerte ' . $p . ' : candidature sur la page de l’annonce.',
    ];
}

/** Place l'annonce sur la carte ; null si elle est clairement hors d'Europe. */
function placer_offre_alerte(array $o): ?array
{
    $lieu = $o['lieu'];
    $texte = (string)($lieu['_texte'] ?? '');
    unset($lieu['_texte']);
    if (($lieu['codePays'] ?? null) === null) {
        $l = lieu_europeen((string)($lieu['ville'] ?? ''), (string)($lieu['pays'] ?? ''), $texte, false);
        if ($l['ok'] && ($l['ville'] === null || $l['ville'] === '') && $texte !== '') {
            // « Angoulême (16) », « Paris, Île-de-France, France », « Bourg-lès-Valence - 26 » : la ville est le premier morceau.
            $v = trim((string)preg_split('/\s*(?:,|\(| - | – |\|)\s*/u', $texte)[0]);
            if ($v !== '' && mb_strlen($v, 'UTF-8') <= 60 && !preg_match('/\d{3,}|t[ée]l[ée]travail|remote/i', $v)) {
                $l['ville'] = $v;
            }
        }
        if ($l['ok']) {
            $lieu = ['ville' => $l['ville'] ?? $lieu['ville'], 'pays' => $l['code'] !== null ? (NOMS_PAYS[$l['code']] ?? null) : null, 'codePays' => $l['code']];
        } elseif (($lieu['pays'] ?? '') !== '' || preg_match('/\b(usa|united states|canada|etats-unis|india|inde|australia)\b/i', norm($texte))) {
            return null;                                   // pays indiqué, hors d'Europe
        }
        // Sinon : lieu inconnu, on garde (les alertes sont réglées par vous sur vos zones).
    }
    $o['lieu'] = $lieu;
    return $o;
}

function source_alertes_email(): array
{
    global $DOC, $PRIVE;
    $etat = nouvel_etat_source('alertes-email', 'Alertes e-mail de vos comptes', 'alerte_email', 'Indeed, LinkedIn, HelloWork, Welcome to the Jungle… via alertes@kamicastle.art');
    $base = dirname($DOC) . '/' . BOITE_ALERTES;
    $fichierEtat = $PRIVE . '/alertes.json';
    $memo = lire_json($fichierEtat, []);
    $vus = is_array($memo['vus'] ?? null) ? $memo['vus'] : [];
    $stock = is_array($memo['offres'] ?? null) ? $memo['offres'] : [];
    $confs = is_array($memo['confirmations'] ?? null) ? $memo['confirmations'] : [];
    $plats = is_array($memo['plateformes'] ?? null) ? $memo['plateformes'] : [];

    if (!is_dir($base)) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Boîte alertes@kamicastle.art introuvable sur le serveur.';
        return ['offres' => [], 'etat' => $etat];
    }

    // 1) Les e-mails pas encore lus (boîte de réception et indésirables), du plus récent au plus ancien.
    $fichiers = [];
    foreach (['new', 'cur', '.spam/new', '.spam/cur', '.Junk/new', '.Junk/cur'] as $d) {
        foreach ((array)@glob($base . '/' . $d . '/*') as $f) {
            if (is_string($f) && is_file($f)) {
                $cle = md5(basename(explode(':', basename($f))[0]));      // le nom change quand l'e-mail est marqué lu
                if (!isset($vus[$cle]) && (time() - (int)@filemtime($f)) < ALERTES_JOURS * 86400) {
                    $fichiers[$cle] = $f;
                }
            }
        }
    }
    uasort($fichiers, function ($a, $b) { return (int)@filemtime($b) - (int)@filemtime($a); });
    $fichiers = array_slice($fichiers, 0, ALERTES_MAX_MAILS, true);

    $nouvelles = [];        // url => ['x' => lien extrait, 'recuLe' => date]
    $deroules = 0;
    $nbMails = 0;
    foreach ($fichiers as $cle => $f) {
        $mail = lire_email($f);
        $vus[$cle] = gmdate('Y-m-d');
        if ($mail === null) {
            continue;
        }
        $nbMails++;
        $c = confirmation_dans($mail);
        if ($c !== null) {
            array_unshift($confs, $c);
            note('e-mail de confirmation reçu : ' . $c['sujet']);
        }
        $plat = plateforme_expediteur($mail['de'] . ' ' . $mail['origine']);
        $liens = liens_dans_email($mail);
        foreach ($liens['offres'] as $x) {
            $plat = $plat ?? $x['plateforme'];
            if (!isset($stock[$x['url']]) && !isset($nouvelles[$x['url']])) {
                $nouvelles[$x['url']] = ['x' => $x, 'recuLe' => $mail['date']];
            }
        }
        // Liens de suivi (HelloWork, Welcome to the Jungle…) : on les déroule pour trouver l'offre.
        // Jamais pour LinkedIn, Indeed ou Glassdoor : on ne garde que les liens d'offres déjà lisibles dans l'e-mail.
        if ($plat !== null && !in_array($plat, ALERTES_SANS_VISITE, true)) {
            foreach ($liens['aDerouler'] as $d) {
                if ($deroules >= ALERTES_MAX_REDIR) {
                    break;
                }
                if (sans_visite('', $d['href'])) {
                    continue;
                }
                $deroules++;
                $vrai = derouler_lien($d['href']);
                $cn = $vrai !== null ? lien_offre_canonique($vrai) : null;
                if ($cn !== null && !isset($stock[$cn[1]]) && !isset($nouvelles[$cn[1]])) {
                    $nouvelles[$cn[1]] = ['x' => ['plateforme' => $cn[0], 'url' => $cn[1], 'titre' => $d['titre'], 'suite' => $d['suite']], 'recuLe' => $mail['date']];
                }
            }
        }
        if ($plat !== null) {
            $plats[$plat]['dernierEmail'] = max((string)($plats[$plat]['dernierEmail'] ?? ''), $mail['date']);
            $plats[$plat]['nbEmails'] = (int)($plats[$plat]['nbEmails'] ?? 0) + 1;
        }
    }

    // 2) Les nouvelles annonces : on ouvre la fiche en ligne (texte complet, offre encore ouverte ?).
    //    Sauf LinkedIn, Indeed et Glassdoor : là, l'annonce est faite avec ce que dit l'e-mail, sans visite.
    $aOuvrir = [];
    foreach ($nouvelles as $url => $n) {
        if (count($aOuvrir) >= ALERTES_MAX_PAGES) {
            break;
        }
        if (!sans_visite((string)$n['x']['plateforme'], (string)$url) && autoriser_hote_externe((string)$url)) {
            $aOuvrir[] = $url;
        }
    }
    $pages = count($aOuvrir) > 0 ? http_multi($aOuvrir, 5, 20) : [];
    foreach ($nouvelles as $url => $n) {
        $x = $n['x'];
        $p = $pages[$url] ?? null;
        $offre = null;
        if ($p !== null && ($p['code'] === 404 || $p['code'] === 410 || ($p['code'] === 200 && page_fermee($p['corps'])))) {
            note('alerte : annonce déjà fermée, écartée : ' . $x['titre']);
            continue;
        }
        $nomP = PLATEFORMES_ALERTES[$x['plateforme']]['nom'] ?? 'Alerte e-mail';
        if ($p !== null && $p['code'] === 200) {
            $ld = trouver_job_posting($p['corps']);
            if ($ld !== null) {
                $offre = offre_depuis_jsonld($ld, ['id' => 'alerte-' . $x['plateforme'], 'nom' => $nomP . ' (alerte e-mail)'], $url);
                if ($offre !== null) {
                    $offre['urlOrigine'] = $url;
                    $offre['sources'][0]['url'] = $url;
                    $offre['contactsNote'] = 'Annonce reçue par alerte ' . $nomP . ' : candidature sur la page de l’annonce.';
                }
            }
        }
        if ($offre === null) {
            $offre = offre_depuis_email($x, $n['recuLe']);
            if ($offre !== null && $p !== null && $p['code'] === 200) {
                $txt = html_vers_texte($p['corps'], 3000);
                $offre['_texte'] .= ' ' . $txt;
            }
        }
        if ($offre === null) {
            continue;
        }
        $offre['id'] = 'alerte-' . $x['plateforme'] . '-' . substr(md5($url), 0, 10);
        $offre['datePublication'] = $offre['datePublication'] ?? substr($n['recuLe'], 0, 10);
        $offre['_verifie'] = $p !== null && $p['code'] === 200;
        $stock[$url] = ['offre' => $offre, 'recuLe' => $n['recuLe'], 'plateforme' => $x['plateforme'], 'verifieLe' => gmdate('Y-m-d\TH:i:s\Z')];
        if (sans_visite((string)$x['plateforme'], (string)$url)) {
            $stock[$url]['bloque'] = true;                 // jamais revérifiée en ligne : on se fie à l'alerte et à sa date
        }
    }

    // 3) Les annonces déjà connues : on en revérifie quelques-unes à chaque passage, et on oublie les trop vieilles.
    $aRevoir = [];
    foreach ($stock as $url => $s) {
        if ((time() - (int)strtotime((string)$s['recuLe'])) > ALERTES_JOURS * 86400) {
            unset($stock[$url]);
            continue;
        }
        if (!empty($s['bloque']) || isset($pages[$url]) || sans_visite((string)($s['plateforme'] ?? ''), (string)$url)) {
            continue;
        }
        $aRevoir[$url] = (string)($s['verifieLe'] ?? '');
    }
    asort($aRevoir);
    $aRevoir = array_slice(array_keys($aRevoir), 0, 15);
    foreach ($aRevoir as $i => $u) {
        if (!autoriser_hote_externe($u)) {
            unset($aRevoir[$i]);
        }
    }
    $revus = count($aRevoir) > 0 ? http_multi(array_values($aRevoir), 5, 15) : [];
    foreach ($revus as $url => $r) {
        if ($r['code'] === 404 || $r['code'] === 410 || ($r['code'] === 200 && page_fermee($r['corps']))) {
            note('alerte : annonce retirée, écartée : ' . ($stock[$url]['offre']['titre'] ?? $url));
            unset($stock[$url]);
        } elseif ($r['code'] === 200) {
            $stock[$url]['verifieLe'] = gmdate('Y-m-d\TH:i:s\Z');
        } elseif ($r['code'] === 403 || $r['code'] === 429 || $r['code'] === 999) {
            $stock[$url]['bloque'] = true;                 // le site refuse les robots : on se fie à l'alerte et à sa date
        }
    }

    // 4) Ce qui part sur le site : métier de Joanna, Europe (ou lieu inconnu), pas expiré.
    $retenues = [];
    $parPlat = [];
    foreach ($stock as $url => $s) {
        $o = $s['offre'];
        if (!pertinence((string)$o['titre'], (string)($o['_texte'] ?? ''))['ok']) {
            continue;
        }
        $o = placer_offre_alerte($o);
        if ($o === null) {
            continue;
        }
        $retenues[] = $o;
        $parPlat[$s['plateforme']] = ($parPlat[$s['plateforme']] ?? 0) + 1;
    }

    // Mémoire (privée) : e-mails déjà lus (90 jours), annonces, confirmations, plateformes vues.
    foreach ($vus as $k => $d) {
        if ((time() - (int)strtotime((string)$d)) > 90 * 86400) {
            unset($vus[$k]);
        }
    }
    ecrire_json($fichierEtat, ['vus' => $vus, 'offres' => $stock, 'confirmations' => array_slice($confs, 0, 10), 'plateformes' => $plats, 'maj' => maintenant()]);

    $etatsExtra = [];
    foreach ($plats as $id => $info) {
        $e = nouvel_etat_source('alerte-' . $id, (PLATEFORMES_ALERTES[$id]['nom'] ?? $id) . ' — vos alertes', 'alerte_email', 'Alertes de votre compte, reçues sur alertes@kamicastle.art');
        $e['statut'] = 'ok';
        $e['derniereVerification'] = maintenant();
        $e['nbOffres'] = (int)($parPlat[$id] ?? 0);
        $e['message'] = (int)$info['nbEmails'] . ' alerte' . ((int)$info['nbEmails'] > 1 ? 's' : '') . ' reçue' . ((int)$info['nbEmails'] > 1 ? 's' : '')
            . ', ' . $e['nbOffres'] . ' annonce' . ($e['nbOffres'] > 1 ? 's' : '') . ' retenue' . ($e['nbOffres'] > 1 ? 's' : '') . ' pour Joanna. Dernière alerte : '
            . substr((string)$info['dernierEmail'], 0, 10) . '.';
        if (in_array($id, ALERTES_SANS_VISITE, true)) {
            $e['message'] .= ' Lues dans l’e-mail seulement : la veille ne visite jamais ' . (PLATEFORMES_ALERTES[$id]['nom'] ?? $id) . '.';
        }
        $etatsExtra[] = $e;
    }
    if (count($plats) === 0) {
        $etat['statut'] = 'non_configuree';
        $etat['message'] = 'Boîte prête (alertes@kamicastle.art). En attente des premières alertes de vos comptes.';
        $etat['prerequis'] = ['Transférer les alertes emploi de Gmail vers alertes@kamicastle.art'];
        return ['offres' => [], 'etat' => $etat, 'etats_extra' => []];
    }
    $etat = etat_ok($etat, count($stock), count($retenues), ($nbMails > 1 ? $nbMails . ' nouveaux e-mails lus' : $nbMails . ' nouvel e-mail lu') . ' cette fois.');
    return ['offres' => $retenues, 'etat' => $etat, 'etats_extra' => $etatsExtra];
}

// ─── Source : AFJV (flux RSS jeu vidéo / infographie) ────────────────────────
function source_afjv(): array
{
    $src = ['id' => 'afjv', 'nom' => 'AFJV — emploi jeu vidéo & infographie'];
    $etat = nouvel_etat_source('afjv', $src['nom'], 'page_publique', 'France : jeu vidéo, infographie, animation');
    $r = http_get('https://emploi.afjv.com/rss.xml', 30);
    if ($r['code'] !== 200 || strpos($r['corps'], '<item>') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'flux indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<item>(.*?)</item>#s', $r['corps'], $items);
    $examinees = count($items[1]);
    $candidats = [];
    foreach ($items[1] as $it) {
        $titre = html_vers_texte(balise($it, 'title'), 200);
        $lien = trim(balise($it, 'link'));
        $desc = html_vers_texte(balise($it, 'description'), 400);
        $pub = date_vers_iso(balise($it, 'pubDate'));
        $age = jours_depuis($pub);
        if ($titre === '' || $lien === '' || ($age !== null && $age > 60)) {
            continue;
        }
        $p = pertinence($titre, $desc);
        if ($p['score'] < 2) {
            continue;
        }
        preg_match_all('#<category>([^<]*)</category>#', $it, $cm);
        $candidats[] = ['titre' => $titre, 'lien' => $lien, 'pub' => $pub, 'rss' => $desc, 'cats' => implode(' ', $cm[1])];
    }
    $pages = http_multi(array_column($candidats, 'lien'), 3, 25);
    $retenues = [];
    foreach ($candidats as $c) {
        $p = $pages[$c['lien']] ?? null;
        if ($p === null || $p['code'] < 200 || $p['code'] >= 300 || page_fermee($p['corps'])) {
            continue;
        }
        $texte = html_vers_texte($p['corps'], 7000);
        $desc = $texte;
        if (preg_match('/Description du poste(.*?)(Profil recherché|Pour postuler|Postuler|$)/su', $texte, $mm)) {
            $desc = trim($mm[1]);
        }
        $desc = couper($desc, 2500);
        $res = pertinence($c['titre'], $desc);
        if (!$res['ok']) {
            continue;
        }
        $entreprise = 'Entreprise non précisée';
        if (preg_match('/^(.*?) recrute un/u', $c['rss'], $mm)) {
            $entreprise = trim($mm[1]);
        }
        $ville = null;
        if (preg_match('/basé à (.*?) \((\d+)\)/u', $c['rss'], $mm)) {
            $ville = trim($mm[1]);
        }
        $tele = detecter_teletravail($desc);
        if ($ville !== null && preg_match('/teletravail|remote|distanciel/', norm($ville))) {
            $ville = null;                              // « Poste basé à Télétravail (00) » : ce n'est pas une ville
            $tele = 'total';
        }
        $ref = preg_match('#/([A-Z0-9\-]+)$#', $c['lien'], $mm) ? $mm[1] : substr(md5($c['lien']), 0, 8);
        $retenues[] = [
            'id' => 'afjv-' . strtolower($ref),
            '_texte' => $c['titre'] . ' ' . $desc,
            '_fin' => null,
            '_verifie' => true,
            'origine' => 'reelle',
            'titre' => couper($c['titre'], 200),
            'entreprise' => couper($entreprise, 120),
            'lieu' => ['ville' => $ville, 'pays' => 'France', 'codePays' => 'FR'],
            'teletravail' => $tele,
            'contrat' => detecter_contrat($c['titre'], $desc, $c['cats']),
            'dureeLibelle' => null,
            'experienceLibelle' => null,
            'datePublication' => $c['pub'],
            'description' => $desc,
            'urlOrigine' => $c['lien'],
            'sources' => [['sourceId' => 'afjv', 'nom' => $src['nom'], 'url' => $c['lien'], 'vuLe' => gmdate('Y-m-d')]],
            'contacts' => extraire_contacts($desc),
            'contactsNote' => 'Candidature via le lien de l’annonce AFJV.',
        ];
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Source : Magelis (pôle image d'Angoulême) ───────────────────────────────
function source_magelis(): array
{
    $src = ['id' => 'magelis', 'nom' => 'Magelis — pôle image Angoulême'];
    $etat = nouvel_etat_source('magelis', $src['nom'], 'page_publique', 'Angoulême et Charente : studios d’animation et d’image');
    $r = http_get('https://www.magelis.org/offre-demploi/', 40);
    if ($r['code'] !== 200 || strpos($r['corps'], 'offre_demploi') === false) {
        return ['offres' => [], 'etat' => etat_erreur($etat, 'page indisponible ' . $r['code'] . ' ' . $r['erreur'])];
    }
    preg_match_all('#<article id="post-\d+"[^>]*class="([^"]*)"[^>]*>(.*?)</article>#s', $r['corps'], $arts, PREG_SET_ORDER);
    $examinees = count($arts);
    $candidats = [];
    foreach ($arts as $a) {
        $bloc = $a[2];
        if (!preg_match('#<h2 class="fusion-post-title"><a href="([^"]+)">(.*?)</a>#s', $bloc, $lm)) {
            continue;
        }
        $lien = html_entity_decode($lm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $titre = html_vers_texte($lm[2], 200);
        $date = null;
        if (preg_match('#<p class="fusion-single-line-meta"><span>(\d{1,2})/(\d{2})/(\d{4})#', $bloc, $dm)) {
            $date = sprintf('%04d-%02d-%02d', $dm[3], $dm[2], $dm[1]);
        }
        $age = jours_depuis($date);
        if ($date === null || $age === null || $age > AGE_MAX_AGREGATEUR) {
            continue;
        }
        $extrait = preg_match('#fusion-post-content-container">(.*?)</div>#s', $bloc, $em) ? html_vers_texte($em[1], 400) : '';
        $cat = preg_match('#metier_offre_demploi-([a-z0-9\-]+)#', $a[1], $cm) ? str_replace('-', ' ', $cm[1]) : '';
        $p = pertinence($titre, $extrait . ' ' . $cat);
        if ($p['score'] < 2) {
            continue;
        }
        $candidats[] = ['titre' => $titre, 'lien' => $lien, 'date' => $date, 'extrait' => $extrait];
    }
    $pages = http_multi(array_column($candidats, 'lien'), 2, 30);
    $retenues = [];
    foreach ($candidats as $c) {
        $p = $pages[$c['lien']] ?? null;
        if ($p === null || $p['code'] < 200 || $p['code'] >= 300) {
            continue;
        }
        $article = preg_match('#<article.*?</article>#s', $p['corps'], $am) ? $am[0] : $p['corps'];
        $texte = html_vers_texte($article, 4000);
        if (page_fermee($p['corps'])) {
            continue;
        }
        $res = pertinence($c['titre'], $texte);
        if (!$res['ok']) {
            continue;
        }
        $contrat = preg_match('/Type de contrat\s*:\s*([^|\n]+)/u', $texte, $mm) ? trim($mm[1]) : '';
        $lieu = preg_match('/Lieu du poste\s*:\s*([^\n]+?)(?:\s*Salaire|\s*Pour postuler|\n|$)/u', $texte, $mm) ? trim($mm[1]) : '';
        $contacts = [];
        foreach (extraire_contacts(html_entity_decode($article, ENT_QUOTES | ENT_HTML5, 'UTF-8')) as $ct) {
            if (!preg_match('/@magelis\.org$/i', $ct['valeur'])) {
                $contacts[] = $ct;
            }
        }
        $entreprise = preg_match('#<div class="entreprise">(.*?)</div>#s', $article, $mm) ? html_vers_texte($mm[1], 120) : 'Studio d’animation (Magelis)';
        $desc = couper((string)preg_replace('/^.*?Intitulé de poste/su', '', $texte), 2500);
        $slug = trim((string)parse_url($c['lien'], PHP_URL_PATH), '/');
        $slug = substr($slug, (int)strrpos($slug, '/'));
        $retenues[] = [
            'id' => 'magelis-' . trim($slug, '/'),
            '_texte' => $c['titre'] . ' ' . $texte,
            '_fin' => null,
            '_verifie' => true,
            'origine' => 'reelle',
            'titre' => couper($c['titre'], 200),
            'entreprise' => couper($entreprise, 120),
            'lieu' => ['ville' => $lieu !== '' ? couper($lieu, 80) : null, 'pays' => 'France', 'codePays' => 'FR'],
            'teletravail' => detecter_teletravail($texte),
            'contrat' => detecter_contrat($c['titre'], $texte, $contrat),
            'dureeLibelle' => null,
            'experienceLibelle' => null,
            'datePublication' => $c['date'],
            'description' => $desc !== '' ? $desc : $c['extrait'],
            'urlOrigine' => $c['lien'],
            'sources' => [['sourceId' => 'magelis', 'nom' => $src['nom'], 'url' => $c['lien'], 'vuLe' => gmdate('Y-m-d')]],
            'contacts' => $contacts,
            'contactsNote' => count($contacts) === 0 ? 'Candidature via le lien de l’annonce Magelis.' : null,
        ];
    }
    return ['offres' => $retenues, 'etat' => etat_ok($etat, $examinees, count($retenues))];
}

// ─── Filtre commun (pertinence, fin de validité, âge, pays) ──────────────────
function filtrer_offres(array $offres, string $type): array
{
    $garde = [];
    foreach ($offres as $o) {
        $code = $o['lieu']['codePays'] ?? null;
        if ($code !== null && !in_array($code, EUROPE, true)) {
            continue;
        }
        $fin = $o['_fin'] ?? null;
        if ($fin !== null && strtotime($fin) !== false && strtotime($fin) < time()) {
            continue;                                   // la fiche annonce sa propre date de fin : dépassée
        }
        if ($type === 'agregateur' && $fin === null) {
            $age = jours_depuis($o['datePublication'] ?? null);
            if ($age === null || $age > AGE_MAX_AGREGATEUR) {
                continue;
            }
        }
        $p = pertinence((string)$o['titre'], (string)($o['_texte'] ?? ''));
        if (!$p['ok']) {
            continue;
        }
        $garde[] = $o;
    }
    return $garde;
}

// ─── Vérification des liens (pour les annonces gardées d'une lecture précédente) ─
function verifier_liens(array $offres): array
{
    $reponses = http_multi(array_column($offres, 'urlOrigine'), 5, 20);
    $ok = [];
    foreach ($offres as $o) {
        $r = $reponses[$o['urlOrigine']] ?? null;
        $mort = false;
        if ($r !== null) {
            if ($r['code'] === 404 || $r['code'] === 410) {
                $mort = true;
            } elseif ($r['code'] >= 200 && $r['code'] < 300) {
                $chemin = rtrim((string)parse_url($r['url'], PHP_URL_PATH), '/');
                if (hote_de($r['url']) !== hote_de($o['urlOrigine'])) {
                    // Le lien de suivi a changé de domaine. La disponibilité du poste reste indéterminée.
                } elseif (kami_url_generique($r['url']) || page_fermee($r['corps'])) {
                    $mort = true;
                } else {
                    $o['_verifie'] = true;
                }
            }
        }
        if (!$mort) {
            $ok[] = $o;
        } else {
            global $RETRAITS_PASSAGE;
            $RETRAITS_PASSAGE[$o['urlOrigine']] = true;
            note('lien mort écarté : ' . $o['titre']);
        }
    }
    return $ok;
}

// ─── Adresses de candidature publiées sur la page de l'annonce ───────────────
// Demande du propriétaire (7 novembre 2026) : « Postuler partout » doit atteindre le plus d'annonces possible. Les
// extraits des sites d'annonces coupent souvent l'adresse ; on lit la page complète de l'annonce et on garde seulement
// une adresse écrite par l'employeur pour candidater. Jamais d'adresse devinée, jamais l'adresse d'un site d'annonces.
const DOMAINES_PLATEFORMES = ['adzuna', 'himalayas', 'jobviewtrack', 'greenhouse', 'lever.co', 'smartrecruiters', 'bamboohr', 'workable',
    'welcometothejungle', 'indeed', 'linkedin', 'glassdoor', 'google', 'gmail.com', 'sentry', 'cloudflare', 'example.', 'wixpress', 'teamtailor',
    'recruitee', 'personio', 'ashbyhq', 'jobvite', 'icims', 'workday', 'arbeitnow', 'jobicy', 'reed.co.uk', 'europa.eu', 'arbeitsagentur',
    'arbetsformedlingen', 'artstation', 'animatedjobs', 'jobvfx', 'werecruit', 'jobs.ch', 'afjv', 'hellowork', 'francetravail', 'pole-emploi',
    'monster', 'stepstone', 'jobteaser', 'remotive', 'weworkremotely', 'w3.org', 'schema.org', 'sentry.io', 'mailchimp', 'hubspot'];

/** Les adresses de candidature écrites sur une page d'annonce (au plus deux). */
function adresses_dans_page(string $html): array
{
    $html = preg_replace('#<(script|style|noscript)\b[^>]*>.*?</\1>#is', ' ', $html) ?? '';
    $mailtos = [];
    if (preg_match_all('#href\s*=\s*["\']mailto:([^"\'?]+)#i', $html, $m)) {
        foreach ($m[1] as $a) $mailtos[strtolower(rawurldecode(trim($a)))] = true;
    }
    $texte = html_entity_decode(strip_tags(preg_replace('#<br\s*/?>|</p>|</li>|</div>#i', "\n", $html) ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $texte = preg_replace('/\s*(\[at\]|\(at\)|\s@\s)\s*/i', '@', $texte) ?? $texte;
    $trouvees = [];
    if (preg_match_all('/[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}/', $texte, $m, PREG_OFFSET_CAPTURE)) {
        foreach ($m[0] as [$mail, $pos]) {
            $mail = strtolower($mail);
            if (isset($trouvees[$mail])) continue;
            $autour = norm(substr($texte, max(0, $pos - 260), 520));
            $trouvees[$mail] = preg_match('/candidat|postul|apply|applica|cv\b|resume|portfolio|showreel|demo ?reel|envoy|send|recrut|recruit|hiring|bewerb|lebenslauf|solicit|curriculum/', $autour) === 1;
        }
    }
    foreach (array_keys($mailtos) as $mail) $trouvees[$mail] = ($trouvees[$mail] ?? false);
    $res = [];
    foreach ($trouvees as $mail => $contexte) {
        if (!preg_match('/^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)*\.[a-z]{2,}$/', $mail)) continue;
        [$local, $domaine] = explode('@', $mail, 2);
        if (preg_match('/\.(png|jpe?g|gif|webp|svg|css|js)$/', $mail) || preg_match('/noreply|no-reply|donotreply|privacy|dpo|rgpd|gdpr|datenschutz|abuse|webmaster|unsubscribe|newsletter|press|presse|support|billing|invoice|factur|accounting|legal/', $local)) continue;
        $plateforme = false;
        foreach (DOMAINES_PLATEFORMES as $d) if (str_contains($domaine, $d)) { $plateforme = true; break; }
        if ($plateforme) continue;
        $recrutement = preg_match('/^(jobs?|careers?|carriere|carrieres|recrutement|recruitment|recruiting|recruit|rh|hr|talents?|casting|candidatures?|emploi|apply|hiring|work|join|joinus|stage|internship|bewerbung|karriere)\b/', $local) === 1;
        if (!$recrutement && !$contexte) continue;
        $res[] = $mail;
        if (count($res) >= 2) break;
    }
    return $res;
}

/** Ajoute aux annonces sans adresse celle publiée sur leur page (pages lues à tour de rôle, mémoire de 7 jours). */
function chercher_adresses_publiees(array $offres): array
{
    global $PRIVE;
    $fichier = $PRIVE . '/adresses_publiees.json';
    $memo = lire_json($fichier, []);
    $limite = time() - ADRESSES_GARDE_JOURS * 86400;
    foreach ($memo as $u => $e) if ((int)($e['t'] ?? 0) < $limite) unset($memo[$u]);
    $aLire = [];
    foreach ($offres as $o) {
        if (($o['origine'] ?? '') !== 'reelle') continue;
        foreach ($o['contacts'] ?? [] as $c) if (($c['type'] ?? '') === 'email') continue 2;
        $u = (string)($o['urlOrigine'] ?? '');
        if ($u === '' || isset($memo[$u]) || isset($aLire[$u]) || sans_visite('', $u)) continue;
        if (!hote_autorise($u) && !autoriser_hote_externe($u)) continue;
        $aLire[$u] = true;
        if (count($aLire) >= ADRESSES_PAR_PASSAGE) break;
    }
    if ($aLire) {
        foreach (http_multi(array_keys($aLire), 6, 20) as $u => $r) {
            $ok = ($r['code'] ?? 0) >= 200 && $r['code'] < 300 && hote_de((string)$r['url']) === hote_de($u);
            $memo[$u] = ['t' => time(), 'emails' => $ok ? adresses_dans_page((string)$r['corps']) : []];
        }
        ecrire_json($fichier, $memo);
    }
    $ajouts = 0;
    foreach ($offres as $i => $o) {
        $emails = $memo[(string)($o['urlOrigine'] ?? '')]['emails'] ?? [];
        if (!$emails) continue;
        foreach ($o['contacts'] ?? [] as $c) if (($c['type'] ?? '') === 'email') continue 2;
        foreach ($emails as $e) $offres[$i]['contacts'][] = ['type' => 'email', 'valeur' => $e, 'libelle' => 'Adresse publiée sur la page de l’annonce'];
        $ajouts++;
    }
    note('adresses publiées : ' . count($aLire) . ' pages lues, ' . $ajouts . ' annonces avec adresse ajoutée');
    return $offres;
}

// ─── Doublons : une même annonce vue par deux sources ────────────────────────
function titres_proches(string $a, string $b): bool
{
    $a = norm($a);
    $b = norm($b);
    if ($a === $b) {
        return true;
    }
    return strlen($a) >= 6 && strlen($b) >= 6 && (strpos($a, $b) !== false || strpos($b, $a) !== false);
}

/** La première version vue gagne (les flux officiels des studios passent avant les sites d'annonces). */
function dedoublonner_offres(array $offres, array &$fusions = []): array
{
    $res = [];
    foreach ($offres as $o) {
        $o = kami_compacter_offre($o);
        $doublon = null;
        foreach ($res as $i => $x) {
            if (norm($x['entreprise']) !== norm($o['entreprise'])) {
                continue;
            }
            $v1 = norm((string)($x['lieu']['ville'] ?? ''));
            $v2 = norm((string)($o['lieu']['ville'] ?? ''));
            if ($v1 !== '' && $v2 !== '' && $v1 !== $v2) {
                continue;
            }
            if (titres_proches($x['titre'], $o['titre'])) {
                $doublon = $i;
                break;
            }
        }
        if ($doublon === null) {
            $res[] = $o;
            continue;
        }
        if (!empty($o['id']) && !empty($res[$doublon]['id']) && $o['id'] !== $res[$doublon]['id']) {
            $fusions[(string)$o['id']] = (string)$res[$doublon]['id'];
        }
        $res[$doublon]['sources'] = kami_compacter_sources(array_merge($res[$doublon]['sources'] ?? [], $o['sources'] ?? []));
        // Le salaire chiffré d'un doublon complète la version gardée (un champ chiffré passe avant une phrase).
        $garde = $res[$doublon]['salairePublie'] ?? null;
        $autre = $o['salairePublie'] ?? null;
        if (is_array($autre) && (empty($garde) || (!isset($garde['min']) && isset($autre['min'])))) {
            $res[$doublon]['salairePublie'] = $autre;
        }
        $res[$doublon]['contacts'] = kami_compacter_contacts(array_merge($res[$doublon]['contacts'] ?? [], $o['contacts'] ?? []));
    }
    return $res;
}

// ─── Relecture complète ──────────────────────────────────────────────────────
function lire_etat_execution(): array
{
    global $ETAT;
    return lire_json($ETAT, []);
}

function ecrire_etat_execution(array $e): void
{
    global $ETAT;
    ecrire_json($ETAT, $e);
}

/** Charge le meilleur catalogue disponible : snapshot -> snapshot.bak -> catalogue-reference -> offres.json statique. */
function kami_charger_catalogue_secours(): array
{
    global $SNAPSHOT, $SNAPSHOT_BAK, $PRIVE, $STATIQUE;
    $pistes = [
        ['fichier' => $SNAPSHOT, 'source' => 'snapshot'],
        ['fichier' => $SNAPSHOT_BAK, 'source' => 'snapshot.bak'],
        ['fichier' => ($PRIVE ?? '') . '/catalogue-reference.json', 'source' => 'catalogue-reference'],
    ];
    foreach ($pistes as $p) {
        if (empty($p['fichier'])) {
            continue;
        }
        $cand = lire_json($p['fichier'], []);
        $offres = kami_actives($cand);
        if (!empty($cand['maj']) && !empty($offres)) {
            $cand['_sourceSecours'] = $p['source'];
            $cand['_actives'] = $offres;
            return $cand;
        }
    }
    $statOffresFile = lire_json($STATIQUE . '/offres.json', []);
    $statOffres = array_map('kami_compacter_offre', kami_offres_authentiques($statOffresFile['offres'] ?? []));
    if (!empty($statOffres)) {
        $majStat = (string)($statOffresFile['genereLe'] ?? gmdate('c'));
        $statSources = lire_json($STATIQUE . '/sources_status.json', []);
        return [
            'maj' => $majStat,
            'offres' => $statOffres,
            'sources' => $statSources['sources'] ?? [],
            'historique' => [],
            'suivi' => [],
            '_sourceSecours' => 'statique',
            '_actives' => $statOffres,
        ];
    }
    return [];
}

function relire(): array
{
    global $SNAPSHOT, $STATIQUE, $JOURNAL;
    @set_time_limit(DUREE_MAX);
    @ignore_user_abort(true);
    $debut = microtime(true);
    $ancien = lire_json($SNAPSHOT, []);
    if (empty($ancien['offres'])) {
        $secours = kami_charger_catalogue_secours();
        if (!empty($secours['offres'])) {
            $ancien = $secours;
            unset($ancien['_sourceSecours'], $ancien['_actives']);
            note('réhydratation du catalogue depuis ' . ($secours['_sourceSecours'] ?? 'secours') . ' : ' . count($ancien['offres']) . ' offre(s)');
        }
    }
    $suivi = is_array($ancien['suivi'] ?? null) ? $ancien['suivi'] : [];
    $anciennesOffres = is_array($ancien['offres'] ?? null) ? array_map('kami_compacter_offre', $ancien['offres']) : [];
    if (!empty($ancien['offres'])) {
        $ancien['offres'] = $anciennesOffres;
    }
    if (!empty($ancien['historique']) && is_array($ancien['historique'])) {
        $ancien['historique'] = array_map('kami_compacter_offre', $ancien['historique']);
    }
    ecrire_etat_execution(['enCours' => true, 'debut' => time()]);
    note('relecture démarrée');

    // Ordre : flux officiels des studios d'abord (ils gagnent en cas de doublon), sites d'annonces ensuite.
    $adaptateurs = [];
    foreach (TEAMTAILOR as $s) {
        $adaptateurs[] = [$s['id'], function () use ($s) { return source_teamtailor($s); }];
    }
    foreach (WERECRUIT as $s) {
        $adaptateurs[] = [$s['id'], function () use ($s) { return source_werecruit($s); }];
    }
    foreach (STUDIOS_ATS as $s) {
        $adaptateurs[] = [$s['type'] . '-' . $s['slug'], function () use ($s) { return source_ats($s); }];
    }
    $adaptateurs[] = ['stim-studio', function () { return source_stim(); }];
    $adaptateurs[] = ['alertes-email', function () { return source_alertes_email(); }];
    $adaptateurs[] = ['comptes', function () { return source_comptes(); }];
    $adaptateurs[] = ['magelis', function () { return source_magelis(); }];
    $adaptateurs[] = ['afjv', function () { return source_afjv(); }];
    $adaptateurs[] = ['jobvfx', function () { return source_jobvfx(); }];
    $adaptateurs[] = ['animatedjobs', function () { return source_animatedjobs(); }];
    $adaptateurs[] = ['artstation', function () { return source_artstation(); }];
    $adaptateurs[] = ['france-travail', function () { return source_france_travail(); }];
    $adaptateurs[] = ['eures', function () { return source_eures(); }];
    $adaptateurs[] = ['adzuna', function () { return source_adzuna(); }];
    $adaptateurs[] = ['careerjet', function () { return source_careerjet(); }];
    $adaptateurs[] = ['jooble', function () { return source_jooble(); }];
    $adaptateurs[] = ['reed', function () { return source_reed(); }];
    // Google Jobs (payant) après les flux directs : en cas de doublon, la version directe l'emporte.
    $adaptateurs[] = ['theirstack', function () { return source_theirstack(); }];
    $adaptateurs[] = ['google-jobs-dataforseo', function () { return source_google_jobs_dataforseo(); }];
    $adaptateurs[] = ['google-jobs-serpapi', function () { return source_google_jobs_serpapi(); }];
    $adaptateurs[] = ['arbeitnow', function () { return source_arbeitnow(); }];
    $adaptateurs[] = ['remotive', function () { return source_remotive(); }];
    $adaptateurs[] = ['bundesagentur', function () { return source_bundesagentur(); }];
    $adaptateurs[] = ['jobtech', function () { return source_jobtech(); }];
    $adaptateurs[] = ['jobsch', function () { return source_jobsch(); }];
    $adaptateurs[] = ['workingnomads', function () { return source_workingnomads(); }];
    $adaptateurs[] = ['themuse', function () { return source_themuse(); }];
    $adaptateurs[] = ['jobindex', function () { return source_jobindex(); }];
    $adaptateurs[] = ['coroflot', function () { return source_coroflot(); }];
    foreach (PAGES_STUDIOS as $ps) {
        $adaptateurs[] = [$ps['id'], function () use ($ps) { return source_page_studio($ps); }];
    }
    foreach (FLUX_METIER_ANIMATION as $f) {
        $adaptateurs[] = [$f['id'], function () use ($f) { return source_flux_metier($f); }];
    }
    $adaptateurs[] = ['himalayas', function () { return source_himalayas(); }];
    $adaptateurs[] = ['jobicy', function () { return source_jobicy(); }];
    $adaptateurs[] = ['remoteok', function () { return source_remoteok(); }];
    foreach (FLUX_DISTANCE as $f) {
        $adaptateurs[] = [$f['id'], function () use ($f) { return source_flux_distance($f); }];
    }
    // En dernier : la reprise des anciennes fiches ne doit jamais prendre le temps des sources vivantes.
    $adaptateurs[] = ['reprise', function () { return source_reprise(); }];

    $toutes = [];
    $etats = [];
    $enPanne = [];
    foreach ($adaptateurs as [$id, $fn]) {
        if (microtime(true) - $debut > DUREE_MAX - 15) {
            $etats[] = ['id' => $id, 'nom' => $id, 'acces' => 'page_publique', 'couverture' => '', 'statut' => 'erreur', 'derniereVerification' => null, 'nbOffres' => 0, 'message' => 'Pas lue cette fois : temps écoulé.', 'prerequis' => []];
            $enPanne[] = $id;
            continue;
        }
        try {
            if (getenv('KAMI_COLLECTE_SANS_DEPENSE') === '1' && in_array($id, ['theirstack', 'google-jobs-dataforseo', 'google-jobs-serpapi'], true)) {
                $pause = nouvel_etat_source($id, $id, 'api', 'Collecte privée');
                $pause['statut'] = 'non_configuree';
                $pause['message'] = 'Service à crédits en pause pour cette collecte sans dépenses.';
                $res = ['offres' => [], 'etat' => $pause];
            } else {
                $res = $fn();
            }
        } catch (Throwable $e) {
            $res = ['offres' => [], 'etat' => ['id' => $id, 'nom' => $id, 'acces' => 'page_publique', 'couverture' => '', 'statut' => 'erreur', 'derniereVerification' => null, 'nbOffres' => 0, 'message' => 'Lecture impossible pour l’instant (' . substr($e->getMessage(), 0, 120) . ').', 'prerequis' => []]];
        }
        $etats[] = $res['etat'];
        foreach (($res['etats_extra'] ?? []) as $e) {
            $etats[] = $e;
        }
        note($id . ' : ' . $res['etat']['statut'] . ' — ' . $res['etat']['message']);
        if ($res['etat']['statut'] !== 'ok') {
            $enPanne[] = $id;
        }
        foreach ($res['offres'] as $o) {
            $toutes[] = $o;
        }
    }

    $toutes = kami_stabiliser_ids($anciennesOffres, $toutes, $ancien['equivalences'] ?? []);

    // Une fois présente sur KAMI, toute annonce reste conservée indépendamment des API, licences ou quotas d'origine.
    // Elle ne sort que si sa clôture ou son retrait est explicitement constaté (contrôle des liens / authenticité / échéance).
    $presentes = [];
    foreach ($toutes as $o) {
        $presentes[$o['id']] = true;
    }
    foreach ($anciennesOffres as $o) {
        if (!isset($o['id']) || isset($presentes[$o['id']])) {
            continue;
        }
        $o['_texte'] = ($o['titre'] ?? '') . ' ' . ($o['description'] ?? '');
        $o['_fin'] = $suivi[$o['id']]['valableJusqua'] ?? null;
        $o['_absente'] = true;
        $toutes[] = $o;
        $presentes[$o['id']] = true;
    }

    $toutes = chercher_adresses_publiees($toutes);

    // Salaire : sans champ fourni par la source, les phrases du texte complet qui donnent un montant (avant raccourci).
    foreach ($toutes as $i => $o) {
        if (empty($o['salairePublie'])) {
            $p = phrases_salaire((string)($o['_texte'] ?? ''));
            $toutes[$i]['salairePublie'] = $p !== '' ? ['texte' => couper($p, 600), 'source' => 'texte'] : null;
        }
    }
    $fusions = [];
    $toutes = dedoublonner_offres(kami_offres_authentiques($toutes), $fusions);
    foreach ($fusions as $ancienId => $cibleId) {
        if (!isset($suivi[$ancienId])) {
            continue;
        }
        $sAncien = $suivi[$ancienId];
        $sCible = $suivi[$cibleId] ?? [];
        if (!empty($sAncien['premiereVue']) && (empty($sCible['premiereVue']) || strcmp((string)$sAncien['premiereVue'], (string)$sCible['premiereVue']) < 0)) {
            $sCible['premiereVue'] = $sAncien['premiereVue'];
        }
        if (!empty($sAncien['dernierOk']) && (empty($sCible['dernierOk']) || strcmp((string)$sAncien['dernierOk'], (string)$sCible['dernierOk']) > 0)) {
            $sCible['dernierOk'] = $sAncien['dernierOk'];
        }
        if (empty($sCible['valableJusqua']) && !empty($sAncien['valableJusqua'])) {
            $sCible['valableJusqua'] = $sAncien['valableJusqua'];
        }
        $suivi[$cibleId] = $sCible;
    }

    usort($toutes, function ($a, $b) {
        return strcmp((string)($b['datePublication'] ?? ''), (string)($a['datePublication'] ?? '')) ?: strcmp((string)$a['titre'], (string)$b['titre']);
    });
    if (count($toutes) > MAX_OFFRES) {
        // Trop d'annonces : France (outre-mer compris) et Belgique passent d'abord, puis le reste de l'Europe.
        $prio = array_values(array_filter($toutes, function ($o) { return in_array($o['lieu']['codePays'] ?? null, ['FR', 'BE'], true); }));
        $autres = array_values(array_filter($toutes, function ($o) { return !in_array($o['lieu']['codePays'] ?? null, ['FR', 'BE'], true); }));
        $toutes = array_slice(array_merge($prio, $autres), 0, MAX_OFFRES);
        usort($toutes, function ($a, $b) {
            return strcmp((string)($b['datePublication'] ?? ''), (string)($a['datePublication'] ?? '')) ?: strcmp((string)$a['titre'], (string)$b['titre']);
        });
    }

    $maintenant = maintenant();
    $publiques = [];
    $nouveauSuivi = [];
    foreach ($toutes as $o) {
        $o = kami_compacter_offre($o);
        $id = $o['id'];
        $prem = $suivi[$id]['premiereVue'] ?? $maintenant;
        $nouveauSuivi[$id] = ['premiereVue' => $prem, 'valableJusqua' => $o['_fin'] ?? $suivi[$id]['valableJusqua'] ?? null, 'dernierOk' => kami_dernier_ok($o, $suivi[$id]['dernierOk'] ?? null, $maintenant)];
        foreach (array_keys($o) as $k) {
            if ($k[0] === '_') {
                unset($o[$k]);
            }
        }
        $o['dateCollecte'] = $prem;
        $publiques[] = $o;
    }
    unset($toutes);

    // Ne jamais écraser un snapshot valide avec 0 offre : préserver l'état précédent.
    if (empty($publiques) && !empty($anciennesOffres)) {
        $duree = round(microtime(true) - $debut, 1);
        note('garde-fou critique : collecte vide, snapshot précédent conservé (' . count($anciennesOffres) . ' offre(s))');
        ecrire_etat_execution(['enCours' => false, 'debut' => (int)$debut, 'fin' => time(), 'ok' => false]);
        return ['ok' => false, 'maj' => $ancien['maj'] ?? $maintenant, 'duree' => $duree, 'nbOffres' => count($anciennesOffres), 'journal' => $JOURNAL];
    }

    // État des sources : celles de la veille d'abord, puis les autres pistes (inchangées).
    $statique = lire_json($STATIQUE . '/sources_status.json', []);
    $idsVivants = array_column($etats, 'id');
    $autres = [];
    foreach (($statique['sources'] ?? []) as $s) {
        if (!in_array($s['id'] ?? '', $idsVivants, true) && ($s['id'] ?? '') !== 'studios') {
            $autres[] = $s;
        }
    }
    $sourcesFichier = ['version' => 1, 'origine' => 'reelle', 'genereLe' => $maintenant, 'sources' => array_merge($etats, $autres)];
    $offresFichier = ['version' => 1, 'origine' => 'reelle', 'genereLe' => $maintenant, 'offres' => $publiques];

    $duree = round(microtime(true) - $debut, 1);
    note('terminé : ' . count($publiques) . ' annonce(s) en ' . $duree . ' s');
    $snapshot = [
        'version' => 1,
        'maj' => $maintenant,
        'duree' => $duree,
        'offres' => $publiques,
        'sources' => $sourcesFichier['sources'],
        'historique' => kami_historique(kami_historique(lire_json($STATIQUE . '/historique_initial.json', [])['offres'] ?? [], $ancien['historique'] ?? [], []), $anciennesOffres, $publiques),
        'suivi' => $nouveauSuivi,
        'journal' => $JOURNAL,
        '_fusions' => $fusions,
    ];
    unset($anciennesOffres, $publiques, $offresFichier);
    global $SNAPSHOT_BAK;
    if (!empty($ancien['offres'])) {
        ecrire_json($SNAPSHOT_BAK, $ancien);
    }
    try {
        $qualite = kami_publier_catalogue($ancien, $snapshot);
        $ecrit = true;
    } catch (Throwable $e) {
        note($e->getMessage());
        $qualite = [];
        $ecrit = false;
    }
    ecrire_etat_execution(['enCours' => false, 'debut' => (int)$debut, 'fin' => time(), 'ok' => $ecrit]);
    return ['ok' => $ecrit, 'maj' => $maintenant, 'duree' => $duree, 'nbOffres' => $qualite['activesApres'] ?? count($ancien['offres'] ?? []), 'qualite' => $qualite, 'journal' => $JOURNAL];
}

/** Lance la relecture si personne d'autre ne la fait déjà. */
function relire_si_libre(): ?array
{
    global $VERROU;
    preparer_dossier(dirname($VERROU));
    $h = @fopen($VERROU, 'c');
    if ($h === false) {
        return null;
    }
    if (!flock($h, LOCK_EX | LOCK_NB)) {
        fclose($h);
        return null;
    }
    try {
        return relire();
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

// ─── Lecture publique ────────────────────────────────────────────────────────
function etat_public(bool $avecHistorique = true): array
{
    global $STATIQUE;
    $s = kami_charger_catalogue_secours();
    $offres = $s['_actives'] ?? [];
    unset($s['_sourceSecours'], $s['_actives']);
    $exec = lire_etat_execution();
    $enCours = !empty($exec['enCours']) && (time() - (int)($exec['debut'] ?? 0)) < 300;
    if (empty($s['maj'])) {
        return ['ok' => true, 'vide' => true, 'enCours' => $enCours, 'intervalle' => INTERVALLE_FRAIS];
    }
    if (!empty($s['qualite']['incidentOuvert'])) {
        $e = nouvel_etat_source('integrite-catalogue', 'Qualité du catalogue', 'page_publique', 'Couverture des collectes');
        $e['statut'] = 'erreur';
        $e['message'] = ($s['qualite']['aReverifier'] ?? 0) . ' fiches à revérifier. Dernière référence complète conservée.';
        $s['sources'][] = $e;
    }
    $reponse = [
        'ok'         => true,
        'maj'        => $s['maj'],
        'qualite'    => $s['qualite'] ?? null,
        'ageSec'     => max(0, time() - (int)strtotime($s['maj'])),
        'intervalle' => INTERVALLE_FRAIS,
        'enCours'    => $enCours,
        'offres'     => ['version' => 1, 'origine' => 'reelle', 'genereLe' => $s['maj'], 'offres' => $offres],
        'sources'    => ['version' => 1, 'origine' => 'reelle', 'genereLe' => $s['maj'], 'sources' => $s['sources'] ?? []],
    ];
    if ($avecHistorique) {
        $reponse['historique'] = [
            'version' => 1,
            'origine' => 'reelle',
            'genereLe' => $s['maj'],
            'offres' => kami_archives(kami_historique(lire_json($STATIQUE . '/historique_initial.json', [])['offres'] ?? [], $s['historique'] ?? [], $offres), $offres),
        ];
    }
    return $reponse;
}

function reponse_puis_travail(array $reponse, callable $travail): void
{
    ignore_user_abort(true);
    $corps = (string)json_encode($reponse, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('Content-Length: ' . strlen($corps));
    header('Connection: close');
    echo $corps;
    while (ob_get_level() > 0) {
        @ob_end_flush();
    }
    flush();
    if (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
    } elseif (function_exists('litespeed_finish_request')) {
        litespeed_finish_request();
    }
    $travail();
    exit;
}

// ─── Entrée ──────────────────────────────────────────────────────────────────
if (PHP_SAPI === 'cli' && !defined('KAMI_SANS_RUN')) {
    $r = relire_si_libre();
    echo $r === null ? "déjà en cours\n" : ($r['nbOffres'] . " annonce(s), " . $r['duree'] . " s\n");
    exit(0);
}

if (defined('KAMI_SANS_RUN')) {
    return; // audit : seulement les fonctions
}
$a = (string)($_GET['a'] ?? 'etat');

if ($a === 'verifier') {
    sortir(controler_liens_si_libre());
}

if ($a === 'ping') {
    $s = lire_json($SNAPSHOT, []);
    sortir([
        'ok' => true, 'version' => VEILLE_VERSION, 'php' => PHP_VERSION,
        'curl' => function_exists('curl_init'), 'mbstring' => function_exists('mb_strtolower'),
        'motifs' => count(motifs()) > 0, 'maj' => $s['maj'] ?? null,
    ]);
}

if ($a === 'importer') {
    importer_robot();
}

if ($a === 'etat') {
    sortir(etat_public());
}

if ($a === 'rafraichir') {
    $e = etat_public(false);
    $force = ($_GET['force'] ?? '') === '1';
    $age = $e['ageSec'] ?? PHP_INT_MAX;
    $seuil = $force ? INTERVALLE_MANUEL : INTERVALLE_FRAIS;
    if (!empty($e['enCours'])) {
        sortir(['ok' => true, 'demarre' => false, 'raison' => 'en_cours']);
    }
    if ($age < $seuil) {
        sortir(['ok' => true, 'demarre' => false, 'raison' => 'frais', 'ageSec' => $age]);
    }
    reponse_puis_travail(['ok' => true, 'demarre' => true], function () {
        relire_si_libre();
    });
}

if ($a === 'forcer') {
    $jeton = trim((string)@file_get_contents($JETON));
    if ($jeton === '' || !hash_equals($jeton, (string)($_GET['jeton'] ?? ''))) {
        sortir(['ok' => false, 'err' => 'jeton'], 403);
    }
    $r = relire_si_libre();
    sortir($r === null ? ['ok' => false, 'err' => 'deja_en_cours'] : $r);
}

sortir(['ok' => false, 'err' => 'action'], 400);
