#!/bin/sh
# npm run convex:push — sets the Convex environment from the env file ($ENV_FILE, default .env)
# and pushes the functions to the self-hosted backend. Prints names only, never values (BR-39).
set -eu
FILE="${ENV_FILE:-.env}"
[ -f "$FILE" ] || { echo "Missing $FILE (copy .env.example)"; exit 1; }

VARS="CLERK_JWT_ISSUER_DOMAIN SEED_ADMIN_EMAIL INVITATION_EXPIRY_DAYS APP_BASE_URL N8N_WEBHOOK_BASE_URL
LENDLOOP_TO_N8N_SECRET N8N_TO_LENDLOOP_SECRET RETRY_DELAYS_SECONDS ATTEMPT_TIMEOUT_SECONDS
CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET CLOUDINARY_UPLOAD_PRESET CLOUDINARY_FOLDER
LENDLOOP_TEST_STACK"

value_of() {
  # Last assignment wins; strips surrounding quotes. Reads the file, not the shell environment.
  sed -n "s/^$1=//p" "$FILE" | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"
}

missing=""
for name in $VARS; do
  val="$(value_of "$name")"
  if [ -z "$val" ]; then
    missing="$missing $name"
    continue
  fi
  npx convex env set "$name" "$val" >/dev/null
  echo "set $name"
done

# auth.config.ts needs an issuer to push. Until Clerk is set up, use a placeholder: sign-in
# won't work, but everything else can be pushed and tested.
if echo "$missing" | grep -q CLERK_JWT_ISSUER_DOMAIN; then
  npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://clerk-not-configured.invalid" >/dev/null
  echo "set CLERK_JWT_ISSUER_DOMAIN (placeholder: Clerk isn't configured in $FILE yet)"
fi
[ -n "$missing" ] && echo "not set (empty in $FILE):$missing"

# The CLI writes .env.local with the in-Docker URL (http://convex-backend:3210), which would
# override the browser URL in the env file. Keep it only if it holds anything else.
had_local=0; [ -f .env.local ] && had_local=1
npx convex dev --once --typecheck disable
if [ "$had_local" = 0 ] && [ -f .env.local ] && ! grep -qv '^\(NEXT_PUBLIC_CONVEX_URL\|NEXT_PUBLIC_CONVEX_SITE_URL\)=\|^#\|^$' .env.local; then
  rm -f .env.local
fi
