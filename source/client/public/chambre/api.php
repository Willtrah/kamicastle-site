<?php
/**
 * La chambre de Kami — petit serveur de contenu.
 *
 * Ce fichier garde ce que Joanna ajoute elle-même : textes, ambiance, mur d'œuvres,
 * commissions et carnet privé. Tout est stocké À CÔTÉ du site (dossier kami_prive et
 * dossier medias), jamais dans les fichiers qu'une mise en ligne remplace : une
 * nouvelle version du site n'efface donc rien de ce qu'elle a posé.
 *
 * Une seule page, aucune dépendance. Les actions d'écriture exigent la clé de la
 * chambre (en-tête X-Kami-Cle).
 */
declare(strict_types=1);

// ─── Chemins ─────────────────────────────────────────────────────────────────
$RACINE = __DIR__;                                                    // .../public_html/chambre
$DOC    = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__)), '/\\');
$PRIVE  = dirname($DOC) . '/kami_prive';                              // hors du web

// Bac d'essai : n'existe que si le fichier bac_test.flag a été posé à la main.
$BAC = '';
if (is_file($PRIVE . '/bac_test.flag') && (($_SERVER['HTTP_X_KAMI_BAC'] ?? '') === 'test')) {
    $BAC = '_test';
}
$CONTENU_FICHIER = $PRIVE . '/contenu' . $BAC . '.json';
$PRIVE_FICHIER   = $PRIVE . '/carnet' . $BAC . '.json';
$CLE_FICHIER     = $PRIVE . '/cle' . $BAC . '.json';
$ESSAIS_FICHIER  = $PRIVE . '/essais' . $BAC . '.json';
$VERROU_FICHIER  = $PRIVE . '/verrou' . $BAC . '.lock';
$IDEES_FICHIER   = $PRIVE . '/idees' . $BAC . '.json';
$SAUVEGARDES     = $PRIVE . '/sauvegardes' . $BAC;
$CORBEILLE       = $PRIVE . '/corbeille' . $BAC;
$MEDIAS_NOM      = 'medias' . $BAC;
$MEDIAS          = $RACINE . '/' . $MEDIAS_NOM;

const PALETTES   = ['nuit', 'sakura', 'elfique', 'braise', 'aurore', 'argent'];
const CATEGORIES = ['dessin', 'cosplay', 'animation', 'wip', 'medieval', 'vie', 'autre'];
const MAX_ELEMENTS = 400;
const QUOTA_OCTETS = 600 * 1024 * 1024;

// ─── Utilitaires ─────────────────────────────────────────────────────────────
function sortir(array $donnees, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
    exit;
}

function preparer_dossier(string $chemin, int $mode = 0755): void
{
    if (!is_dir($chemin)) {
        @mkdir($chemin, $mode, true);
    }
}

function lire_json(string $chemin, mixed $defaut): mixed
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

function ecrire_json(string $chemin, mixed $donnees): void
{
    preparer_dossier(dirname($chemin), 0750);
    $tmp = $chemin . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $ok = @file_put_contents($tmp, json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), LOCK_EX);
    if ($ok === false) {
        @unlink($tmp);
        sortir(['ok' => false, 'err' => 'ecriture'], 500);
    }
    @rename($tmp, $chemin);
}

/** Exécute une lecture-modification-écriture sans que deux enregistrements se marchent dessus. */
function avec_verrou(callable $f): mixed
{
    global $VERROU_FICHIER;
    preparer_dossier(dirname($VERROU_FICHIER), 0750);
    $h = fopen($VERROU_FICHIER, 'c');
    if ($h === false) {
        return $f();
    }
    flock($h, LOCK_EX);
    try {
        return $f();
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

function corps_json(): array
{
    $brut = file_get_contents('php://input');
    if ($brut === false || $brut === '') {
        return [];
    }
    if (strlen($brut) > 400000) {
        sortir(['ok' => false, 'err' => 'trop_gros'], 413);
    }
    $j = json_decode($brut, true);
    return is_array($j) ? $j : [];
}

function texte(mixed $v, int $max, bool $multiligne = false): string
{
    if (!is_string($v)) {
        return '';
    }
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    // On retire les caractères de contrôle ; les emojis composés (liaison invisible) restent intacts.
    $v = preg_replace($multiligne ? '/[^\P{Cc}\n]+/u' : '/\p{Cc}+/u', '', $v) ?? '';
    $v = trim($v);
    return mb_substr($v, 0, $max);
}

function lien(mixed $v): string
{
    $v = texte($v, 300);
    if ($v === '') {
        return '';
    }
    if (!preg_match('~^https?://~i', $v)) {
        $v = 'https://' . $v;
    }
    return filter_var($v, FILTER_VALIDATE_URL) ? $v : '';
}

function courriel(mixed $v): string
{
    $v = texte($v, 160);
    return ($v !== '' && filter_var($v, FILTER_VALIDATE_EMAIL)) ? $v : '';
}

/** Même normalisation côté script de création de clé (scripts/chambre-cle.mjs). */
function normaliser_cle(string $s): string
{
    $s = mb_strtolower(trim($s));
    $s = strtr($s, [
        'à' => 'a', 'â' => 'a', 'ä' => 'a', 'ç' => 'c', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ÿ' => 'y',
        'œ' => 'oe', 'æ' => 'ae',
    ]);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return trim($s, '-');
}

// ─── Clé de la chambre ───────────────────────────────────────────────────────
function empreinte_cle(string $cle, string $selHex, int $tours): string
{
    return hash_pbkdf2('sha256', normaliser_cle($cle), (string)hex2bin($selHex), $tours, 64, false);
}

function exiger_cle(): void
{
    global $CLE_FICHIER, $ESSAIS_FICHIER;
    $ip = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '0') . '|kami');
    $essais = lire_json($ESSAIS_FICHIER, []);
    $maintenant = time();
    foreach ($essais as $k => $e) {
        if (!is_array($e) || ($maintenant - (int)($e['t'] ?? 0)) > 900) {
            unset($essais[$k]);
        }
    }
    if ((int)($essais[$ip]['n'] ?? 0) >= 6) {
        sortir(['ok' => false, 'err' => 'patience', 'attente' => 900 - ($maintenant - (int)$essais[$ip]['t'])], 429);
    }
    $cfg = lire_json($CLE_FICHIER, null);
    if (!is_array($cfg) || empty($cfg['hash']) || empty($cfg['sel'])) {
        sortir(['ok' => false, 'err' => 'non_configure'], 503);
    }
    $fournie = (string)($_SERVER['HTTP_X_KAMI_CLE'] ?? '');
    $bon = $fournie !== '' && hash_equals((string)$cfg['hash'], empreinte_cle($fournie, (string)$cfg['sel'], (int)($cfg['tours'] ?? 200000)));
    if (!$bon) {
        $essais[$ip] = ['n' => (int)($essais[$ip]['n'] ?? 0) + 1, 't' => $maintenant];
        ecrire_json($ESSAIS_FICHIER, $essais);
        usleep(350000);
        sortir(['ok' => false, 'err' => 'cle'], 401);
    }
    if (isset($essais[$ip])) {
        unset($essais[$ip]);
        ecrire_json($ESSAIS_FICHIER, $essais);
    }
}

// ─── Contenu ─────────────────────────────────────────────────────────────────
/** Palette sur mesure : quatre couleurs #rrggbb (principale, vive, douce, d'appoint) et un nom court ; sinon null. */
function palette_perso(mixed $v): ?array
{
    if (!is_array($v)) {
        return null;
    }
    $r = [];
    foreach (['cool', 'hot', 'warm', 'violet'] as $k) {
        $h = $v[$k] ?? null;
        if (!is_string($h) || !preg_match('/^#[0-9a-f]{6}$/i', $h)) {
            return null;
        }
        $r[$k] = strtolower($h);
    }
    $nom = texte($v['nom'] ?? '', 40);
    return ['nom' => $nom !== '' ? $nom : 'Sur mesure'] + $r;
}

function contenu_defaut(): array
{
    return [
        'v' => 1,
        'maj' => null,
        'site' => [
            'nom' => 'Kami',
            'accroche' => 'Animatrice 2D cut-out · artiste · cosplayeuse',
            'bio' => '',
            'dispo' => '',
            'liens' => [
                'instagram' => 'https://www.instagram.com/kamikami_art_cos/',
                'linkedin' => '', 'email' => '', 'reel' => '', 'portfolio' => '',
            ],
        ],
        'theme' => ['palette' => 'nuit', 'mode' => '', 'nexus' => 'rouge', 'perso' => null, 'fond' => 'ciel', 'photo' => ''],
        'textes' => [],
        'commissions' => ['ouvert' => false, 'intro' => '', 'tarifs' => [], 'conditions' => '', 'places' => ''],
        'mur' => [],
    ];
}

function lire_contenu(): array
{
    global $CONTENU_FICHIER;
    $c = lire_json($CONTENU_FICHIER, []);
    $d = contenu_defaut();
    if (!is_array($c)) {
        return $d;
    }
    $c['site'] = array_replace_recursive($d['site'], is_array($c['site'] ?? null) ? $c['site'] : []);
    $c['theme'] = array_replace($d['theme'], is_array($c['theme'] ?? null) ? $c['theme'] : []);
    $c['commissions'] = array_replace($d['commissions'], is_array($c['commissions'] ?? null) ? $c['commissions'] : []);
    $c['textes'] = is_array($c['textes'] ?? null) ? $c['textes'] : [];
    $c['mur'] = array_values(is_array($c['mur'] ?? null) ? $c['mur'] : []);
    $c['v'] = 1;
    $c['maj'] = $c['maj'] ?? null;
    return $c;
}

function ecrire_contenu(array &$c): void
{
    global $CONTENU_FICHIER, $SAUVEGARDES;
    $c['maj'] = gmdate('c');
    // Filet de sécurité : on garde les 20 dernières versions.
    if (is_file($CONTENU_FICHIER)) {
        preparer_dossier($SAUVEGARDES, 0750);
        @copy($CONTENU_FICHIER, $SAUVEGARDES . '/contenu-' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(2)) . '.json');
        $anciennes = glob($SAUVEGARDES . '/contenu-*.json') ?: [];
        sort($anciennes);
        foreach (array_slice($anciennes, 0, max(0, count($anciennes) - 20)) as $vieille) {
            @unlink($vieille);
        }
    }
    ecrire_json($CONTENU_FICHIER, $c);
}

function vue_publique(array $c): array
{
    $c['mur'] = array_values(array_filter($c['mur'], fn($m) => !empty($m['public'])));
    return $c;
}

function appliquer_site(array $c, array $p): array
{
    if (isset($p['site']) && is_array($p['site'])) {
        $s = $p['site'];
        foreach (['nom' => 60, 'accroche' => 160, 'dispo' => 200] as $k => $max) {
            if (array_key_exists($k, $s)) {
                $c['site'][$k] = texte($s[$k], $max);
            }
        }
        if (array_key_exists('bio', $s)) {
            $c['site']['bio'] = texte($s['bio'], 3000, true);
        }
        if (isset($s['liens']) && is_array($s['liens'])) {
            foreach (['instagram', 'linkedin', 'reel', 'portfolio'] as $k) {
                if (array_key_exists($k, $s['liens'])) {
                    $c['site']['liens'][$k] = lien($s['liens'][$k]);
                }
            }
            if (array_key_exists('email', $s['liens'])) {
                $c['site']['liens']['email'] = courriel($s['liens']['email']);
            }
        }
    }
    if (isset($p['theme']) && is_array($p['theme'])) {
        // La palette sur mesure d'abord : un même envoi peut la créer et la choisir.
        if (array_key_exists('perso', $p['theme'])) {
            $c['theme']['perso'] = palette_perso($p['theme']['perso']);
        }
        $pal = $p['theme']['palette'] ?? null;
        if (is_string($pal) && (in_array($pal, PALETTES, true) || ($pal === 'perso' && !empty($c['theme']['perso'])))) {
            $c['theme']['palette'] = $pal;
        }
        if (($c['theme']['palette'] ?? '') === 'perso' && empty($c['theme']['perso'])) {
            $c['theme']['palette'] = 'nuit';
        }
        if (array_key_exists('mode', $p['theme']) && in_array($p['theme']['mode'], ['', 'dark', 'light'], true)) {
            $c['theme']['mode'] = $p['theme']['mode'];
        }
        if (isset($p['theme']['nexus']) && in_array($p['theme']['nexus'], ['rouge', 'bleu'], true)) {
            $c['theme']['nexus'] = $p['theme']['nexus'];
        }
        // L'image de fond (créée par Kami avec Higgsfield, ou une image du mur) : un fichier des médias du site.
        if (array_key_exists('photo', $p['theme'])) {
            global $MEDIAS, $MEDIAS_NOM;
            $ph = is_string($p['theme']['photo']) ? $p['theme']['photo'] : '';
            if ($ph === '' || (preg_match('~^' . preg_quote($MEDIAS_NOM, '~') . '/([a-z0-9_-]{1,80}\.(?:webp|jpe?g|png))$~', $ph, $m) && is_file($MEDIAS . '/' . $m[1]))) {
                $c['theme']['photo'] = $ph;
            }
        }
        // Tout identifiant de décor (shared/decors.ts) : un décor ajouté côté site n'a pas besoin de toucher ce script.
        if (isset($p['theme']['fond']) && is_string($p['theme']['fond']) && preg_match('/^[a-z0-9][a-z0-9-]{0,29}$/', $p['theme']['fond'])) {
            $c['theme']['fond'] = $p['theme']['fond'];
        }
    }
    if (isset($p['textes']) && is_array($p['textes'])) {
        foreach ($p['textes'] as $cle => $val) {
            $cle = (string)$cle;
            if (!preg_match('/^[a-z0-9][a-z0-9._-]{0,48}$/', $cle)) {
                continue;
            }
            if ($val === null || $val === '') {
                unset($c['textes'][$cle]);
            } else {
                $c['textes'][$cle] = texte($val, 400);
            }
        }
        if (count($c['textes']) > 120) {
            $c['textes'] = array_slice($c['textes'], -120, null, true);
        }
    }
    if (isset($p['commissions']) && is_array($p['commissions'])) {
        $m = $p['commissions'];
        if (array_key_exists('ouvert', $m)) {
            $c['commissions']['ouvert'] = (bool)$m['ouvert'];
        }
        if (array_key_exists('intro', $m)) {
            $c['commissions']['intro'] = texte($m['intro'], 800, true);
        }
        if (array_key_exists('conditions', $m)) {
            $c['commissions']['conditions'] = texte($m['conditions'], 1500, true);
        }
        if (array_key_exists('places', $m)) {
            $c['commissions']['places'] = texte($m['places'], 60);
        }
        if (isset($m['tarifs']) && is_array($m['tarifs'])) {
            $tarifs = [];
            foreach (array_slice($m['tarifs'], 0, 20) as $t) {
                if (!is_array($t)) {
                    continue;
                }
                $titre = texte($t['titre'] ?? '', 80);
                if ($titre === '') {
                    continue;
                }
                $tarifs[] = [
                    'id' => preg_match('/^[a-z0-9]{4,16}$/', (string)($t['id'] ?? '')) ? (string)$t['id'] : bin2hex(random_bytes(4)),
                    'titre' => $titre,
                    'prix' => texte($t['prix'] ?? '', 30),
                    'note' => texte($t['note'] ?? '', 160),
                ];
            }
            $c['commissions']['tarifs'] = $tarifs;
        }
    }
    return $c;
}

// ─── Mur d'œuvres ────────────────────────────────────────────────────────────
function taille_dossier(string $dir): int
{
    $total = 0;
    foreach (glob($dir . '/*') ?: [] as $f) {
        if (is_file($f)) {
            $total += (int)filesize($f);
        }
    }
    return $total;
}

function ecrire_htaccess_medias(string $dir): void
{
    $f = $dir . '/.htaccess';
    if (is_file($f)) {
        return;
    }
    @file_put_contents($f, <<<'HT'
Options -Indexes -ExecCGI
<FilesMatch "\.(php|phtml|php[0-9]|phar|pl|py|cgi|sh)$">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
  </IfModule>
</FilesMatch>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresDefault "access plus 1 year"
</IfModule>
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
HT);
}

function charger_image(string $chemin, string $mime): ?GdImage
{
    $img = match ($mime) {
        'image/jpeg' => @imagecreatefromjpeg($chemin),
        'image/png'  => @imagecreatefrompng($chemin),
        'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($chemin) : false,
        'image/gif'  => @imagecreatefromgif($chemin),
        default      => false,
    };
    if (!$img) {
        return null;
    }
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $exif = @exif_read_data($chemin);
        $o = (int)($exif['Orientation'] ?? 1);
        $angle = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
        if ($angle !== 0) {
            $r = imagerotate($img, $angle, 0);
            if ($r) {
                $img = $r;
            }
        }
    }
    return $img;
}

function reduire(GdImage $img, int $maxCote): GdImage
{
    $w = imagesx($img);
    $h = imagesy($img);
    $plus = max($w, $h);
    if ($plus <= $maxCote) {
        return $img;
    }
    $k = $maxCote / $plus;
    $n = imagescale($img, max(1, (int)round($w * $k)), max(1, (int)round($h * $k)), IMG_BICUBIC);
    return $n ?: $img;
}

/** Écrit l'image en WebP (ou JPEG si WebP indisponible) et renvoie [nom, largeur, hauteur]. */
function enregistrer_image(GdImage $img, string $dir, string $base, int $qualite): array
{
    imagepalettetotruecolor($img);
    imagealphablending($img, false);
    imagesavealpha($img, true);
    $w = imagesx($img);
    $h = imagesy($img);
    if (function_exists('imagewebp')) {
        $nom = $base . '.webp';
        if (@imagewebp($img, $dir . '/' . $nom, $qualite)) {
            return [$nom, $w, $h];
        }
    }
    // Repli JPEG : fond blanc sous la transparence.
    $fond = imagecreatetruecolor($w, $h);
    imagefill($fond, 0, 0, imagecolorallocate($fond, 255, 255, 255));
    imagecopy($fond, $img, 0, 0, 0, 0, $w, $h);
    $nom = $base . '.jpg';
    imagejpeg($fond, $dir . '/' . $nom, $qualite);
    return [$nom, $w, $h];
}

function traiter_televersement(array $c): array
{
    global $MEDIAS, $MEDIAS_NOM;
    if (count($c['mur']) >= MAX_ELEMENTS) {
        sortir(['ok' => false, 'err' => 'mur_plein'], 400);
    }
    if (empty($_FILES['fichier']) || !is_array($_FILES['fichier']) || ($_FILES['fichier']['error'] ?? 4) !== UPLOAD_ERR_OK) {
        sortir(['ok' => false, 'err' => 'aucun_fichier', 'code' => (int)($_FILES['fichier']['error'] ?? 4)], 400);
    }
    $f = $_FILES['fichier'];
    if (!is_uploaded_file($f['tmp_name'])) {
        sortir(['ok' => false, 'err' => 'fichier_invalide'], 400);
    }
    preparer_dossier($MEDIAS, 0755);
    ecrire_htaccess_medias($MEDIAS);
    if (taille_dossier($MEDIAS) + (int)$f['size'] > QUOTA_OCTETS) {
        sortir(['ok' => false, 'err' => 'quota'], 507);
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    $id = bin2hex(random_bytes(6));
    $base = bin2hex(random_bytes(8));
    $item = [
        'id' => $id, 'type' => 'image', 'fichier' => '', 'mini' => '', 'w' => 0, 'h' => 0,
        'titre' => texte($_POST['titre'] ?? '', 120),
        'cat' => in_array($_POST['cat'] ?? '', CATEGORIES, true) ? $_POST['cat'] : 'autre',
        'public' => ($_POST['public'] ?? '1') !== '0',
        'date' => gmdate('c'),
    ];

    if (in_array($mime, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true)) {
        $dims = @getimagesize($f['tmp_name']);
        if (!$dims || $dims[0] < 1 || $dims[1] < 1 || $dims[0] * $dims[1] > 50000000) {
            sortir(['ok' => false, 'err' => 'image_invalide'], 400);
        }
        if ($mime === 'image/gif') {
            if ((int)$f['size'] > 14 * 1024 * 1024) {
                sortir(['ok' => false, 'err' => 'trop_gros'], 413);
            }
            $nomGif = $base . '.gif';
            move_uploaded_file($f['tmp_name'], $MEDIAS . '/' . $nomGif);
            $item['type'] = 'gif';
            $item['fichier'] = $MEDIAS_NOM . '/' . $nomGif;
            $item['w'] = $dims[0];
            $item['h'] = $dims[1];
            $img = charger_image($MEDIAS . '/' . $nomGif, 'image/gif');
            if ($img) {
                [$nomMini] = enregistrer_image(reduire($img, 640), $MEDIAS, $base . '_m', 80);
                $item['mini'] = $MEDIAS_NOM . '/' . $nomMini;
            }
        } else {
            if ((int)$f['size'] > 30 * 1024 * 1024) {
                sortir(['ok' => false, 'err' => 'trop_gros'], 413);
            }
            $img = charger_image($f['tmp_name'], $mime);
            if (!$img) {
                sortir(['ok' => false, 'err' => 'image_illisible'], 400);
            }
            [$nom, $w, $h] = enregistrer_image(reduire($img, 2000), $MEDIAS, $base, 86);
            [$nomMini] = enregistrer_image(reduire($img, 640), $MEDIAS, $base . '_m', 80);
            $item['fichier'] = $MEDIAS_NOM . '/' . $nom;
            $item['mini'] = $MEDIAS_NOM . '/' . $nomMini;
            $item['w'] = $w;
            $item['h'] = $h;
        }
    } elseif (in_array($mime, ['video/mp4', 'video/webm', 'video/quicktime'], true)) {
        if ((int)$f['size'] > 60 * 1024 * 1024) {
            sortir(['ok' => false, 'err' => 'trop_gros'], 413);
        }
        $ext = $mime === 'video/webm' ? 'webm' : 'mp4';
        $nomVideo = $base . '.' . $ext;
        move_uploaded_file($f['tmp_name'], $MEDIAS . '/' . $nomVideo);
        $item['type'] = 'video';
        $item['fichier'] = $MEDIAS_NOM . '/' . $nomVideo;
        $item['w'] = max(0, (int)($_POST['w'] ?? 0));
        $item['h'] = max(0, (int)($_POST['h'] ?? 0));
        if (!empty($_FILES['mini']) && ($_FILES['mini']['error'] ?? 4) === UPLOAD_ERR_OK) {
            $mimeMini = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['mini']['tmp_name']) ?: '';
            $imgMini = in_array($mimeMini, ['image/jpeg', 'image/png', 'image/webp'], true) ? charger_image($_FILES['mini']['tmp_name'], $mimeMini) : null;
            if ($imgMini) {
                [$nomMini, $mw, $mh] = enregistrer_image(reduire($imgMini, 900), $MEDIAS, $base . '_m', 80);
                $item['mini'] = $MEDIAS_NOM . '/' . $nomMini;
                if ($item['w'] === 0) {
                    $item['w'] = $mw;
                    $item['h'] = $mh;
                }
            }
        }
    } else {
        sortir(['ok' => false, 'err' => 'type_refuse', 'mime' => $mime], 415);
    }
    return $item;
}

function mettre_a_la_corbeille(array $item): void
{
    global $RACINE, $CORBEILLE;
    preparer_dossier($CORBEILLE, 0750);
    foreach (['fichier', 'mini'] as $cle) {
        $rel = (string)($item[$cle] ?? '');
        if ($rel === '' || !preg_match('~^medias(_test)?/[a-f0-9_]+\.(webp|jpg|gif|mp4|webm)$~', $rel)) {
            continue;
        }
        $src = $RACINE . '/' . $rel;
        if (is_file($src)) {
            @rename($src, $CORBEILLE . '/' . gmdate('Ymd-His') . '-' . basename($rel));
        }
    }
    // Vide ce qui date de plus de 60 jours.
    foreach (glob($CORBEILLE . '/*') ?: [] as $vieux) {
        if (is_file($vieux) && filemtime($vieux) < time() - 60 * 86400) {
            @unlink($vieux);
        }
    }
}

// ─── Aiguillage ──────────────────────────────────────────────────────────────
$action = (string)($_GET['a'] ?? '');
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'ping') {
    sortir(['ok' => true, 'v' => 1, 'bac' => $BAC !== '', 'php' => PHP_VERSION]);
}

if ($action === 'contenu' && $methode === 'GET') {
    sortir(['ok' => true, 'contenu' => vue_publique(lire_contenu())]);
}

if ($methode !== 'POST' && $methode !== 'GET') {
    sortir(['ok' => false, 'err' => 'methode'], 405);
}

// Tout le reste demande la clé.
if (!in_array($action, ['lettre-proposer', 'candidatures_file', 'boite_bilan', 'boite_question', 'boite_etat', 'boite_connecter', 'boite_deconnecter', 'boite_lister', 'boite_lire', 'candidature', 'ouvrir', 'sauver', 'mur_maj', 'televerser', 'supprimer', 'carnet_sauver', 'changer_cle', 'idees', 'idee_ajouter', 'idee_maj'], true)) {
    sortir(['ok' => false, 'err' => 'inconnu'], 404);
}
if ($methode !== 'POST') {
    sortir(['ok' => false, 'err' => 'methode'], 405);
}
exiger_cle();

switch ($action) {
    case 'lettre-proposer':
        require_once __DIR__ . '/lettre-assistante.php';
        sortir(lettre_proposer(corps_json()));

    case 'candidatures_file':
        require_once __DIR__ . '/candidatures-file.php';
        candidature_file_action();

    case 'boite_bilan':
    case 'boite_question':
    case 'boite_etat':
    case 'boite_connecter':
    case 'boite_deconnecter':
    case 'boite_lister':
    case 'boite_lire':
        require_once __DIR__ . '/boite.php';
        boite_action($action);

    case 'candidature':
        require_once __DIR__ . '/candidature.php';
        candidature_envoyer();

    case 'ouvrir':
        $candidatures = [];
        if ($BAC === '') {
            try {
                require_once __DIR__ . '/candidature.php';
                $candidatures = candidature_historique_serveur($PRIVE);
            } catch (Throwable $e) {
                $candidatures = [];
            }
        }
        sortir(['ok' => true, 'contenu' => lire_contenu(), 'carnet' => lire_json($PRIVE_FICHIER, ['notes' => []]), 'idees' => lire_json($IDEES_FICHIER, []), 'candidatures' => $candidatures]);

    case 'sauver':
        $p = corps_json();
        $res = avec_verrou(function () use ($p) {
            $c = appliquer_site(lire_contenu(), $p);
            ecrire_contenu($c);
            return $c;
        });
        sortir(['ok' => true, 'contenu' => $res]);

    case 'mur_maj':
        $p = corps_json();
        $res = avec_verrou(function () use ($p) {
            $c = lire_contenu();
            if (isset($p['items']) && is_array($p['items'])) {
                foreach ($c['mur'] as &$m) {
                    $e = $p['items'][$m['id']] ?? null;
                    if (!is_array($e)) {
                        continue;
                    }
                    if (array_key_exists('titre', $e)) {
                        $m['titre'] = texte($e['titre'], 120);
                    }
                    if (isset($e['cat']) && in_array($e['cat'], CATEGORIES, true)) {
                        $m['cat'] = $e['cat'];
                    }
                    if (array_key_exists('public', $e)) {
                        $m['public'] = (bool)$e['public'];
                    }
                }
                unset($m);
            }
            if (isset($p['ordre']) && is_array($p['ordre'])) {
                $parId = [];
                foreach ($c['mur'] as $m) {
                    $parId[$m['id']] = $m;
                }
                $nouveau = [];
                foreach ($p['ordre'] as $id) {
                    if (is_string($id) && isset($parId[$id])) {
                        $nouveau[] = $parId[$id];
                        unset($parId[$id]);
                    }
                }
                $c['mur'] = array_merge($nouveau, array_values($parId));
            }
            ecrire_contenu($c);
            return $c;
        });
        sortir(['ok' => true, 'contenu' => $res]);

    case 'televerser':
        $res = avec_verrou(function () {
            $c = lire_contenu();
            $item = traiter_televersement($c);
            array_unshift($c['mur'], $item);
            ecrire_contenu($c);
            return [$c, $item];
        });
        sortir(['ok' => true, 'item' => $res[1], 'contenu' => $res[0]]);

    case 'supprimer':
        $p = corps_json();
        $id = (string)($p['id'] ?? '');
        $res = avec_verrou(function () use ($id) {
            $c = lire_contenu();
            $reste = [];
            foreach ($c['mur'] as $m) {
                if (($m['id'] ?? '') === $id) {
                    mettre_a_la_corbeille($m);
                } else {
                    $reste[] = $m;
                }
            }
            $c['mur'] = $reste;
            ecrire_contenu($c);
            return $c;
        });
        sortir(['ok' => true, 'contenu' => $res]);

    case 'carnet_sauver':
        $p = corps_json();
        $notes = [];
        foreach (array_slice(is_array($p['notes'] ?? null) ? $p['notes'] : [], 0, 200) as $n) {
            if (!is_array($n)) {
                continue;
            }
            $notes[] = [
                'id' => preg_match('/^[a-z0-9]{4,16}$/', (string)($n['id'] ?? '')) ? (string)$n['id'] : bin2hex(random_bytes(4)),
                'texte' => texte($n['texte'] ?? '', 4000, true),
                'fait' => !empty($n['fait']),
                'maj' => gmdate('c'),
            ];
        }
        avec_verrou(function () use ($notes, $PRIVE_FICHIER) {
            ecrire_json($PRIVE_FICHIER, ['notes' => $notes]);
        });
        sortir(['ok' => true, 'carnet' => ['notes' => $notes]]);

    case 'idees':
        sortir(['ok' => true, 'idees' => lire_json($IDEES_FICHIER, [])]);

    case 'idee_ajouter':
        $p = corps_json();
        $t = texte($p['texte'] ?? '', 3000, true);
        if ($t === '') {
            sortir(['ok' => false, 'err' => 'vide'], 400);
        }
        $idee = [
            'id' => bin2hex(random_bytes(5)),
            'texte' => $t,
            'source' => (($p['source'] ?? '') === 'voix') ? 'voix' : 'clavier',
            'date' => gmdate('c'),
            'fait' => false,
        ];
        $toutes = avec_verrou(function () use ($idee, $IDEES_FICHIER) {
            $liste = lire_json($IDEES_FICHIER, []);
            array_unshift($liste, $idee);
            $liste = array_slice($liste, 0, 500);
            ecrire_json($IDEES_FICHIER, $liste);
            return $liste;
        });
        sortir(['ok' => true, 'idee' => $idee, 'idees' => $toutes]);

    case 'idee_maj':
        $p = corps_json();
        $id = (string)($p['id'] ?? '');
        $toutes = avec_verrou(function () use ($id, $p, $IDEES_FICHIER) {
            $liste = lire_json($IDEES_FICHIER, []);
            $nouvelle = [];
            foreach ($liste as $i) {
                if (($i['id'] ?? '') === $id) {
                    if (!empty($p['supprimer'])) {
                        continue;
                    }
                    if (array_key_exists('fait', $p)) {
                        $i['fait'] = (bool)$p['fait'];
                    }
                }
                $nouvelle[] = $i;
            }
            ecrire_json($IDEES_FICHIER, $nouvelle);
            return $nouvelle;
        });
        sortir(['ok' => true, 'idees' => $toutes]);

    case 'changer_cle':
        $p = corps_json();
        $nouvelle = (string)($p['nouvelle'] ?? '');
        if (mb_strlen(normaliser_cle($nouvelle)) < 8) {
            sortir(['ok' => false, 'err' => 'cle_trop_courte'], 400);
        }
        $sel = bin2hex(random_bytes(16));
        $tours = 200000;
        ecrire_json($CLE_FICHIER, ['sel' => $sel, 'tours' => $tours, 'hash' => empreinte_cle($nouvelle, $sel, $tours), 'maj' => gmdate('c')]);
        sortir(['ok' => true]);
}

sortir(['ok' => false, 'err' => 'inconnu'], 404);
