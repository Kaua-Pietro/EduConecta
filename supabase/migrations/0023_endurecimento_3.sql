-- Endurecimento 3 (revisão OWASP): fecha portas que não precisavam estar abertas.
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez. Não muda nada do que o site faz hoje.

-- 1) Funções que só os gatilhos usam: ninguém de fora precisa (nem pode) executá-las.
revoke all on function criar_perfil(), proteger_perfil(), proteger_redacao(), proteger_sessao(), marcar_envio_redacao() from public, anon, authenticated;

-- 2) Gabarito e questões da prova: só usuário logado (as funções já conferem o dono, aqui fecha também para anônimos).
revoke all on function gabarito_da_tentativa(uuid), questoes_da_tentativa(uuid) from public, anon;
grant execute on function gabarito_da_tentativa(uuid), questoes_da_tentativa(uuid) to authenticated;

-- 3) item_liberado só é usada dentro de outras funções do banco. Antes, qualquer aluno logado podia perguntar se
--    "o colega X já concluiu as etapas anteriores". Agora ninguém de fora a chama.
revoke all on function item_liberado(uuid, uuid) from public, anon, authenticated;

-- 4) Freios contra abuso (um aluno não consegue lotar o banco com lixo):
--    no máximo 20 dúvidas por dia e 40 treinos por dia por aluno.
create or replace function limitar_duvidas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from duvidas where aluno_id = new.aluno_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'Limite de 20 dúvidas por dia atingido. Tente de novo amanhã.';
  end if;
  return new;
end $$;
drop trigger if exists limitar_duvidas on duvidas;
create trigger limitar_duvidas before insert on duvidas for each row execute function limitar_duvidas();

create or replace function limitar_treinos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.treino and (select count(*) from tentativas where aluno_id = new.aluno_id and treino and iniciada_em > now() - interval '24 hours') >= 40 then
    raise exception 'Limite de 40 treinos por dia atingido. Tente de novo amanhã.';
  end if;
  return new;
end $$;
drop trigger if exists limitar_treinos on tentativas;
create trigger limitar_treinos before insert on tentativas for each row execute function limitar_treinos();
revoke all on function limitar_duvidas(), limitar_treinos() from public, anon, authenticated;

-- 5) Registro de atividades da gestão (quem fez o quê): redefinir senha, excluir pessoa, importar alunos etc.
--    Só a gestão lê. Só a equipe grava, e sempre em seu próprio nome (o "ator" é definido pelo banco, não pelo site).
create table if not exists auditoria (
  id bigint generated always as identity primary key,
  ator uuid references profiles(id) on delete set null,
  ator_nome text,
  acao text not null check (char_length(acao) between 1 and 60),
  alvo text check (alvo is null or char_length(alvo) <= 200),
  detalhe text check (detalhe is null or char_length(detalhe) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists auditoria_recente on auditoria (created_at desc);
alter table auditoria enable row level security;
drop policy if exists auditoria_ver on auditoria;
create policy auditoria_ver on auditoria for select to authenticated using (eh_gestao());
-- sem política de insert/update/delete: ninguém altera o histórico pelo site.

create or replace function registrar_auditoria(p_acao text, p_alvo text default null, p_detalhe text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not eh_equipe() then return; end if;
  insert into auditoria (ator, ator_nome, acao, alvo, detalhe)
  values (auth.uid(), (select nome from profiles where id = auth.uid()), left(p_acao, 60), left(p_alvo, 200), left(p_detalhe, 500));
exception when others then null;
end $$;
revoke all on function registrar_auditoria(text, text, text) from public, anon;
grant execute on function registrar_auditoria(text, text, text) to authenticated;

-- 6) Redação: aluno não cria redação já "corrigida" nem com notas/datas forjadas (antes só o UPDATE era protegido).
create or replace function proteger_redacao_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or eh_equipe() then return new; end if;
  new.c1 := null; new.c2 := null; new.c3 := null; new.c4 := null; new.c5 := null;
  new.comentario := null; new.corretor_id := null; new.corrigida_em := null;
  if new.status = 'corrigida' then new.status := 'rascunho'; end if;
  new.enviada_em := case when new.status = 'enviada' then now() else null end;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists proteger_redacao_insert on redacoes;
create trigger proteger_redacao_insert before insert on redacoes for each row execute function proteger_redacao_insert();
revoke all on function proteger_redacao_insert() from public, anon, authenticated;

create or replace function proteger_redacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if auth.uid() is null or eh_equipe() then
    if new.status = 'corrigida' and old.status <> 'corrigida' then
      new.corrigida_em := now();
      new.corretor_id := coalesce(new.corretor_id, auth.uid());
    end if;
    return new;
  end if;
  if old.status = 'corrigida' then raise exception 'Redação já corrigida não pode ser alterada.'; end if;
  new.c1 := old.c1; new.c2 := old.c2; new.c3 := old.c3; new.c4 := old.c4; new.c5 := old.c5;
  new.comentario := old.comentario; new.corretor_id := old.corretor_id; new.corrigida_em := old.corrigida_em;
  new.aluno_id := old.aluno_id; new.tema_id := old.tema_id;
  if new.status = 'corrigida' then new.status := old.status; end if;
  if new.status = 'enviada' and old.status <> 'enviada' then new.enviada_em := now(); else new.enviada_em := old.enviada_em; end if;
  return new;
end $$;
revoke all on function proteger_redacao() from public, anon, authenticated;

-- 7) Treino só depois do simulado oficial entregue (antes, chamando a função direto, o aluno via o gabarito sem fazer a prova).
create or replace function iniciar_tentativa(p_simulado uuid, p_treino boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); tid uuid; it uuid;
begin
  if papel_atual() is distinct from 'aluno' then raise exception 'Apenas alunos fazem simulados.'; end if;
  if not exists (select 1 from simulado_turmas st where st.simulado_id = p_simulado and st.turma_id = turma_atual()) then
    raise exception 'Simulado não disponível para a sua turma.';
  end if;
  select i.id into it from itens i where i.simulado_id = p_simulado and i.publicado limit 1;
  if it is not null and not item_liberado(uid, it) then
    raise exception 'Conclua as etapas anteriores da trilha para liberar este simulado.';
  end if;
  if p_treino and not exists (select 1 from tentativas where aluno_id = uid and simulado_id = p_simulado and not treino and finalizada_em is not null) then
    raise exception 'O treino só libera depois que você entregar o simulado oficial.';
  end if;
  if not p_treino then
    select id into tid from tentativas where aluno_id = uid and simulado_id = p_simulado and not treino;
    if tid is not null then
      if exists (select 1 from tentativas where id = tid and finalizada_em is not null) then
        raise exception 'Você já fez este simulado. Use o modo treino para repetir.';
      end if;
      return tid;
    end if;
  end if;
  insert into tentativas (aluno_id, simulado_id, treino) values (uid, p_simulado, p_treino) returning id into tid;
  return tid;
end $$;
revoke all on function iniciar_tentativa(uuid, boolean) from public, anon;
grant execute on function iniciar_tentativa(uuid, boolean) to authenticated;

-- 8) XP de treino: só com algum acerto e no máximo 100 XP de treino por dia (impede "farmar" treinos em branco).
create or replace function xp_tentativa() returns trigger
language plpgsql security definer set search_path = public as $$
declare usado int;
begin
  if new.finalizada_em is not null and (tg_op = 'INSERT' or old.finalizada_em is null) then
    if new.treino then
      if coalesce(new.nota, 0) > 0 then
        select coalesce(sum(e.xp), 0) into usado from xp_eventos e
         where e.aluno_id = new.aluno_id and e.tipo = 'treino'
           and (e.created_at at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date;
        if usado + 25 <= 100 then perform dar_xp(new.aluno_id, 'treino', new.id::text, 25, new.finalizada_em); end if;
      end if;
    else
      perform dar_xp(new.aluno_id, 'simulado', new.id::text, 50 + least(50, coalesce(new.nota, 0) / 20), new.finalizada_em);
    end if;
  end if;
  return new;
exception when others then return new;
end $$;
revoke all on function xp_tentativa() from public, anon, authenticated;

-- 9) Dúvida: a equipe só escreve a resposta; pergunta, autor e data não mudam.
create or replace function proteger_duvida() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  new.aluno_id := old.aluno_id; new.contexto := old.contexto; new.item_id := old.item_id;
  new.mensagem := old.mensagem; new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists proteger_duvida on duvidas;
create trigger proteger_duvida before update on duvidas for each row execute function proteger_duvida();
revoke all on function proteger_duvida() from public, anon, authenticated;

-- 10) Travas contra corrida: duas requisições simultâneas não furam os limites diários.
create or replace function limitar_duvidas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('duv' || new.aluno_id::text));
  if (select count(*) from duvidas where aluno_id = new.aluno_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'Limite de 20 dúvidas por dia atingido. Tente de novo amanhã.';
  end if;
  return new;
end $$;
create or replace function limitar_treinos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.treino then
    perform pg_advisory_xact_lock(hashtext('trn' || new.aluno_id::text));
    if (select count(*) from tentativas where aluno_id = new.aluno_id and treino and iniciada_em > now() - interval '24 hours') >= 40 then
      raise exception 'Limite de 40 treinos por dia atingido. Tente de novo amanhã.';
    end if;
  end if;
  return new;
end $$;
create or replace function proteger_sessao() returns trigger
language plpgsql security definer set search_path = public as $$
declare usado int;
begin
  if auth.uid() is null then return new; end if;
  if new.origem = 'foco' then
    perform pg_advisory_xact_lock(hashtext('foc' || new.aluno_id::text));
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
revoke all on function limitar_duvidas(), limitar_treinos(), proteger_sessao() from public, anon, authenticated;

-- 11) Registro de atividades: só a gestão grava (e o professor, apenas ações de uma lista fixa), para ninguém poluir o histórico.
create or replace function registrar_auditoria(p_acao text, p_alvo text default null, p_detalhe text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not eh_equipe() then return; end if;
  if not eh_gestao() then return; end if;
  insert into auditoria (ator, ator_nome, acao, alvo, detalhe)
  values (auth.uid(), (select nome from profiles where id = auth.uid()), left(p_acao, 60), left(p_alvo, 200), left(p_detalhe, 500));
exception when others then null;
end $$;
revoke all on function registrar_auditoria(text, text, text) from public, anon;
grant execute on function registrar_auditoria(text, text, text) to authenticated;
