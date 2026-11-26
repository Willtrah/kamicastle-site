<?php
declare(strict_types=1);
// Ce fichier est installé hors racine publique. La variable d'environnement exclut les connecteurs facturables.
if (PHP_SAPI !== 'cli') exit(1);
$conf = json_decode(file_get_contents(__DIR__.'/etat.json'),true,8,JSON_THROW_ON_ERROR);
$root = $conf['racine'];
if (!is_file($root.'/porte-kami.php') || !str_contains((string)file_get_contents($root.'/.htaccess'),'# BEGIN KAMI PORTE 1')) exit(1);
putenv('KAMI_COLLECTE_SANS_DEPENSE=1');
$_SERVER['DOCUMENT_ROOT'] = $root;
define('KAMI_SANS_RUN',true);
require $root.'/veille/veille.php';
$r = relire_si_libre();
if ($r === null) exit(0);
if (empty($r['ok'])) throw new RuntimeException('Collecte privée inachevée. Consulter le journal de la veille.');
$c = controler_liens_si_libre();
$publication = kami_verifier_publication();
require_once __DIR__.'/suivre-archives.php';
$archives = kami_suivre_archives();
$preuve = ['archives'=>$archives,'publication'=>$publication,'date'=>maintenant(),'collecte'=>$r['maj'],'actives'=>$publication['actives'],'controle'=>$c['ok'] ?? false,
    'qualite'=>$r['qualite'] ?? [],'sansConnecteurPayant'=>true];
if (!ecrire_json($PRIVE.'/dernier-cron.json',$preuve) || empty($c['ok'])) exit(1);
