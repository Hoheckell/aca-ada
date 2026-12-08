#!/usr/bin/env bash
# Deploy A Caçada Noturna to the production VPS.
#
# Usage:
#   scripts/deploy.sh setup        # one-time: dirs, shared .env, nginx site, TLS cert
#   scripts/deploy.sh [git-ref]    # deploy a commit (default: HEAD)
#   scripts/deploy.sh rollback     # point "current" at the previous release
#
# Server access comes from .env.deploy (untracked; see .env.deploy.example)
# or from env: DEPLOY_HOST, DEPLOY_USER, DEPLOY_SSH_PORT, APP_PORT, DOMAIN.
#
# Layout on the server:
#   /var/www/acacada.gygaweb.com.br/
#     releases/<timestamp>-<sha>/   one directory per deploy
#     shared/.env                   persistent secrets (GEMINI_API_KEY, PORT, HOST)
#     shared/ecosystem.config.cjs   PM2 definition (copied by `setup`)
#     current -> releases/...       what PM2 runs
set -euo pipefail

REPO_ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"

# Server access details live in an untracked file (never commit them).
DEPLOY_ENV_FILE="${DEPLOY_ENV_FILE:-$REPO_ROOT/.env.deploy}"
if [ -f "$DEPLOY_ENV_FILE" ]; then
  # shellcheck disable=SC1090
  . "$DEPLOY_ENV_FILE"
fi
: "${DEPLOY_HOST:?defina DEPLOY_HOST em .env.deploy (veja .env.deploy.example)}"
: "${DEPLOY_USER:?defina DEPLOY_USER em .env.deploy (veja .env.deploy.example)}"
DEPLOY_SSH_PORT="${DEPLOY_SSH_PORT:-22}"
APP_PORT="${APP_PORT:-3200}"
DOMAIN="${DOMAIN:-acacada.gygaweb.com.br}"
APP_DIR="/var/www/${DOMAIN}"
KEEP_RELEASES=5
SSH=(ssh -p "$DEPLOY_SSH_PORT" -o BatchMode=yes "${DEPLOY_USER}@${DEPLOY_HOST}")

log() { printf '\033[1;35m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31mERRO:\033[0m %s\n' "$*" >&2; exit 1; }

# Pipes a bash script (stdin) to the server with nvm loaded and common vars set.
# $1: extra VAR='value' assignments for the remote shell.
remote_script() {
  local env_assignments="$1"; shift
  { cat <<'PRELUDE'
set -euo pipefail
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh" >/dev/null
health() {
  for _ in $(seq 1 20); do
    if curl -fsS -m 2 "http://127.0.0.1:${APP_PORT}/api/health" >/dev/null 2>&1; then return 0; fi
    sleep 1
  done
  return 1
}
PRELUDE
    cat
  } | "${SSH[@]}" "APP_DIR='$APP_DIR' APP_PORT='$APP_PORT' DOMAIN='$DOMAIN' KEEP_RELEASES='$KEEP_RELEASES' $env_assignments bash -s"
}

cmd_setup() {
  log "Configurando servidor ${DEPLOY_HOST} para ${DOMAIN}"
  "${SSH[@]}" "cat > /tmp/acacada-nginx.conf" < "$REPO_ROOT/deploy/nginx.${DOMAIN}.conf"
  "${SSH[@]}" "cat > /tmp/acacada-ecosystem.config.cjs" < "$REPO_ROOT/deploy/ecosystem.config.cjs"
  remote_script "" <<'EOF'
sudo mkdir -p "$APP_DIR/releases" "$APP_DIR/shared"
sudo chown -R "$USER:$USER" "$APP_DIR"
mv -f /tmp/acacada-ecosystem.config.cjs "$APP_DIR/shared/ecosystem.config.cjs"
if [ ! -f "$APP_DIR/shared/.env" ]; then
  umask 077
  printf 'PORT=%s\nHOST=127.0.0.1\n# Preencha para ativar a narrativa via Gemini:\nGEMINI_API_KEY=\n' "$APP_PORT" > "$APP_DIR/shared/.env"
  echo "Criado $APP_DIR/shared/.env"
fi

conf="/etc/nginx/sites-available/${DOMAIN}.conf"
if [ ! -f "$conf" ]; then
  sudo install -m 644 /tmp/acacada-nginx.conf "$conf"
  sudo ln -sf "$conf" "/etc/nginx/sites-enabled/${DOMAIN}.conf"
  sudo nginx -t
  sudo systemctl reload nginx
  echo "Site nginx criado"
else
  echo "Site nginx já existe; não sobrescrito"
fi
rm -f /tmp/acacada-nginx.conf

if ! sudo test -d "/etc/letsencrypt/live/${DOMAIN}"; then
  sudo certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect \
    --register-unsafely-without-email --keep-until-expiring
else
  echo "Certificado TLS já existe"
fi
EOF
  log "Setup concluído. Rode: scripts/deploy.sh"
}

cmd_deploy() {
  local ref="${1:-HEAD}"
  local sha
  sha="$(git -C "$REPO_ROOT" rev-parse --verify "${ref}^{commit}")" || die "ref inválida: $ref"
  if [ "$ref" = "HEAD" ] && [ -n "$(git -C "$REPO_ROOT" status --porcelain)" ]; then
    log "Aviso: há alterações não commitadas; elas NÃO serão enviadas (deploy de ${sha:0:7})"
  fi
  local release
  release="$(date +%Y%m%d%H%M%S)-${sha:0:7}"

  log "Enviando ${sha:0:7} como release ${release}"
  git -C "$REPO_ROOT" archive --format=tar "$sha" \
    | "${SSH[@]}" "mkdir -p '$APP_DIR/releases/$release' && tar -x -C '$APP_DIR/releases/$release' && echo '$sha' > '$APP_DIR/releases/$release/REVISION'"

  log "Instalando, compilando e ativando no servidor"
  remote_script "RELEASE='$release'" <<'EOF'
rel="$APP_DIR/releases/$RELEASE"
cd "$rel"
[ -f "$APP_DIR/shared/.env" ] || { echo "Falta $APP_DIR/shared/.env — rode 'scripts/deploy.sh setup'"; exit 1; }
ln -sfn "$APP_DIR/shared/.env" .env

npm ci --no-audit --no-fund --loglevel=error
npm run build --silent
npm prune --omit=dev --no-audit --no-fund --loglevel=error

previous="$(readlink -f "$APP_DIR/current" 2>/dev/null || true)"
ln -sfn "$rel" "$APP_DIR/current.tmp" && mv -Tf "$APP_DIR/current.tmp" "$APP_DIR/current"

if pm2 describe acacada >/dev/null 2>&1; then
  pm2 reload acacada --update-env >/dev/null
else
  pm2 start "$APP_DIR/shared/ecosystem.config.cjs" >/dev/null
fi

if health; then
  pm2 save >/dev/null
  echo "Saudável: $(curl -fsS "http://127.0.0.1:${APP_PORT}/api/health")"
else
  echo "Health check FALHOU; revertendo" >&2
  pm2 logs acacada --lines 30 --nostream >&2 || true
  if [ -n "$previous" ] && [ -d "$previous" ]; then
    ln -sfn "$previous" "$APP_DIR/current"
    pm2 reload acacada --update-env >/dev/null
    health && echo "Revertido para $(basename "$previous")" >&2
  fi
  exit 1
fi

# Keep only the newest releases (never the active one).
active="$(readlink -f "$APP_DIR/current")"
ls -1dt "$APP_DIR"/releases/*/ | tail -n +"$((KEEP_RELEASES + 1))" | while read -r old; do
  [ "$(readlink -f "$old")" = "$active" ] || rm -rf "$old"
done
EOF
  log "Deploy concluído: https://${DOMAIN}"
}

cmd_rollback() {
  log "Revertendo para a release anterior"
  remote_script "" <<'EOF'
active="$(readlink -f "$APP_DIR/current")"
previous="$(ls -1dt "$APP_DIR"/releases/*/ | sed 's:/$::' | grep -vx "$active" | head -n 1)"
[ -n "$previous" ] || { echo "Nenhuma release anterior encontrada"; exit 1; }
ln -sfn "$previous" "$APP_DIR/current"
pm2 reload acacada --update-env >/dev/null
health && pm2 save >/dev/null && echo "Ativa: $(basename "$previous")"
EOF
}

case "${1:-}" in
  setup)    cmd_setup ;;
  rollback) cmd_rollback ;;
  -h|--help) sed -n '2,15p' "$0" ;;
  *)        cmd_deploy "${1:-HEAD}" ;;
esac
