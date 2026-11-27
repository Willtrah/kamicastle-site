<?php
$passage = $admis && $porte && ($_GET['arrivee'] ?? '') === 'nexus';
$ciel = is_readable(__DIR__.'/astrolabe.webp') ? file_get_contents(__DIR__.'/astrolabe.webp') : false;
?>
<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="theme-color" content="#10101d">
<?php if ($passage): ?><meta http-equiv="refresh" content="1;url=/"><?php endif ?>
<title><?= $admis ? 'Bienvenue au château' : 'Le seuil du château' ?> · Kami Castle</title>
<style>
*{box-sizing:border-box}html{background:#100f1c;color:#f4ecdf;font-family:system-ui,sans-serif}body{margin:0;min-width:0}
.seuil{--or:#e4be8d;position:relative;isolation:isolate;overflow:hidden;min-height:100vh;min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;background:radial-gradient(ellipse at 74% 47%,#292033 0,transparent 54%),#100f1c}
.seuil::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(120deg,transparent 58%,#2b26350d 59%,transparent 60%),radial-gradient(ellipse at 16% 90%,#291f2d65,transparent 48%)}
.marque,.bas{position:relative;display:flex;align-items:center;margin-inline:clamp(1.3rem,5.5vw,6rem);z-index:2}
.marque{padding-block:clamp(1.3rem,4.3vh,3rem);gap:.8rem;width:fit-content;color:#efdfc9;font-size:.92rem;letter-spacing:.055em}
.sceau{width:24px;height:24px;display:inline-block;position:relative;border:1px solid var(--or);border-radius:50%}
.sceau::before,.sceau::after{content:"";position:absolute;inset:4px -4px;border:1px solid var(--or);border-radius:50%;transform:rotate(-42deg)}
.sceau::after{inset:8px;background:var(--or);transform:rotate(45deg);border-radius:0}
main{position:relative;align-self:center;z-index:2;width:min(35rem,45%);margin-inline-start:clamp(2rem,9vw,10rem);padding:2rem 0 4rem}
h1{font-family:"Instrument Serif",Georgia,serif;font-size:clamp(4rem,6.25vw,7rem);font-weight:400;line-height:.91;letter-spacing:-.065em;margin:0 0 2.65rem;text-wrap:balance}
h1 span{display:block;font-weight:400;font-style:italic;color:#e5be95}
form,.actions{width:min(100%,22rem)}label{display:block;margin-bottom:.65rem;font-size:.94rem;color:#ebdfd5}
.saisie{position:relative;display:flex;align-items:center}.saisie::after{content:"";position:absolute;inset-inline-end:1rem;width:.48rem;height:.48rem;border:1px solid #b3a09d;transform:rotate(45deg);pointer-events:none}
input[type=password]{width:100%;min-height:3.35rem;padding:.72rem 2.5rem .72rem .95rem;border:1px solid #70616e;border-radius:.24rem;background:#161420;color:#fff3e1;font:1.06rem system-ui;caret-color:#efc295}
input[type=password]:focus{border-color:#e9bc90;outline:2px solid #b1846466;outline-offset:2px}.erreur{color:#ffd1bc;font-size:.9rem;margin:.6rem 0 0}
button,.bouton{display:flex;align-items:center;justify-content:space-between;gap:1rem;width:100%;min-height:3.35rem;padding:.7rem 1.06rem;border:1px solid #edcc9e;border-radius:.24rem;background:#e7c49b;color:#241c25;text-decoration:none;font:650 .99rem system-ui;cursor:pointer}
form button{margin-top:.85rem}button:hover,.bouton:hover{background:#f2d7ab}button:focus-visible,a:focus-visible{outline:2px solid #faf2df;outline-offset:4px}.fleche{font-size:1.3rem;line-height:1}
.lien{background:transparent;border:0;color:#dec7b3;padding-inline:0;width:auto;font-size:.87rem;font-weight:450;text-decoration:underline;text-underline-offset:.22em}.lien:hover{background:transparent;color:white}
.destination{background:#192921;color:#e1e8d1;border-color:#778f7c;margin-top:.55rem}.destination:hover{background:#283d32}.destination span:first-child{font-weight:550}.destination .fleche{color:#add4b0}
.bas{padding-block:1.15rem;gap:.7rem;color:#c5b3ad;font-size:.76rem}.bas::before{content:"";width:1.9rem;height:1px;background:#9d7857}
.art{position:absolute;z-index:0;pointer-events:none;width:min(73vw,1040px);aspect-ratio:1160/1000;left:64.5%;top:52%;transform:translate(-50%,-44%);display:grid;place-items:center}
.art img{width:100%;height:auto;display:block;mask-image:radial-gradient(ellipse 57% 56% at 51% 45%,black 50%,transparent 100%);transition:filter .42s ease,transform 1s ease}
.etincelle{position:absolute;top:28%;left:37%;width:4px;height:4px;border-radius:100%;background:#fbe2bb;box-shadow:0 0 15px 3px #edb9809c;animation:etoile 7s ease-in-out infinite alternate}.etincelle.b{left:73%;top:61%;animation-delay:-4s;width:3px;height:3px;background:#b6d6e0}.etincelle.c{left:45%;top:70%;animation-delay:-2s;width:2px;height:2px}
.seuil:focus-within .art img{filter:brightness(1.18);transform:scale(1.024)}.seuil:has(input:not(:placeholder-shown):focus) .etincelle{box-shadow:0 0 19px 5px #edb980aa}
.entree .art{animation:franchir 1s ease-in both}.entree main{animation:apparaitre .45s ease-out both}.refus .saisie{animation:refus .32s ease-out}
@keyframes etoile{from{opacity:.2;transform:scale(.65)}to{opacity:.9;transform:scale(1.1)}}@keyframes franchir{from{filter:brightness(1);scale:1}to{filter:brightness(1.48);scale:1.2}}@keyframes apparaitre{from{opacity:.2}to{opacity:1}}@keyframes refus{25%{transform:translateX(3px)}65%{transform:translateX(-2px)}}
@media(max-width:700px){.seuil{grid-template-rows:auto minmax(12.3rem,32svh) 1fr auto}.marque{padding-block:1.15rem;margin-inline:1.35rem}.art{left:50%;top:3.25rem;width:min(129vw,39rem);transform:translate(-50%,-8%)}main{grid-row:3;width:min(100% - 2.7rem,28rem);margin:0 auto;align-self:start;padding:.95rem 0 1.55rem}h1{font-size:clamp(3.1rem,11.8vw,4.65rem);margin-bottom:1.45rem;letter-spacing:-.063em}h1 span{display:inline}.bas{grid-row:4;width:min(100% - 2.7rem,28rem);margin:0 auto;padding-block:1rem}form,.actions{width:100%}}
@media(max-width:700px) and (max-height:680px){.seuil{grid-template-rows:auto 8.3rem 1fr auto}.art{width:min(92vw,21rem);top:2.65rem;transform:translate(-50%,-16%)}h1{font-size:clamp(2.6rem,10vw,3.3rem)}}
@media(max-height:520px) and (min-width:701px){main{padding:1rem 0}.marque,.bas{padding-block:.5rem}h1{font-size:3.65rem;margin-bottom:1.4rem}}
@media(prefers-reduced-motion:reduce){*,::before,::after{animation:none!important;transition:none!important}.seuil:focus-within .art img{transform:none}}
</style></head>
<body><div class="seuil<?= $passage ? ' entree' : '' ?><?= $message ? ' refus' : '' ?>">
<header class="marque"><i class="sceau" aria-hidden="true"></i>Kami Castle</header>
<main>
<?php if ($admis): ?>
<h1>Bienvenue <span>au château.</span></h1>
<div class="actions"><a class="bouton" href="/"><?= $passage ? 'Entrer maintenant' : 'Rejoindre le château' ?><span class="fleche" aria-hidden="true">→</span></a></div>
<?php if (!$passage): ?><div class="actions"><a class="bouton destination" href="/porte-kami.php?arrivee=emeraude"><span>La Chambre d’Émeraude</span><span class="fleche" aria-hidden="true">◇</span></a></div><?php endif ?>
<?php if (!$passage): ?><form method="post" action="/porte-kami.php"><input type="hidden" name="forme" value="<?= $forme ?>"><button class="lien" name="sortir" value="1">Fermer ma session</button></form><?php endif ?>
<?php else: ?>
<h1>Le seuil <span>du château.</span></h1>
<form method="post" action="/porte-kami.php"><input type="hidden" name="forme" value="<?= $forme ?>"><input type="hidden" name="passage" value="nexus">
<label for="mot">Mot de passe</label><div class="saisie"><input id="mot" name="mot" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder=" " required<?= $message ? ' aria-invalid="true" aria-describedby="erreur"' : '' ?>></div>
<?php if ($message): ?><p class="erreur" id="erreur" role="alert"><?= htmlspecialchars($message,ENT_QUOTES,'UTF-8') ?></p><?php endif ?>
<?php if ($chambre): ?>
<button type="submit" name="destination" value="emeraude">Entrer dans la Chambre d’Émeraude<span class="fleche" aria-hidden="true">◇</span></button>
<button class="lien" type="submit">Accéder aux annonces</button>
<?php else: ?>
<button type="submit">Ouvrir le passage<span class="fleche" aria-hidden="true">→</span></button>
<button class="destination" type="submit" name="destination" value="emeraude"><span>Explorer la Chambre d’Émeraude</span><span class="fleche" aria-hidden="true">◇</span></button>
<?php endif ?></form>
<?php endif ?></main>
<div class="art" aria-hidden="true"><?php if ($ciel !== false): ?><img alt="" width="1160" height="1000" src="data:image/webp;base64,<?= base64_encode($ciel) ?>"><?php endif ?><i class="etincelle"></i><i class="etincelle b"></i><i class="etincelle c"></i></div>
<footer class="bas"><?= $admis ? 'Session ouverte' : 'Accès privé' ?></footer>
</div></body></html>
