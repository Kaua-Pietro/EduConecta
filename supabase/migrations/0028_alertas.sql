-- Painel de alertas para professor e gestão: o que merece atenção agora.
--  * alunos sem estudar há 7 dias ou mais (ou que nunca estudaram);
--  * turmas em que menos da metade dos alunos estudou nos últimos 7 dias;
--  * questões com muitos erros (60% ou mais, com pelo menos 5 respostas) nos simulados oficiais entregues.
-- Professor vê só as suas turmas; gestão vê todas; aluno e anônimo não executam. Só leitura.
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.

create or replace function alertas_equipe() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if auth.uid() is null or not eh_equipe() then return null; end if;

  with meus as (
    select p.id, p.nome, p.turma_id,
           (select max(s.feito_em) from sessoes_estudo s where s.aluno_id = p.id) as ultimo
      from profiles p
     where p.papel = 'aluno' and p.status = 'ativo' and p.id in (select alunos_visiveis())
  ),
  sumidos as (
    select m.id, m.nome, t.nome as turma, m.ultimo,
           case when m.ultimo is null then null else floor(extract(epoch from now() - m.ultimo) / 86400)::int end as dias
      from meus m left join turmas t on t.id = m.turma_id
     where m.ultimo is null or m.ultimo < now() - interval '7 days'
  ),
  por_turma as (
    select t.id, t.nome, count(*)::int as alunos,
           count(*) filter (where m.ultimo >= now() - interval '7 days')::int as ativos
      from meus m join turmas t on t.id = m.turma_id group by t.id, t.nome
  ),
  erros as (
    select q.id, left(q.enunciado, 160) as enunciado, c.nome as competencia, d.nome as disciplina,
           count(*)::int as respostas,
           count(*) filter (where r.marcada is distinct from q.correta)::int as erros
      from tentativas t
      join simulado_questoes sq on sq.simulado_id = t.simulado_id
      join questoes q on q.id = sq.questao_id
      join disciplinas d on d.id = q.disciplina_id
      left join competencias c on c.id = q.competencia_id
      left join respostas r on r.tentativa_id = t.id and r.questao_id = q.id
     where t.finalizada_em is not null and not t.treino and t.aluno_id in (select id from meus)
       and q.created_at <= t.finalizada_em   -- questão acrescentada depois da entrega não conta como erro
     group by q.id, q.enunciado, c.nome, d.nome
    having count(*) >= 5 and count(*) filter (where r.marcada is distinct from q.correta) * 10 >= count(*) * 6
  )
  select jsonb_build_object(
    'alunos_ativos', (select count(*) from meus),
    'sumidos_total', (select count(*) from sumidos),
    'sumidos', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome, 'turma', s.turma, 'dias', s.dias)
                                           order by s.dias desc nulls first, s.nome) from (select * from sumidos order by dias desc nulls first, nome limit 30) s), '[]'::jsonb),
    'turmas_baixas', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'nome', x.nome, 'alunos', x.alunos, 'ativos', x.ativos) order by (x.ativos::numeric / x.alunos), x.nome)
                                from por_turma x where x.alunos >= 3 and x.ativos * 2 < x.alunos), '[]'::jsonb),
    'questoes_dificeis', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'enunciado', e.enunciado, 'competencia', e.competencia, 'disciplina', e.disciplina, 'respostas', e.respostas, 'erros', e.erros)
                                     order by (e.erros::numeric / e.respostas) desc, e.respostas desc) from (select * from erros order by (erros::numeric / respostas) desc, respostas desc limit 10) e), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function alertas_equipe() from public, anon;
grant execute on function alertas_equipe() to authenticated;
