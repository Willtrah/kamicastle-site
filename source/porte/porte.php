<?php
declare(strict_types=1);

// Ce contrôleur ne sert aucun fichier du château. Apache conserve leurs gestionnaires habituels.
ini_set('display_errors', '0');
umask(0077);
header('Cache-Control: private, no-store, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('X-Kami-Porte: 1');
try {
    if (($_SERVER['HTTPS'] ?? '') !== 'on') throw new RuntimeException('HTTPS requis');
    $chemin = explode('?', $_SERVER['REQUEST_URI'] ?? '/', 2)[0];
    $methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($chemin === '/sw.js' && in_array($methode, ['GET', 'HEAD'], true)) {
        header('Content-Type: application/javascript; charset=utf-8');
        header('Service-Worker-Allowed: /');
        readfile(__DIR__.'/retrait-sw.js');
        exit;
    }
    $config = json_decode(file_get_contents(__DIR__.'/configuration.json'), true, 8, JSON_THROW_ON_ERROR);
    require __DIR__.'/session.php';
    $heure = kami_heure();
    $sessions = __DIR__.'/sessions';
    $ticket = kami_ticket();
    $admis = $ticket !== null && is_file($sessions.'/'.$ticket.'/'.$heure->format('YmdH'));
    // Clear-Site-Data anonyme KAMI
    if (!$admis && in_array($methode, ['GET','HEAD'], true)) header('Clear-Site-Data: "cache"');
    $porte = $chemin === '/porte-kami.php';
    $chambre = $porte && ($_GET['arrivee'] ?? '') === 'emeraude';
    $message = '';
    if ($methode === 'POST' && $porte) {
        $jeton = $_POST['forme'] ?? null;
        $attendu = $_COOKIE[KAMI_FORME] ?? null;
        if (!is_string($jeton) || !is_string($attendu) || !preg_match('/\A[a-f0-9]{48}\z/', $attendu) || !hash_equals($attendu, $jeton)) {
            http_response_code(403);
            $message = 'La page a expiré. Réessaie avec ce formulaire.';
        } elseif ($admis && ($_POST['sortir'] ?? null) === '1') {
            kami_revoquer($sessions, $ticket);
            kami_cookie(KAMI_SESSION, '', 1);
            kami_cookie(KAMI_FORME, '', 1);
            header('Clear-Site-Data: "cache"');
            header('Location: /porte-kami.php', true, 303);
            exit;
        } elseif (!$admis) {
            if (!kami_essai(__DIR__, $config['sel'], $_SERVER['REMOTE_ADDR'] ?? 'inconnue')) {
                http_response_code(429);
                header('Retry-After: 600');
                $message = 'Trop d’essais. Réessaie dans dix minutes.';
            } else {
                $mot = $_POST['mot'] ?? null;
                if (is_string($mot) && strlen($mot) <= 72 && !str_contains($mot, "\0") && password_verify($mot, $config['empreinte'])) {
                    kami_ouvrir($sessions, $heure);
                    kami_cookie(KAMI_FORME, '', 1);
                    $arrivee = ($_POST['passage'] ?? '') === 'nexus' ? '/porte-kami.php?arrivee=nexus' : '/';
                    if (($_POST['destination'] ?? '') === 'emeraude') $arrivee = '/porte-kami.php?arrivee=emeraude';
                    header('Location: '.$arrivee, true, 303);
                    exit;
                }
                http_response_code(401);
                $message = 'Le mot de passe est incorrect.';
            }
        }
    } elseif (!in_array($methode, ['GET','HEAD'], true) || (!$porte && $chemin !== '/' && !str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'text/html'))) {
        http_response_code(401);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Connexion au château requise.';
        exit;
    } elseif (!$admis) {
        http_response_code(401);
    }
    if ($admis && $chambre && in_array($methode, ['GET', 'HEAD'], true)) {
        $salle = file_get_contents(__DIR__.'/chambre-emeraude.html');
        if ($salle === false) throw new RuntimeException('Salle indisponible');
        $nonce = base64_encode(random_bytes(24));
        header("Content-Security-Policy: default-src 'none'; script-src 'nonce-".$nonce."'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
        header('Content-Type: text/html; charset=utf-8');
        if ($methode === 'GET') echo str_replace('__KAMI_NONCE__', $nonce, $salle);
        exit;
    }
    // Réutiliser le jeton d'un autre onglet tant que son cookie est valide.
    $forme = $_COOKIE[KAMI_FORME] ?? null;
    if (!is_string($forme) || !preg_match('/\A[a-f0-9]{48}\z/', $forme)) {
        $forme = bin2hex(random_bytes(24));
        kami_cookie(KAMI_FORME, $forme, time()+1800);
    }
    header('Content-Type: text/html; charset=utf-8');
    require __DIR__.'/page.php';
} catch (Throwable $e) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'La porte est temporairement indisponible.';
}
