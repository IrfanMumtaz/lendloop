#!/bin/sh
# One-command setup for a fresh clone. Needs only Docker (with Compose v2) and a filled-in .env.
#
#   sh scripts/setup.sh                    # set up and start everything
#   sh scripts/setup.sh lendloop-db.zip    # ...and load a database export into Convex first
#
# Safe to run again: it reinstalls nothing that's there, re-pushes the functions, and re-imports
# the n8n workflows. Loading a database export REPLACES all data in Convex.
set -eu
cd "$(dirname "$0")/.."

DB_FILE="${1:-}"
say() { printf '\n==> %s\n' "$*"; }
env_value() { sed -n "s/^$1=//p" .env | tail -n 1; }
wait_for() { # url, name
  i=0
  until curl -fsS -o /dev/null "$1" 2>/dev/null; do
    i=$((i + 1)); [ "$i" -gt 90 ] && { echo "$2 didn't start (waited 3 minutes). See: docker compose logs"; exit 1; }
    sleep 2
  done
}

[ -f .env ] || { echo "Missing .env in $(pwd). Put the .env file you were given here (or copy .env.example and fill it in)."; exit 1; }
if [ -n "$DB_FILE" ]; then
  [ -f "$DB_FILE" ] || { echo "Database file not found: $DB_FILE"; exit 1; }
  case "$(cd "$(dirname "$DB_FILE")" && pwd)" in
    "$(pwd)"*) ;;
    *) echo "Put the database file inside the project folder (the containers only see this folder)."; exit 1 ;;
  esac
fi
CONVEX_PORT="$(env_value CONVEX_PORT)"; CONVEX_PORT="${CONVEX_PORT:-3210}"
WEB_PORT="$(env_value WEB_PORT)"; WEB_PORT="${WEB_PORT:-3000}"
N8N_PORT="$(env_value N8N_PORT)"; N8N_PORT="${N8N_PORT:-5678}"
MAILPIT_UI_PORT="$(env_value MAILPIT_UI_PORT)"; MAILPIT_UI_PORT="${MAILPIT_UI_PORT:-8025}"

say "Building the app image and installing packages (first run takes a few minutes)"
docker compose build web
[ -d node_modules ] || docker compose run --rm --no-deps web npm ci --no-audit --no-fund

say "Starting Convex and Mailpit"
docker compose up -d convex-backend mailpit
wait_for "http://localhost:$CONVEX_PORT/version" "Convex"

if [ -z "$(env_value CONVEX_SELF_HOSTED_ADMIN_KEY)" ]; then
  say "Generating the Convex admin key and saving it in .env"
  KEY="$(docker compose exec -T convex-backend ./generate_admin_key.sh | tail -n 1 | tr -d '\r')"
  [ -n "$KEY" ] || { echo "Couldn't generate the Convex admin key."; exit 1; }
  # The key contains "|", so no sed here. Drop any empty assignment, then append the key.
  grep -v '^CONVEX_SELF_HOSTED_ADMIN_KEY=' .env > .env.tmp || true
  printf 'CONVEX_SELF_HOSTED_ADMIN_KEY=%s\n' "$KEY" >> .env.tmp
  mv .env.tmp .env
fi

say "Pushing the Convex functions and their settings"
docker compose run --rm --no-deps web npm run -s convex:push

if [ -n "$DB_FILE" ]; then
  say "Loading the database export $DB_FILE (replaces all data in Convex)"
  docker compose run --rm --no-deps web npx convex import --replace-all -y "$DB_FILE"
fi

say "Setting up n8n workflows"
# n8n creates its encryption key on its first full start, so wait until its editor is up (its
# health check answers earlier, mid-migration), then stop it: the import shares its database.
docker compose up -d n8n
i=0
until docker compose logs n8n 2>/dev/null | grep -q "Editor is now accessible"; do
  i=$((i + 1)); [ "$i" -gt 90 ] && { echo "n8n didn't start (waited 3 minutes). See: docker compose logs n8n"; exit 1; }
  sleep 2
done
docker compose stop n8n
docker compose --profile setup run --rm n8n-setup

say "Starting everything"
docker compose up -d
wait_for "http://localhost:$WEB_PORT" "The web app"

cat <<EOF

LendLoop is running.
  App:              http://localhost:$WEB_PORT
  Emails (Mailpit): http://localhost:$MAILPIT_UI_PORT
  n8n:              http://localhost:$N8N_PORT
  Convex dashboard: http://localhost:$(env_value CONVEX_DASHBOARD_PORT | grep . || echo 6791)

Stop it with:  docker compose down      (data is kept)
EOF
