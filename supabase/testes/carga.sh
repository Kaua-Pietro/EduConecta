#!/usr/bin/env bash
# Teste de carga do BANCO num Postgres local: cria massa realista (400 alunos) e dispara consultas simultâneas
# como cada perfil (aluno, professor, gestão) com RLS ligado, no estilo do que o site faz. Mostra tempos e travas.
# Uso: PGHOST=... PGPORT=... PGUSER=postgres ./carga.sh [clientes] [segundos]
set -euo pipefail
cd "$(dirname "$0")"
DB=${DB:-avanca_carga}; C=${1:-100}; T=${2:-20}
if ! psql -At -d postgres -c "select 1 from pg_database where datname='$DB'" | grep -q 1 || [ "${REBUILD:-0}" = 1 ]; then
  psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f 00_stub_supabase.sql
  for f in ../migrations/0*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f" >/dev/null; done
  echo "semeando dados..."; time psql -q -d "$DB" -f carga_seed.sql >/dev/null
fi
psql -At -d "$DB" -c "select 'alunos', count(*) from profiles where papel='aluno' union all select 'progresso', count(*) from progresso union all select 'respostas', count(*) from respostas union all select 'xp_eventos', count(*) from xp_eventos"
for cen in aluno_home aluno_prova prova_escrita professor gestao desempenho alertas; do
  echo "== cenário: $cen ($C clientes, ${T}s)"
  pgbench -n -c "$C" -j 4 -T "$T" -f "carga_$cen.pgb" "$DB" 2>&1 | grep -E "latency average|tps =|failed|ERROR" | head -4
done
