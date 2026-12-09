#!/usr/bin/env bash
# Applies all migrations to a throwaway local PostgreSQL DB and runs the security test suite.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=dealflow_test
PSQL="psql -X -v ON_ERROR_STOP=1 -q"
dropdb --if-exists "$DB" && createdb "$DB"
$PSQL -d "$DB" -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do echo "applying $f"; $PSQL -d "$DB" -f "$f"; done
$PSQL -d "$DB" -f supabase/tests/01_rls_isolation.sql
