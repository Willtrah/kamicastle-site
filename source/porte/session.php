<?php
declare(strict_types=1);

const KAMI_SESSION = '__Host-Kami';
const KAMI_FORME = '__Host-KamiForme';

function kami_cookie(string $nom, string $valeur, int $fin): void {
    if (!setcookie($nom, $valeur, [
        'expires' => $fin, 'path' => '/', 'secure' => true,
        'httponly' => true, 'samesite' => 'Lax',
    ])) throw new RuntimeException('Cookie indisponible');
}

function kami_heure(): DateTimeImmutable {
    $heure = $_SERVER['KAMI_HEURE'] ?? $_SERVER['REDIRECT_KAMI_HEURE'] ?? '';
    if (!is_string($heure) || !preg_match('/\A[0-9]{10}\z/', $heure)) {
        throw new RuntimeException('Horloge du serveur absente');
    }
    $d = DateTimeImmutable::createFromFormat('!YmdH', $heure, new DateTimeZone('UTC'));
    if (!$d || $d->format('YmdH') !== $heure) throw new RuntimeException('Horloge invalide');
    return $d;
}

function kami_ticket(): ?string {
    $v = $_COOKIE[KAMI_SESSION] ?? null;
    return is_string($v) && preg_match('/\A[a-f0-9]{64}\z/', $v) ? $v : null;
}

function kami_revoquer(string $sessions, string $ticket): void {
    $dir = $sessions.'/'.$ticket;
    if (!is_dir($dir)) return;
    foreach (new FilesystemIterator($dir) as $slot) {
        if ($slot->isFile() && preg_match('/\A[0-9]{10}\z/', $slot->getFilename())) {
            if (!unlink($slot->getPathname())) throw new RuntimeException('Retrait impossible');
        }
    }
    if (!rmdir($dir)) throw new RuntimeException('Retrait incomplet');
}

function kami_ouvrir(string $sessions, DateTimeImmutable $heure): void {
    $ticket = bin2hex(random_bytes(32));
    $dir = $sessions.'/'.$ticket;
    if (!mkdir($dir, 0700)) throw new RuntimeException('Session indisponible');
    try {
        foreach ([$heure, $heure->modify('+1 hour')] as $slot) {
            if (file_put_contents($dir.'/'.$slot->format('YmdH'), '') === false) throw new RuntimeException('Créneau indisponible');
        }
        if (!chmod($dir, 0711)) throw new RuntimeException('Session inaccessible');
        kami_cookie(KAMI_SESSION, $ticket, time()+7200);
    } catch (Throwable $e) {
        kami_revoquer($sessions, $ticket);
        throw $e;
    }
    // L'expiration est imposée à chaque requête par Apache. Nettoyer les anciens répertoires ici.
    foreach (new FilesystemIterator($sessions) as $entry) {
        if ($entry->isDir() && preg_match('/\A[a-f0-9]{64}\z/', $entry->getFilename()) &&
            $entry->getMTime() < time()-4*3600) kami_revoquer($sessions, $entry->getFilename());
    }
}

// Réserve un essai avant le calcul coûteux. Les requêtes concurrentes partagent le verrou.
// Le fichier contient des HMAC d'adresses et des compteurs limités à la fenêtre de dix minutes.
function kami_essai(string $prive, string $sel, string $ip): bool {
    $f = fopen($prive.'/essais.json', 'c+');
    if (!$f) throw new RuntimeException('Compteur indisponible');
    try {
        if (!flock($f, LOCK_EX)) throw new RuntimeException('Verrou indisponible');
        $texte = stream_get_contents($f);
        $heure = time();
        $v = $texte === '' ? ['fin'=>0, 'total'=>0, 'clients'=>[]] : json_decode($texte, true, 8, JSON_THROW_ON_ERROR);
        if (!isset($v['fin'], $v['total'], $v['clients']) || !is_array($v['clients'])) throw new RuntimeException('Compteur invalide');
        if ($v['fin'] <= $heure) $v = ['fin'=>$heure+600, 'total'=>0, 'clients'=>[]];
        $client = hash_hmac('sha256', $ip, $sel);
        $nombre = $v['clients'][$client] ?? 0;
        if ($nombre >= 6 || $v['total'] >= 180) return false;
        $v['clients'][$client] = $nombre+1;
        $v['total']++;
        $json = json_encode($v, JSON_THROW_ON_ERROR);
        rewind($f);
        if (!ftruncate($f, 0) || fwrite($f, $json) !== strlen($json) || !fflush($f)) throw new RuntimeException('Compteur inaccessible');
        return true;
    } finally { fclose($f); }
}
