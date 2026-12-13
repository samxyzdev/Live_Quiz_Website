#!/bin/sh
set -eu

password=$(cat /keys/postgres)
secret=$(cat /keys/cookie)
export DATABASE_URL="postgresql://quiz:${password}@db:5432/live_quiz"
export COOKIE_SECRET="$secret"

bun packages/database/src/migrate.ts
exec bun apps/backend/index.ts
