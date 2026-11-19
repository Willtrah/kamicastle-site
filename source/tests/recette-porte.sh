#!/usr/bin/env bash
# Exécuter sur un poste équipé de Docker. Aucun accès au serveur du château.
set -euo pipefail
base=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
cid=""
nettoyer() {
  if test -n "$cid"; then docker rm -f "$cid" >/dev/null; fi
  rm -rf "$tmp"
}
trap nettoyer EXIT
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$tmp/key.pem" -out "$tmp/cert.pem" -days 1 \
  -subj /CN=localhost -addext subjectAltName=DNS:localhost >/dev/null 2>&1
openssl rand -hex 24 > "$tmp/mot-jetable"
cid=$(docker run -d -p 127.0.0.1::443 -v "$base/porte:/kit:ro" -v "$tmp:/recette:ro" \
  php:8.3-apache bash -eu -c '
    apt-get -qq update && apt-get -qq install --no-install-recommends -y python3 >/dev/null
    mkdir -p /srv/terrain/site/{assets,data,chambre,enfant}
    printf "KAMI_FIXTURE" >/srv/terrain/site/index.html
    printf "KAMI_FIXTURE CSS" >/srv/terrain/site/assets/style.css
    printf "{\"nom\":\"KAMI_FIXTURE\"}" >/srv/terrain/site/data/offres.json
    printf "KAMI_FIXTURE enfant" >/srv/terrain/site/enfant/page.txt
    echo "RewriteEngine On" >/srv/terrain/site/enfant/.htaccess
    echo "Require all denied" >/srv/terrain/site/chambre/interdit.txt
    printf "<Files interdit.txt>\nRequire all denied\n</Files>\n" >/srv/terrain/site/chambre/.htaccess
    printf "%s\n" "<?php echo \"KAMI_FIXTURE \" . (\$_POST[\"essai\"] ?? \"\");" >/srv/terrain/site/chambre/facade.php
    echo "Options -Indexes" >/srv/terrain/site/.htaccess
    cp /srv/terrain/site/.htaccess /tmp/initial
    cp /recette/mot-jetable /srv/terrain/mot
    chown -R www-data:www-data /srv/terrain
    su -s /bin/sh www-data -c "cd /kit && python3 -B -c \"import preparer as p; from pathlib import Path as P; s=P(\\\"/srv/terrain/site\\\"); d=P(\\\"/srv/terrain/prive\\\"); p.preparer(s,d,P(\\\"/srv/terrain/mot\\\").read_text().strip()); p.activer(s,d)\""
    a2enmod rewrite headers ssl >/dev/null
    printf "<VirtualHost *:443>\nServerName kamicastle.art\nSSLEngine On\nSSLCertificateFile /recette/cert.pem\nSSLCertificateKeyFile /recette/key.pem\nDocumentRoot /srv/terrain/site\n<Directory /srv/terrain/site>\nOptions FollowSymLinks\nAllowOverride All\nRequire all granted\n</Directory>\n</VirtualHost>\n" >/etc/apache2/sites-enabled/porte.conf
    exec apache2-foreground')
port=$(docker port "$cid" 443/tcp | cut -d: -f2)
for ((i=0;i<120;i++)); do
  if curl -sS --cacert "$tmp/cert.pem" -H 'Host: kamicastle.art' "https://localhost:$port/" -o /dev/null 2>/dev/null; then break; fi
  if test "$(docker inspect -f '{{.State.Running}}' "$cid")" != true; then docker logs --tail 22 "$cid"; exit 1; fi
  sleep 1
done
python3 "$base/tests/porte-serveur.py" "$port" "$tmp"
docker exec -u www-data "$cid" sh -c 'cd /kit && python3 -B -c "from pathlib import Path as P; import preparer as p; p.retirer(P(\"/srv/terrain/site\"),P(\"/srv/terrain/prive\"))"'
docker exec "$cid" cmp /tmp/initial /srv/terrain/site/.htaccess
curl -fsS --cacert "$tmp/cert.pem" -H 'Host: kamicastle.art' "https://localhost:$port/" | grep -q KAMI_FIXTURE
echo 'OK retour arrière et accueil antérieur, vérifiés en HTTPS'
