<?php
/** Trois scénarios hors réseau : tous les appels fournisseur sont simulés. */
declare(strict_types=1);
require __DIR__ . '/../client/public/planete/coaching.php';
const MODELE_DEFAUT = 'modele-test';
const PRIX = ['modele-test' => [4, 5, .4, 20]];
final class SortieCoaching extends RuntimeException {
    public function __construct(public array $donnees, public int $statut) { parent::__construct('sortie'); }
}
function sortir(array $j, int $statut = 200): never { throw new SortieCoaching($j, $statut); }
function texte(mixed $s, int $max): string { return is_string($s) ? mb_substr(trim($s), 0, $max) : ''; }
function texte_long(mixed $s, int $max): string { return texte($s, $max); }
function liste_textes(mixed $a, int $n, int $max): array { return array_map(fn($s) => texte($s, $max), array_slice(is_array($a) ? $a : [], 0, $n)); }
function controler_origine(): void { global $origine; if (!$origine) sortir(['ok' => false, 'err' => 'origine'], 403); }
function exiger_cle_chambre(): void { global $auth; if (!$auth) sortir(['ok' => false, 'err' => 'cle'], 401); }
function corps_json(): array { global $demande; return $demande; }
function reglages_actifs(): array { return ['modele' => 'modele-test', 'cle' => 'fixture', 'effort' => 'medium', 'espace' => '', 'plafond' => 60]; }
function reserver_question(array $r): void { global $quota, $reserve; if ($quota) sortir(['ok' => false, 'err' => 'plafond'], 429); $reserve++; }
function http_anthropic(string $m, string $p, string $cle, ?array $corps, int $delai, string $espace = ''): array {
    global $appels, $reponse; $appels[] = [$m, $p, $corps]; return $reponse;
}
function noter_erreur(string $s): void { global $erreurs; $erreurs[] = $s; }
function avec_verrou(callable $f): mixed { return $f(); }
function compteurs_du_jour(): array { global $compteur; return $compteur; }
function ecrire_json(string $chemin, mixed $val): bool { global $compteur, $ecritures; $compteur = $val; $ecritures[] = $val; return true; }
function verifier(bool $v, string $message): void { if (!$v) throw new RuntimeException($message); }
function executer(): SortieCoaching { try { coaching_atelier(); } catch (SortieCoaching $r) { return $r; } throw new RuntimeException('Pas de réponse'); }
$COMPTEURS = 'aucun-fichier-reel';
$auth = true; $origine = true; $quota = false; $reserve = 0; $appels = []; $erreurs = []; $ecritures = []; $compteur = ['cout' => 0.0];
$demande = ['accord' => true, 'brief' => 'Préparer un personnage qui se retourne.', 'logiciel' => 'Harmony', 'ips' => 24, 'contraintes' => ''];
$normal = $demande;
$analyse = ['objectif' => 'Clarifier la pose', 'observations' => [['fait' => 'Silhouette à vérifier', 'incertitude' => 'Référence fixe']], 'etapes' => [['action' => 'Dessiner les poses clés', 'resultat' => 'Silhouettes distinctes']], 'timing' => [['pose' => 'Départ', 'debut' => 1, 'fin' => 12, 'note' => 'Proposition']], 'controles' => ['Vérifier le rig'], 'limites' => ['Mouvement non observé']];
$reponse = [200, ['stop_reason' => 'end_turn', 'content' => [['type' => 'text', 'text' => json_encode($analyse)]], 'usage' => ['input_tokens' => 100, 'output_tokens' => 50]], ''];

// 1. Accès, consentement, référence invalide et quota refusent sans contacter le fournisseur.
$auth = false; verifier(executer()->statut === 401, 'auth'); $auth = true;
$origine = false; verifier(executer()->statut === 403, 'origine'); $origine = true;
$demande['accord'] = false; verifier(executer()->statut === 400, 'accord'); $demande = $normal;
$demande['image'] = ['url' => 'http://127.0.0.1/prive']; verifier(executer()->statut === 400, 'image distante'); $demande = $normal;
$demande['image'] = ['type' => 'image/jpeg', 'data' => base64_encode('<svg/>')]; verifier(executer()->statut === 400, 'faux JPEG'); $demande = $normal;
$quota = true; verifier(executer()->statut === 429, 'quota'); $quota = false;
verifier(count($appels) === 0 && $reserve === 0, 'aucun appel ni réservation sur entrée refusée');
echo "OK 1 — accès, accord, image et quota\n";

// 2. Une référence valide et une consigne deviennent un appel sans outils ; seuls les coûts sont conservés.
$demande['image'] = ['type' => 'image/jpeg', 'data' => '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q=='];
$r = executer();
verifier($r->statut === 200 && $r->donnees['analyse'] == $analyse, 'analyse structurée');
verifier(count($appels) === 1 && $reserve === 1, 'un seul appel');
$corps = $appels[0][2];
verifier(!isset($corps['tools']) && !isset($corps['tool_choice']), 'aucun pouvoir/outils');
verifier($appels[0][0] === 'POST' && $appels[0][1] === '/v1/messages', 'destination fixe');
verifier($corps['messages'][0]['content'][0]['source']['media_type'] === 'image/jpeg', 'référence multimodale');
verifier(abs($r->donnees['cout'] - .0014) < .0000001, 'coût');
verifier(!str_contains(json_encode($ecritures), $demande['brief']) && !str_contains(json_encode($ecritures), $demande['image']['data']), 'pas de dossier écrit');
echo "OK 2 — analyse privée, sans outils, et coût\n";

// 3. Les erreurs fournisseur restent génériques ; une sortie tronquée est comptée mais refusée.
$reponse = [500, ['error' => ['message' => 'CONTENU_CONFIDENTIEL ' . $demande['brief']]], ''];
verifier(executer()->donnees['err'] === 'occupe', 'échec');
verifier(!str_contains(json_encode($erreurs), 'CONTENU_CONFIDENTIEL') && !str_contains(json_encode($erreurs), $demande['brief']), 'journal sans contenu');
$reponse = [200, ['stop_reason' => 'max_tokens', 'content' => [['type' => 'text', 'text' => json_encode($analyse)]], 'usage' => ['input_tokens' => 100, 'output_tokens' => 50]], ''];
verifier(executer()->donnees['err'] === 'reponse', 'sortie incomplète refusée');
verifier(abs($compteur['cout'] - .0028) < .0000001, 'coût même si sortie tronquée');
echo "OK 3 — erreurs privées et sortie incomplète\n";

// 4. Les échanges suivent seulement la référence réellement jointe ; repères et historique sont bornés.
$reponse = [200, ['stop_reason' => 'end_turn', 'content' => [['type' => 'text', 'text' => json_encode($analyse)]], 'usage' => []], ''];
$ref = hash('sha256', $demande['image']['data']);
$demande['image']['id'] = $ref;
$demande['question'] = 'Peux-tu raccourcir cette hésitation ?';
$demande['historique'] = [
    ['question' => 'Précédent', 'conseil' => 'Tenir la pose', 'referenceId' => $ref],
    ['question' => 'Autre image', 'conseil' => 'Ne pas réutiliser', 'referenceId' => str_repeat('a', 64)],
];
$demande['reperes'] = [['id' => 'p1', 'x' => .25, 'y' => .75, 'texte' => 'Le bras est ici']];
verifier(executer()->statut === 200, 'question suivie');
$dernier = $appels[count($appels) - 1][2];
$donnees = json_decode($dernier['messages'][0]['content'][1]['text'], true);
verifier(count($donnees['historique_non_verifie']) === 1 && $donnees['historique_non_verifie'][0]['question'] === 'Précédent', 'contexte même référence');
verifier($donnees['reperes_sur_reference_actuelle'][0]['x'] === .25 && $donnees['question_actuelle'] === $demande['question'], 'repères et question');
$avant = count($appels); $avantReserve = $reserve;
$demande['reperes'][0]['x'] = 2; verifier(executer()->statut === 400, 'repère hors image'); $demande['reperes'][0]['x'] = .25;
$demande['historique'] = array_fill(0, 4, ['question' => 'q', 'conseil' => 'c', 'referenceId' => $ref]); verifier(executer()->statut === 400, 'historique trop long');
verifier(count($appels) === $avant && $reserve === $avantReserve, 'pas d’appel supplémentaire');
echo "OK 4 — conversation et repères liés à la référence courante\n";
