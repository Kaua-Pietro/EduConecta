-- Endurecimento 2: impede que um aluno com conhecimento técnico forje dados chamando o banco direto.
-- Rode no SQL Editor do Supabase (um bloco só). É seguro rodar mais de uma vez.

-- 1) Tempo de estudo do "bloco de foco": o aluno insere direto em sessoes_estudo (política RLS).
--    Antes, dava para inserir várias linhas de 600 min e datas antigas. Agora:
--    - a data é sempre a do servidor;
--    - no máximo 600 min de foco nas últimas 24 h.
create or replace function proteger_sessao() returns trigger
language plpgsql security definer set search_path = public as $$
declare usado int;
begin
  if auth.uid() is null then return new; end if;            -- SQL Editor / service role
  if new.origem = 'foco' then
    new.feito_em := now();
    select coalesce(sum(minutos), 0) into usado
      from sessoes_estudo
     where aluno_id = new.aluno_id and origem = 'foco' and feito_em > now() - interval '24 hours';
    if usado + new.minutos > 600 then
      raise exception 'Limite de tempo de foco por dia atingido.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists proteger_sessao on sessoes_estudo;
create trigger proteger_sessao before insert on sessoes_estudo
for each row execute function proteger_sessao();

-- 2) Perfil: além de papel, status, turma e matrícula, só a gestão muda a disciplina de um professor.
create or replace function proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- service role / SQL Editor
  if not eh_gestao() then
    new.papel := old.papel; new.status := old.status; new.turma_id := old.turma_id;
    new.matricula := old.matricula; new.disciplina_id := old.disciplina_id;
  end if;
  return new;
end $$;

-- 3) Links de vídeo das aulas: só http(s) (bloqueia javascript: e afins). Não valida linhas antigas.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'itens_url_http') then
    alter table itens add constraint itens_url_http check (url is null or url ~* '^https?://') not valid;
  end if;
end $$;
