<?php
require __DIR__ . '/../client/public/chambre/candidature.php';
$o = ['id'=>'test-offre','origine'=>'reelle','titre'=>'Animation 2D','contacts'=>[['type'=>'email','valeur'=>'recrutement@example.org']]];
$p = ['id'=>'12345678-1234-1234-1234-123456789abc','offre'=>'test-offre','email'=>'recrutement@example.org','confirme'=>'oui','texte'=>'Texte de recette, jamais envoyé.'];
$n=0;
function ok($b) { global $n; if (!$b) throw new RuntimeException('échec test'); $n++; }
function refuse($p,$offres,$attendu) { try { candidature_preparer($p,$offres); throw new RuntimeException('accepté à tort'); } catch (RuntimeException $e) { ok($e->getMessage()===$attendu); } }
ok(candidature_preparer($p,[$o])['to']==='recrutement@example.org');
refuse(array_replace($p,['email'=>'autre@example.org']),[$o],'destinataire');
refuse(array_replace($p,['email'=>"recrutement@example.org\r\nBcc: autre@example.org"]),[$o],'destinataire');
refuse(array_replace($p,['confirme'=>'non']),[$o],'confirmation');
refuse(array_replace($p,['id'=>'']),[$o],'confirmation');
refuse(array_replace($p,['texte'=>'']),[$o],'texte');
refuse(array_replace($p,['texte'=>str_repeat('x',30001)]),[$o],'texte');
refuse($p,[],'destinataire');
refuse($p,[array_replace($o,['origine'=>'exemple'])],'destinataire');

// Contrôle de la file progressive (cadence 90s + prochainEnvoi) sans envoi réseau
$tmp = sys_get_temp_dir() . '/kami-test-cand-' . bin2hex(random_bytes(4));
mkdir($tmp, 0700, true);
try {
    $m1 = candidature_preparer($p, [$o]);
    $m2 = candidature_preparer([
        'id' => '22345678-1234-1234-1234-123456789abc',
        'offre' => 'test-offre-2',
        'email' => 'studio2@example.org',
        'confirme' => 'oui',
        'texte' => 'Deuxième lettre personnalisée.',
    ], [['id'=>'test-offre-2','origine'=>'reelle','titre'=>'Layout 2D','contacts'=>[['type'=>'email','valeur'=>'studio2@example.org']]]]);
    $transportSimule = fn() => true;
    $r1 = candidature_transmettre($tmp, $m1, null, $transportSimule, 1000);
    ok($r1['ok'] === true);
    $rTropTot = candidature_transmettre($tmp, $m2, null, $transportSimule, 1030);
    ok($rTropTot['ok'] === false && $rTropTot['err'] === 'patience' && $rTropTot['prochainEnvoi'] === 1000 + CANDIDATURE_INTERVALLE);
    $rApresCadence = candidature_transmettre($tmp, $m2, null, $transportSimule, 1000 + CANDIDATURE_INTERVALLE);
    ok($rApresCadence['ok'] === true);
    $historique = candidature_historique_serveur($tmp);
    ok(count($historique) === 2 && $historique[0]['offre'] === 'test-offre-2' && $historique[1]['offre'] === 'test-offre');
    mkdir($tmp . '/veille', 0700, true);
    candidature_ecrire($tmp . '/veille/snapshot.bak.json', ['offres' => [$o + ['urlOrigine' => 'https://example.org/jobs/test-offre']]]);
    $repli = candidature_catalogue($tmp);
    ok(count($repli) === 1 && $repli[0]['id'] === 'test-offre');
} finally {
    foreach (glob($tmp . '/veille/*') ?: [] as $f) @unlink($f);
    @rmdir($tmp . '/veille');
    foreach (glob($tmp . '/*') ?: [] as $f) @unlink($f);
    @rmdir($tmp);
}
echo "$n contrôles candidature réussis, transport simulé uniquement, aucun email réel.\n";
