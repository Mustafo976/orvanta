#!/bin/sh
# Runs the access-isolation test on a throwaway local Postgres. Nothing touches Supabase.
set -e
export LC_ALL=en_US.UTF-8
cd "$(dirname "$0")/../.."
dir=$(mktemp -d)
initdb -D "$dir" -U postgres -A trust >/dev/null
pg_ctl -D "$dir" -o "-p 54329 -c unix_socket_directories='' -c listen_addresses=localhost" -l "$dir/log" -w start >/dev/null
trap 'pg_ctl -D "$dir" stop >/dev/null; rm -rf "$dir"' EXIT
run() { psql -h localhost -p 54329 -U postgres -v ON_ERROR_STOP=1 -q -d postgres "$@"; }
run -f scripts/security/rls-stub.sql
for f in supabase/migrations/*.sql; do run -f "$f"; done
run -f scripts/security/rls-test.sql
echo "PASS: access isolation"
