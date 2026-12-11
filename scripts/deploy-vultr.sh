#!/bin/sh
# Deploy Gatherly backend to the Vultr VPS.
#
# Strategy (proven on the 1 GB VPS): build the Next standalone artifact
# LOCALLY (fast, plenty of RAM), ship it to the VPS, and run it under
# systemd + Caddy. Building inside the tiny VPS OOMs; never do that.
#
# Usage:
#   GATHERLY_HOST=root@your-server-ip \
#   GATHERLY_API_DOMAIN=api.example.com \
#   GATHERLY_SITE_URL=https://app.example.com \
#   sh scripts/deploy-vultr.sh
#
# All three values must be set. The defaults are intentionally placeholders so
# a live host or credential is never committed.
set -e
HOST="${1:-${GATHERLY_HOST:-}}"
API_DOMAIN="${GATHERLY_API_DOMAIN:-}"
SITE_URL="${GATHERLY_SITE_URL:-}"
if [ -z "$HOST" ] || [ -z "$API_DOMAIN" ] || [ -z "$SITE_URL" ]; then
  echo "Set GATHERLY_HOST, GATHERLY_API_DOMAIN and GATHERLY_SITE_URL first." >&2
  exit 1
fi
cd "$(dirname "$0")/.."

echo "==> Building standalone artifact locally"
rm -rf .next
NEXT_OUTPUT_STANDALONE=1 \
NEXT_PUBLIC_API_URL="https://$API_DOMAIN" \
BACKEND_API_URL="https://$API_DOMAIN" \
SITE_URL="$SITE_URL" \
SESSION_SECRET="$(openssl rand -hex 24)" \
npm run build
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public

echo "==> Syncing artifact + prisma to $HOST"
ssh "$HOST" 'mkdir -p /opt/gatherly/app /opt/gatherly/data'
rsync -az .next/standalone/ "$HOST:/opt/gatherly/app/"
rsync -az prisma/ "$HOST:/opt/gatherly/app/prisma/"
ssh "$HOST" 'mkdir -p /opt/gatherly/app/src/lib'
rsync -az src/lib/landing-ai.ts src/lib/types.ts "$HOST:/opt/gatherly/app/src/lib/"

echo "==> Ensuring isolated Prisma CLI + Linux Argon2 on the VPS"
ssh "$HOST" '
set -e
mkdir -p /opt/gatherly/prisma-cli
cd /opt/gatherly/prisma-cli
test -f package.json || npm init -y >/dev/null 2>&1
npm install --no-audit --no-fund prisma@6.19.3 tsx @node-rs/argon2@2.0.2 2>&1 | tail -1
mkdir -p /opt/gatherly/app/node_modules/.bin
ln -sf ../prisma/build/index.js /opt/gatherly/app/node_modules/.bin/prisma
ln -sf ../tsx/dist/cli.mjs /opt/gatherly/app/node_modules/.bin/tsx
chmod +x /opt/gatherly/app/node_modules/prisma/build/index.js /opt/gatherly/app/node_modules/tsx/dist/cli.mjs 2>/dev/null || true
rm -rf /opt/gatherly/app/node_modules/@node-rs/argon2-darwin-x64
rsync -a /opt/gatherly/prisma-cli/node_modules/@node-rs/argon2-linux-x64-gnu/ /opt/gatherly/app/node_modules/@node-rs/argon2-linux-x64-gnu/
openssl version >/dev/null 2>&1 || apt-get install -y openssl >/dev/null 2>&1
'

echo "==> Writing env, applying migrations, seeding, restarting service"
ssh "$HOST" "
# Read the existing secret BEFORE truncating app.env (the previous version
# grepped the just-truncated file, so every deploy rotated the secret and
# invalidated all sessions).
OLD_SECRET=\$(grep -s ^SESSION_SECRET= /opt/gatherly/app.env 2>/dev/null | cut -d= -f2)
[ -n \"\$OLD_SECRET\" ] || OLD_SECRET=\$(openssl rand -hex 24)
cat > /opt/gatherly/app.env <<EOF
NODE_ENV=production
PORT=3000
HOSTNAME=127.0.0.1
DATABASE_URL=file:/opt/gatherly/data/dev.db
SITE_URL=$SITE_URL
SESSION_SECRET=\$OLD_SECRET
TRUST_PROXY=true
MAIL_FROM=events@example.com
EOF
chmod 600 /opt/gatherly/app.env
cat > /etc/systemd/system/gatherly.service <<EOF2
[Unit]
Description=Gatherly backend (Next standalone)
After=network.target
[Service]
Type=simple
WorkingDirectory=/opt/gatherly/app
EnvironmentFile=/opt/gatherly/app.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
EOF2
systemctl daemon-reload
cd /opt/gatherly/app && set -a; . /opt/gatherly/app.env; set +a
if ! /opt/gatherly/prisma-cli/node_modules/.bin/prisma migrate deploy --schema prisma/schema.prisma; then
  echo \"migrate deploy failed — baselining a pre-migration (db push) database, then syncing schema\"
  MIGRATION=\$(ls prisma/migrations | grep -v migration_lock.toml | head -1)
  /opt/gatherly/prisma-cli/node_modules/.bin/prisma migrate resolve --applied \$MIGRATION --schema prisma/schema.prisma
  /opt/gatherly/prisma-cli/node_modules/.bin/prisma db push --skip-generate --accept-data-loss --schema prisma/schema.prisma
fi
NODE_PATH=/opt/gatherly/prisma-cli/node_modules /opt/gatherly/prisma-cli/node_modules/.bin/tsx prisma/seed.ts || true
systemctl enable gatherly >/dev/null 2>&1 || true
systemctl restart gatherly
sleep 4
systemctl is-active gatherly
curl -s -o /dev/null -w 'local api %{http_code}\n' --max-time 10 http://127.0.0.1:3000/api/me
"

echo "==> Verifying Caddy HTTPS + API"
ssh "$HOST" 'command -v caddy >/dev/null 2>&1 || (curl -1fsLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg; curl -1fsLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list; apt-get update >/dev/null 2>&1; apt-get install -y caddy >/dev/null 2>&1)
ufw allow 22/tcp >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true
systemctl enable caddy >/dev/null 2>&1 || true'
printf 'https://%s {\n\tencode gzip\n\treverse_proxy 127.0.0.1:3000\n\tlog {\n\t\toutput stdout\n\t}\n}\n' "$API_DOMAIN" | ssh "$HOST" 'cat > /etc/caddy/Caddyfile'
ssh "$HOST" 'caddy validate --config /etc/caddy/Caddyfile >/dev/null && systemctl restart caddy
sleep 6
systemctl is-active caddy'
curl -s -o /dev/null -w "https api: %{http_code}\n" --max-time 20 "https://$API_DOMAIN/api/me" || true
echo "Done. Frontend: $SITE_URL"
