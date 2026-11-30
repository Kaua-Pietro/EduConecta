# Testes de segurança do banco

Prova, num Postgres local, o que cada perfil (anônimo, aluno, professor, gestão) consegue ou não fazer com as
políticas (RLS), funções e gatilhos das migrações. Não precisa do Supabase: usa `00_stub_supabase.sql`.

```bash
# precisa de Postgres 14+ (ex.: docker run -p 5432:5432 -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16)
export PGHOST=localhost PGPORT=5432 PGUSER=postgres
./run.sh          # recria o banco "avanca_teste", aplica 0001..última migração e roda os testes
```

Saída: uma linha `ok` ou `FALHA` por teste. Qualquer FALHA indica uma brecha (ou um teste desatualizado).
