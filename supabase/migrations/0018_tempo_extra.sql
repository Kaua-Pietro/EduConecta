-- Tempo extra nos simulados para alunos com necessidade específica (definido só pela gestão).
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.
-- Exige as migrações anteriores (0016 já protege a disciplina do professor; aqui o campo novo entra na mesma proteção).

alter table profiles add column if not exists tempo_extra_pct int not null default 0;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_tempo_extra_ck') then
    alter table profiles add constraint profiles_tempo_extra_ck check (tempo_extra_pct between 0 and 100);
  end if;
end $$;

-- Só a gestão altera papel, status, turma, matrícula, disciplina e o tempo extra de alguém.
create or replace function proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- service role / SQL Editor
  if not eh_gestao() then
    new.papel := old.papel; new.status := old.status; new.turma_id := old.turma_id;
    new.matricula := old.matricula; new.disciplina_id := old.disciplina_id;
    new.tempo_extra_pct := old.tempo_extra_pct;
  end if;
  return new;
end $$;

-- O prazo do servidor (com 3 minutos de tolerância) passa a considerar o tempo extra do aluno.
create or replace function responder_questao(p_tentativa uuid, p_questao uuid, p_marcada smallint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from tentativas t
      join simulados s on s.id = t.simulado_id
      join simulado_questoes sq on sq.simulado_id = t.simulado_id and sq.questao_id = p_questao
    where t.id = p_tentativa and t.aluno_id = auth.uid() and t.finalizada_em is null) then
    raise exception 'Tentativa inválida ou já finalizada.';
  end if;
  if exists (
    select 1 from tentativas t
      join simulados s on s.id = t.simulado_id
      join profiles p on p.id = t.aluno_id
    where t.id = p_tentativa
      and now() > t.iniciada_em + make_interval(secs => (s.minutos * 60 * (100 + p.tempo_extra_pct) / 100.0)::double precision) + interval '3 minutes') then
    raise exception 'O tempo do simulado acabou. Entregue a prova para ver o resultado.';
  end if;
  insert into respostas (tentativa_id, questao_id, marcada) values (p_tentativa, p_questao, p_marcada)
  on conflict (tentativa_id, questao_id) do update set marcada = excluded.marcada;
end $$;
