#!/bin/sh
# docker compose --profile setup run --rm n8n-setup
# Imports and publishes the LendLoop workflows from n8n/workflows and creates the
# "LendLoop SMTP" credential (Mailpit, no auth) from a generated file that is never committed.
# n8n must have started once (it creates its key on first start), and be stopped now: both
# use the same SQLite database. First time:
#   docker compose up -d n8n && sleep 20 && docker compose stop n8n
#   docker compose --profile setup run --rm n8n-setup && docker compose up -d n8n
set -eu
GEN=/tmp/lendloop-n8n
mkdir -p "$GEN"
cat > "$GEN/credentials.json" <<JSON
[{"id":"LLsmtpCredent001","name":"LendLoop SMTP","type":"smtp",
  "data":{"host":"${SMTP_HOST:-mailpit}","port":${SMTP_PORT:-1025},"secure":false,"disableStartTls":true,"user":"","password":""}}]
JSON
n8n import:credentials --input="$GEN/credentials.json"
rm -f "$GEN/credentials.json"

n8n import:workflow --separate --input=/workflows
for id in LLerrorReporter1 LLreqNotify00001 LLoverdueRemind1 LLinviteEmail001; do
  n8n publish:workflow --id="$id"
done
echo "LendLoop workflows imported and published. Start n8n: docker compose up -d n8n"
