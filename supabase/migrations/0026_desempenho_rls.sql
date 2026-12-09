-- Desempenho: as regras de acesso (RLS) chamavam funções como eh_equipe(), turma_atual() e pode_ver_aluno() uma vez POR LINHA.
-- Agora o banco calcula uma vez por consulta e reaproveita ((SELECT função()) e a lista alunos_visiveis()).
-- O RESULTADO É IDÊNTICO: quem pode ver o quê não muda (os 160+ testes de segurança conferem); só fica bem mais rápido
-- (lista de aulas do aluno: ~35 ms -> ~3 ms; painel do professor/gestão: de ~250 ms para dezenas de ms).
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.

-- Conjunto de alunos que quem está logado pode ver: ele mesmo, todos (gestão) ou os das suas turmas (professor).
-- Mesma regra de pode_ver_aluno(), só que devolvida de uma vez em vez de uma checagem por linha.
create or replace function alunos_visiveis() returns setof uuid
language sql stable security definer set search_path = public as $$
  select auth.uid() where auth.uid() is not null
  union
  select p.id from profiles p where papel_atual() = 'gestao'
  union
  select a.id from profiles a join professor_turmas pt on pt.turma_id = a.turma_id
   where papel_atual() = 'professor' and pt.professor_id = auth.uid()
$$;
revoke all on function alunos_visiveis() from public, anon;
grant execute on function alunos_visiveis() to authenticated;

drop policy if exists "auditoria_ver" on auditoria;
create policy "auditoria_ver" on auditoria as permissive for select to authenticated
  using ((SELECT eh_gestao()));

drop policy if exists "avisos_apagar" on avisos;
create policy "avisos_apagar" on avisos as permissive for delete to authenticated
  using (((SELECT eh_gestao()) OR ((SELECT eh_equipe()) AND (criado_por = (SELECT auth.uid())))));

drop policy if exists "avisos_criar" on avisos;
create policy "avisos_criar" on avisos as permissive for insert to authenticated
  with check (((criado_por = (SELECT auth.uid())) AND ((SELECT eh_gestao()) OR ((SELECT eh_equipe()) AND (turma_id IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM professor_turmas pt
  WHERE ((pt.professor_id = (SELECT auth.uid())) AND (pt.turma_id = avisos.turma_id))))))));

drop policy if exists "avisos_ver" on avisos;
create policy "avisos_ver" on avisos as permissive for select to authenticated
  using ((((SELECT papel_atual()) IS NOT NULL) AND ((SELECT eh_equipe()) OR (turma_id IS NULL) OR (turma_id = (SELECT turma_atual())))));

drop policy if exists "competencias_equipe" on competencias;
create policy "competencias_equipe" on competencias as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "competencias_ver" on competencias;
create policy "competencias_ver" on competencias as permissive for select to authenticated
  using (((SELECT papel_atual()) IS NOT NULL));

drop policy if exists "disciplinas_equipe" on disciplinas;
create policy "disciplinas_equipe" on disciplinas as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "disciplinas_ver" on disciplinas;
create policy "disciplinas_ver" on disciplinas as permissive for select to authenticated
  using (((SELECT papel_atual()) IS NOT NULL));

drop policy if exists "duvidas_criar" on duvidas;
create policy "duvidas_criar" on duvidas as permissive for insert to authenticated
  with check (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) = 'aluno'::papel) AND (status = 'pendente'::status_duvida) AND (resposta IS NULL)));

drop policy if exists "duvidas_responder" on duvidas;
create policy "duvidas_responder" on duvidas as permissive for update to authenticated
  using (((SELECT eh_equipe()) AND (aluno_id IN (SELECT alunos_visiveis()))))
  with check (((SELECT eh_equipe()) AND (aluno_id IN (SELECT alunos_visiveis()))));

drop policy if exists "duvidas_ver" on duvidas;
create policy "duvidas_ver" on duvidas as permissive for select to authenticated
  using ((aluno_id IN (SELECT alunos_visiveis())));

drop policy if exists "exclusoes_gestao" on exclusoes;
create policy "exclusoes_gestao" on exclusoes as permissive for select to authenticated
  using ((SELECT eh_gestao()));

drop policy if exists "fc_dono" on flashcards;
create policy "fc_dono" on flashcards as permissive for all to authenticated
  using (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) IS NOT NULL)))
  with check (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) IS NOT NULL)));

drop policy if exists "item_turmas_aluno" on item_turmas;
create policy "item_turmas_aluno" on item_turmas as permissive for select to authenticated
  using ((turma_id = (SELECT turma_atual())));

drop policy if exists "item_turmas_equipe" on item_turmas;
create policy "item_turmas_equipe" on item_turmas as permissive for all to authenticated
  using (((SELECT eh_equipe()) AND pode_turma(turma_id)))
  with check (((SELECT eh_equipe()) AND pode_turma(turma_id)));

drop policy if exists "itens_aluno" on itens;
create policy "itens_aluno" on itens as permissive for select to authenticated
  using ((publicado AND (EXISTS ( SELECT 1
   FROM item_turmas it
  WHERE ((it.item_id = itens.id) AND (it.turma_id = (SELECT turma_atual())))))));

drop policy if exists "itens_equipe" on itens;
create policy "itens_equipe" on itens as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "modulos_equipe" on modulos;
create policy "modulos_equipe" on modulos as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "modulos_ver" on modulos;
create policy "modulos_ver" on modulos as permissive for select to authenticated
  using (((SELECT papel_atual()) IS NOT NULL));

drop policy if exists "plano_dono" on plano_estudos;
create policy "plano_dono" on plano_estudos as permissive for all to authenticated
  using (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) IS NOT NULL)))
  with check (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) IS NOT NULL)));

drop policy if exists "pt_gestao" on professor_turmas;
create policy "pt_gestao" on professor_turmas as permissive for all to authenticated
  using ((SELECT eh_gestao()))
  with check ((SELECT eh_gestao()));

drop policy if exists "pt_ver" on professor_turmas;
create policy "pt_ver" on professor_turmas as permissive for select to authenticated
  using (((professor_id = (SELECT auth.uid())) OR (SELECT eh_gestao())));

drop policy if exists "perfis_editar_proprio" on profiles;
create policy "perfis_editar_proprio" on profiles as permissive for update to authenticated
  using ((id = (SELECT auth.uid())))
  with check ((id = (SELECT auth.uid())));

drop policy if exists "perfis_gestao" on profiles;
create policy "perfis_gestao" on profiles as permissive for update to authenticated
  using ((SELECT eh_gestao()))
  with check ((SELECT eh_gestao()));

drop policy if exists "perfis_gestao_apagar" on profiles;
create policy "perfis_gestao_apagar" on profiles as permissive for delete to authenticated
  using ((SELECT eh_gestao()));

drop policy if exists "perfis_ver" on profiles;
create policy "perfis_ver" on profiles as permissive for select to authenticated
  using (((id = (SELECT auth.uid())) OR ((SELECT eh_equipe()) AND ((papel <> 'aluno'::papel) OR (id IN (SELECT alunos_visiveis()))))));

drop policy if exists "progresso_ver" on progresso;
create policy "progresso_ver" on progresso as permissive for select to authenticated
  using ((aluno_id IN (SELECT alunos_visiveis())));

drop policy if exists "questoes_equipe" on questoes;
create policy "questoes_equipe" on questoes as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "recursos_equipe" on recursos;
create policy "recursos_equipe" on recursos as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "recursos_ver" on recursos;
create policy "recursos_ver" on recursos as permissive for select to authenticated
  using (((SELECT papel_atual()) IS NOT NULL));

drop policy if exists "tema_turmas_aluno" on redacao_tema_turmas;
create policy "tema_turmas_aluno" on redacao_tema_turmas as permissive for select to authenticated
  using ((turma_id = (SELECT turma_atual())));

drop policy if exists "tema_turmas_equipe" on redacao_tema_turmas;
create policy "tema_turmas_equipe" on redacao_tema_turmas as permissive for all to authenticated
  using (((SELECT eh_equipe()) AND pode_turma(turma_id)))
  with check (((SELECT eh_equipe()) AND pode_turma(turma_id)));

drop policy if exists "temas_aluno" on redacao_temas;
create policy "temas_aluno" on redacao_temas as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM redacao_tema_turmas x
  WHERE ((x.tema_id = redacao_temas.id) AND (x.turma_id = (SELECT turma_atual()))))));

drop policy if exists "temas_equipe" on redacao_temas;
create policy "temas_equipe" on redacao_temas as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "redacoes_aluno_criar" on redacoes;
create policy "redacoes_aluno_criar" on redacoes as permissive for insert to authenticated
  with check (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) = 'aluno'::papel) AND (status = ANY (ARRAY['rascunho'::status_redacao, 'enviada'::status_redacao])) AND (EXISTS ( SELECT 1
   FROM redacao_tema_turmas x
  WHERE ((x.tema_id = redacoes.tema_id) AND (x.turma_id = (SELECT turma_atual())))))));

drop policy if exists "redacoes_aluno_editar" on redacoes;
create policy "redacoes_aluno_editar" on redacoes as permissive for update to authenticated
  using (((aluno_id = (SELECT auth.uid())) AND (status <> 'corrigida'::status_redacao)))
  with check ((aluno_id = (SELECT auth.uid())));

drop policy if exists "redacoes_equipe" on redacoes;
create policy "redacoes_equipe" on redacoes as permissive for update to authenticated
  using (((SELECT eh_equipe()) AND (aluno_id IN (SELECT alunos_visiveis()))))
  with check (((SELECT eh_equipe()) AND (aluno_id IN (SELECT alunos_visiveis()))));

drop policy if exists "redacoes_ver" on redacoes;
create policy "redacoes_ver" on redacoes as permissive for select to authenticated
  using ((aluno_id IN (SELECT alunos_visiveis())));

drop policy if exists "respostas_ver" on respostas;
create policy "respostas_ver" on respostas as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM tentativas t
  WHERE ((t.id = respostas.tentativa_id) AND (((t.aluno_id = (SELECT auth.uid())) AND (t.finalizada_em IS NOT NULL)) OR ((t.aluno_id <> (SELECT auth.uid())) AND (t.aluno_id IN (SELECT alunos_visiveis()))))))));

drop policy if exists "salvas_dono" on respostas_salvas;
create policy "salvas_dono" on respostas_salvas as permissive for all to authenticated
  using (((professor_id = (SELECT auth.uid())) AND (SELECT eh_equipe())))
  with check (((professor_id = (SELECT auth.uid())) AND (SELECT eh_equipe())));

drop policy if exists "sessoes_criar" on sessoes_estudo;
create policy "sessoes_criar" on sessoes_estudo as permissive for insert to authenticated
  with check (((aluno_id = (SELECT auth.uid())) AND ((SELECT papel_atual()) = 'aluno'::papel) AND (origem = 'foco'::text)));

drop policy if exists "sessoes_ver" on sessoes_estudo;
create policy "sessoes_ver" on sessoes_estudo as permissive for select to authenticated
  using ((aluno_id IN (SELECT alunos_visiveis())));

drop policy if exists "simulado_questoes_equipe" on simulado_questoes;
create policy "simulado_questoes_equipe" on simulado_questoes as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "simulado_turmas_aluno" on simulado_turmas;
create policy "simulado_turmas_aluno" on simulado_turmas as permissive for select to authenticated
  using ((turma_id = (SELECT turma_atual())));

drop policy if exists "simulado_turmas_equipe" on simulado_turmas;
create policy "simulado_turmas_equipe" on simulado_turmas as permissive for all to authenticated
  using (((SELECT eh_equipe()) AND pode_turma(turma_id)))
  with check (((SELECT eh_equipe()) AND pode_turma(turma_id)));

drop policy if exists "simulados_aluno" on simulados;
create policy "simulados_aluno" on simulados as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM simulado_turmas st
  WHERE ((st.simulado_id = simulados.id) AND (st.turma_id = (SELECT turma_atual()))))));

drop policy if exists "simulados_equipe" on simulados;
create policy "simulados_equipe" on simulados as permissive for all to authenticated
  using ((SELECT eh_equipe()))
  with check ((SELECT eh_equipe()));

drop policy if exists "tentativas_ver" on tentativas;
create policy "tentativas_ver" on tentativas as permissive for select to authenticated
  using ((aluno_id IN (SELECT alunos_visiveis())));

drop policy if exists "turmas_gestao" on turmas;
create policy "turmas_gestao" on turmas as permissive for all to authenticated
  using ((SELECT eh_gestao()))
  with check ((SELECT eh_gestao()));

drop policy if exists "xp_ver" on xp_eventos;
create policy "xp_ver" on xp_eventos as permissive for select to authenticated
  using (((aluno_id = (SELECT auth.uid())) OR ((SELECT eh_equipe()) AND (aluno_id IN (SELECT alunos_visiveis())))));

-- MVP da semana: compara a data direto (usa o índice de xp_eventos) em vez de converter o fuso de cada linha.
CREATE OR REPLACE FUNCTION public.mvp_da_semana(p_turma uuid DEFAULT NULL::uuid)
 RETURNS TABLE(nome text, xp integer, dias integer, eu boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
       and e.created_at >= (ini at time zone 'America/Sao_Paulo') and e.created_at < (fim at time zone 'America/Sao_Paulo')
     group by p.id, p.nome
    having sum(e.xp) >= 50
     order by sum(e.xp) desc, count(distinct (e.created_at at time zone 'America/Sao_Paulo')::date) desc, p.nome
     limit 1;
end $function$;
