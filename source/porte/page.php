<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>La porte du château · Kami Castle</title>
<style>
*{box-sizing:border-box}html{min-height:100%;background:#19162c;color:#ffefe1;font:100%/1.5 system-ui,sans-serif}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:1.25rem;background:radial-gradient(ellipse at 50% 12%,#47405a 0,transparent 52%),linear-gradient(140deg,#272437,#161425)}
main{width:min(100%,26rem);padding:clamp(1.45rem,5vw,2.7rem);background:#282239;border:1px solid #6e5c70;border-radius:9rem 9rem 1.7rem 1.7rem;box-shadow:0 2rem 5rem #09091970}
.seuil{text-align:center;color:#e9b78c;margin:0 0 1rem;font:600 .72rem/1.4 system-ui;letter-spacing:.22em;text-transform:uppercase}
svg{display:block;margin:.25rem auto 1.3rem;width:8rem;max-width:60%;height:auto}
h1{font:normal clamp(2.4rem,9vw,3.35rem)/1 Georgia,serif;letter-spacing:-.055em;margin:.2rem 0 .8rem}p{color:#e3d2cf;margin:.7rem 0 1.45rem}label{display:block;font-weight:650;margin-bottom:.35rem}input,button,.lien{font:inherit;min-height:3rem;border-radius:.6rem}
input{width:100%;padding:.65rem .85rem;background:#171527;border:1px solid #9e879c;color:white}button,.lien{display:block;width:100%;margin-top:.9rem;padding:.65rem;text-align:center;border:0;background:#f5c89e;color:#2e2032;font-weight:700;cursor:pointer;text-decoration:none}
:focus-visible{outline:3px solid #c0e6e1;outline-offset:3px}.erreur{color:#ffccb9}
</style><main>
<p class="seuil">Kami Castle</p>
<svg viewBox="0 0 130 92" aria-hidden="true" fill="none"><path d="M12 73h106M21 65V38l10-14 10 14v26m-17-26h14M46 64V28l18-16 19 16v36m-37-36h37m6 36V39l11-13 9 13v26" fill="#aa7d89" stroke="#f4c7a1" stroke-width="2"/><path d="M32 64V49m26 15V48q6-12 13 0v16m28 0V49" stroke="#362940" stroke-width="5"/><path d="m5 17 2-5 2 5 5 2-5 2-2 4-2-4-4-2zm102-5 2-5 2 5 4 1-4 2-2 5-2-5-4-2z" fill="#edd9c6"/><path d="M28 80q38-7 73 0m-58 6q23-3 43 0" stroke="#a38b9a"/></svg>
<?php if ($admis): ?><h1>Bienvenue.</h1><p>Ta session est ouverte sur cet appareil.</p>
<a class="lien" href="/">Rejoindre le château</a>
<form method="post" action="/porte-kami.php"><input type="hidden" name="forme" value="<?= $forme ?>"><button name="sortir" value="1">Fermer ma session</button></form>
<?php else: ?><h1>Le seuil du château.</h1><p>Un mot de passe ouvre toutes les dimensions.</p>
<form method="post" action="/porte-kami.php"><input type="hidden" name="forme" value="<?= $forme ?>">
<label for="mot">Mot de passe</label><input id="mot" name="mot" type="password" autocomplete="current-password" required>
<?php if ($message): ?><p class="erreur" role="alert"><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p><?php endif ?>
<button type="submit">Entrer au château</button></form><?php endif ?></main></html>
