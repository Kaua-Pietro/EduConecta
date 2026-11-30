-- Gamificação (Calu, o calango): XP, níveis, sequência de dias, conquistas e MVP da semana.
-- Os pontos são concedidos por gatilhos do próprio banco, a partir do que o aluno realmente fez. O aluno não consegue
-- criar nem alterar pontos (a tabela só permite leitura dos próprios). Se algo falhar no cálculo, a ação do aluno
-- (concluir aula, entregar prova...) NUNCA é bloqueada.
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez. Se rodou a 0021 (flashcards), os cartões também dão XP.

create table if not exists xp_eventos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references profiles(id) on delete cascade,
  tipo text not null check (tipo in ('aula','simulado','treino','redacao','foco','cartao')),
  ref text not null,
  xp int not null check (xp between 1 and 200),
  created_at timestamptz not null default now()
);
create unique index if not exists xp_eventos_unico on xp_eventos (aluno_id, tipo, ref);
create index if not exists xp_eventos_aluno_data on xp_eventos (aluno_id, created_at desc);
alter table xp_eventos enable row level security;

drop policy if exists xp_ver on xp_eventos;
create policy xp_ver on xp_eventos for select to authenticated using (aluno_id = auth.uid() or (eh_equipe() and pode_ver_aluno(aluno_id)));   -- professor só vê XP de alunos das suas turmas
-- Sem política de insert/update/delete: só os gatilhos (security definer) escrevem.

create or replace function dar_xp(p_aluno uuid, p_tipo text, p_ref text, p_xp int, p_quando timestamptz default now()) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into xp_eventos (aluno_id, tipo, ref, xp, created_at) values (p_aluno, p_tipo, p_ref, greatest(1, least(p_xp, 200)), coalesce(p_quando, now()))
  on conflict (aluno_id, tipo, ref) do nothing;
exception when others then null;
end $$;
revoke all on function dar_xp(uuid, text, text, int, timestamptz) from public, anon, authenticated;

-- Aula/apostila concluída: 20 XP (o simulado da trilha já é pontuado pela própria tentativa).
create or replace function xp_progresso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.concluido_em is not null and (tg_op = 'INSERT' or old.concluido_em is null) then
    if exists (select 1 from itens where id = new.item_id and tipo <> 'sim') then
      perform dar_xp(new.aluno_id, 'aula', new.item_id::text, 20, new.concluido_em);
    end if;
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists xp_progresso on progresso;
create trigger xp_progresso after insert or update on progresso for each row execute function xp_progresso();

-- Simulado entregue: oficial 50 XP + até 50 pela nota; treino 25 XP.
create or replace function xp_tentativa() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.finalizada_em is not null and (tg_op = 'INSERT' or old.finalizada_em is null) then
    if new.treino then
      perform dar_xp(new.aluno_id, 'treino', new.id::text, 25, new.finalizada_em);
    else
      perform dar_xp(new.aluno_id, 'simulado', new.id::text, 50 + least(50, coalesce(new.nota, 0) / 20), new.finalizada_em);
    end if;
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists xp_tentativa on tentativas;
create trigger xp_tentativa after insert or update on tentativas for each row execute function xp_tentativa();

-- Redação enviada: 60 XP.
create or replace function xp_redacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('enviada','corrigida') and (tg_op = 'INSERT' or old.status = 'rascunho') then
    perform dar_xp(new.aluno_id, 'redacao', new.id::text, 60, coalesce(new.enviada_em, now()));
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists xp_redacao on redacoes;
create trigger xp_redacao after insert or update on redacoes for each row execute function xp_redacao();

-- Bloco de foco: 1 XP a cada 3 minutos, no máximo 30 por bloco e 60 por dia (o foco é por conta do aluno, então o teto
-- impede que alguém "fabrique" pontos registrando blocos falsos para ganhar o MVP).
create or replace function xp_sessao() returns trigger
language plpgsql security definer set search_path = public as $$
declare usado int; xp int;
begin
  if new.origem = 'foco' then
    select coalesce(sum(e.xp), 0) into usado from xp_eventos e
     where e.aluno_id = new.aluno_id and e.tipo = 'foco'
       and (e.created_at at time zone 'America/Sao_Paulo')::date = (new.feito_em at time zone 'America/Sao_Paulo')::date;
    xp := least(30, greatest(1, new.minutos / 3), 60 - usado);
    if xp >= 1 then perform dar_xp(new.aluno_id, 'foco', new.id::text, xp, new.feito_em); end if;
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists xp_sessao on sessoes_estudo;
create trigger xp_sessao after insert on sessoes_estudo for each row execute function xp_sessao();

-- Flashcards revisados: 2 XP por cartão por dia, no máximo 25 cartões por dia (só se a migração 0021 foi rodada).
create or replace function xp_cartao() returns trigger
language plpgsql security definer set search_path = public as $$
declare hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'); feitos int;
begin
  if new.caixa is distinct from old.caixa or new.proxima is distinct from old.proxima then
    select count(*) into feitos from xp_eventos
     where aluno_id = new.aluno_id and tipo = 'cartao' and ref like '%|' || hoje;
    if feitos < 25 then perform dar_xp(new.aluno_id, 'cartao', new.id::text || '|' || hoje, 2); end if;
  end if;
  return new;
exception when others then return new;
end $$;
do $$ begin
  if to_regclass('public.flashcards') is not null then
    execute 'drop trigger if exists xp_cartao on flashcards';
    execute 'create trigger xp_cartao after update on flashcards for each row execute function xp_cartao()';
  end if;
end $$;

-- Funções de gatilho não são chamadas por ninguém de fora.
revoke all on function xp_progresso(), xp_tentativa(), xp_redacao(), xp_sessao(), xp_cartao() from public, anon, authenticated;

-- Quem já estudou antes entra com o histórico: aulas, simulados, redações e blocos de foco passados viram XP (sem duplicar).
insert into xp_eventos (aluno_id, tipo, ref, xp, created_at)
  select p.aluno_id, 'aula', p.item_id::text, 20, p.concluido_em from progresso p join itens i on i.id = p.item_id
   where p.concluido_em is not null and i.tipo <> 'sim'
  on conflict do nothing;
insert into xp_eventos (aluno_id, tipo, ref, xp, created_at)
  select t.aluno_id, case when t.treino then 'treino' else 'simulado' end, t.id::text,
         case when t.treino then 25 else 50 + least(50, coalesce(t.nota, 0) / 20) end, t.finalizada_em
    from tentativas t where t.finalizada_em is not null
  on conflict do nothing;
insert into xp_eventos (aluno_id, tipo, ref, xp, created_at)
  select r.aluno_id, 'redacao', r.id::text, 60, coalesce(r.enviada_em, now()) from redacoes r where r.status in ('enviada','corrigida')
  on conflict do nothing;
insert into xp_eventos (aluno_id, tipo, ref, xp, created_at)
  select s.aluno_id, 'foco', s.id::text, greatest(1, least(30, s.minutos / 3)), s.feito_em from sessoes_estudo s where s.origem = 'foco'
  on conflict do nothing;

-- Resumo do aluno logado: total, semana (segunda a domingo, horário de Brasília), sequência de dias e contagens.
create or replace function meu_xp() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ini_sem date := date_trunc('week', now() at time zone 'America/Sao_Paulo')::date;
  r jsonb; atual int := 0; melhor int := 0; ultimo date;
begin
  if uid is null then return null; end if;
  with dias as (
    select distinct (created_at at time zone 'America/Sao_Paulo')::date d from xp_eventos where aluno_id = uid
  ), ilhas as (
    select d, d - (row_number() over (order by d))::int as g from dias
  ), tam as (
    select g, count(*)::int n, max(d) fim from ilhas group by g
  )
  select coalesce(max(n), 0), (select n from tam where fim >= hoje - 1 order by fim desc limit 1), (select max(d) from dias)
    into melhor, atual, ultimo from tam;
  select jsonb_build_object(
    'total', coalesce(sum(xp), 0),
    'semana', coalesce(sum(xp) filter (where (created_at at time zone 'America/Sao_Paulo')::date >= ini_sem), 0),
    'hoje', coalesce(sum(xp) filter (where (created_at at time zone 'America/Sao_Paulo')::date = hoje), 0),
    'tipos', coalesce((select jsonb_object_agg(tipo, n) from (select tipo, count(*) n from xp_eventos where aluno_id = uid group by tipo) a), '{}'::jsonb),
    'tipos_hoje', coalesce((select jsonb_object_agg(tipo, n) from (select tipo, count(*) n from xp_eventos where aluno_id = uid and (created_at at time zone 'America/Sao_Paulo')::date = hoje group by tipo) a), '{}'::jsonb),
    'tipos_semana', coalesce((select jsonb_object_agg(tipo, n) from (select tipo, count(*) n from xp_eventos where aluno_id = uid and (created_at at time zone 'America/Sao_Paulo')::date >= ini_sem group by tipo) a), '{}'::jsonb),
    'dias_semana', (select count(distinct (created_at at time zone 'America/Sao_Paulo')::date) from xp_eventos where aluno_id = uid and (created_at at time zone 'America/Sao_Paulo')::date >= ini_sem),
    'sequencia', coalesce(atual, 0), 'melhor_sequencia', melhor,
    'dias_sem_estudar', case when ultimo is null then null else hoje - ultimo end
  ) into r from xp_eventos where aluno_id = uid;
  return r;
end $$;
revoke all on function meu_xp() from public, anon;
grant execute on function meu_xp() to authenticated;

-- MVP da semana que acabou (segunda a domingo anterior) na turma do aluno, ou na turma pedida pela equipe.
-- Mostra só o primeiro nome e a inicial do sobrenome. Exige pelo menos 50 XP. Desempate: mais dias de estudo.
create or replace function mvp_da_semana(p_turma uuid default null) returns table (nome text, xp int, dias int, eu boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  t uuid; ini timestamp; fim timestamp;
begin
  if auth.uid() is null then return; end if;
  if eh_equipe() then
    if p_turma is null then return; end if;
    if not (eh_gestao() or exists (select 1 from professor_turmas pt where pt.professor_id = auth.uid() and pt.turma_id = p_turma)) then return; end if;
    t := p_turma;
  else
    t := turma_atual();
  end if;
  if t is null then return; end if;
  fim := date_trunc('week', now() at time zone 'America/Sao_Paulo');
  ini := fim - interval '7 days';
  return query
    select split_part(trim(p.nome), ' ', 1)
             || case when position(' ' in trim(p.nome)) > 0
                     then ' ' || upper(left((regexp_split_to_array(trim(p.nome), '\s+'))[array_length(regexp_split_to_array(trim(p.nome), '\s+'), 1)], 1)) || '.'
                     else '' end,
           sum(e.xp)::int,
           count(distinct (e.created_at at time zone 'America/Sao_Paulo')::date)::int,
           (p.id = auth.uid())
      from xp_eventos e join profiles p on p.id = e.aluno_id
     where p.turma_id = t and p.papel = 'aluno' and p.status = 'ativo'
       and (e.created_at at time zone 'America/Sao_Paulo') >= ini and (e.created_at at time zone 'America/Sao_Paulo') < fim
     group by p.id, p.nome
    having sum(e.xp) >= 50
     order by sum(e.xp) desc, count(distinct (e.created_at at time zone 'America/Sao_Paulo')::date) desc, p.nome
     limit 1;
end $$;
revoke all on function mvp_da_semana(uuid) from public, anon;
grant execute on function mvp_da_semana(uuid) to authenticated;
