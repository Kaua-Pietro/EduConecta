#!/usr/bin/env bash
# Recria o banco de teste, aplica todas as migrações em ordem e roda os testes de segurança.
set -euo pipefail
cd "$(dirname "$0")"
DB=${DB:-avanca_teste}
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f 00_stub_supabase.sql
for f in ../migrations/0*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" >/dev/null 2>&1 || { echo "ERRO na migração $f"; psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" 2>&1 | tail -3; exit 1; }; done
echo "migrações aplicadas"
DB="$DB" python3 rls_tests.py
