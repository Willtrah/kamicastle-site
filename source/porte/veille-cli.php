<?php
declare(strict_types=1);

// Tâche privée du compte cPanel. Réutilise le verrou, les sources et les filtres de la veille.
if (PHP_SAPI !== 'cli') exit(1);
$etat = json_decode(file_get_contents(__DIR__.'/etat.json'), true, 8, JSON_THROW_ON_ERROR);
$web = $etat['racine'];
// Pendant la préparation ou après le retrait, le collecteur GitHub existant reste responsable.
if (!is_file($web.'/porte-kami.php') || !str_starts_with((string)file_get_contents($web.'/.htaccess'), "# BEGIN KAMI PORTE 1\n")) exit(0);
define('KAMI_SANS_RUN', true);
require $web.'/veille/veille.php';
if (relire_si_libre() === null) exit(0);
controler_liens_si_libre();
$offres = etat_public()['offres'] ?? null;
if (!is_array($offres) || !is_array($offres['offres'] ?? null)) throw new RuntimeException('Catalogue indisponible');
$dir = $web.'/data';
$temp = tempnam($dir, 'offres-');
if ($temp === false) throw new RuntimeException('Écriture indisponible');
try {
    $data = json_encode($offres, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    if (file_put_contents($temp, $data) !== strlen($data) || !chmod($temp,0644) || !rename($temp, $dir.'/offres.json')) {
        throw new RuntimeException('Catalogue de secours conservé');
    }
} finally { if (file_exists($temp)) unlink($temp); }
