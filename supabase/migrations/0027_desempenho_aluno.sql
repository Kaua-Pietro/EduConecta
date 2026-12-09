-- Análise de desempenho: por disciplina, por competência e evolução nos simulados, a partir do que o aluno JÁ entregou.
-- Vale a resposta mais recente de cada questão ("o que você domina hoje"); em branco conta como erro.
-- O aluno só enxerga o próprio; professor, só alunos das suas turmas; gestão, todos. Nada é revelado além do que o gabarito
-- do simulado entregue já mostra. Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.

create or replace function desempenho_do_aluno(p_aluno uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  alvo uuid := coalesce(p_aluno, auth.uid());
  r jsonb;
begin
  if auth.uid() is null or alvo is null then return null; end if;
  if alvo <> auth.uid() and not (eh_equipe() and pode_ver_aluno(alvo)) then return null; end if;
  if alvo = auth.uid() and papel_atual() is null then return null; end if;

  with resp as (
    select t.id as tentativa_id, q.id as questao_id, q.disciplina_id, q.competencia_id, t.finalizada_em,
           (r.marcada is not distinct from q.correta) as acertou
      from tentativas t
      join simulado_questoes sq on sq.simulado_id = t.simulado_id
      join questoes q on q.id = sq.questao_id
      left join respostas r on r.tentativa_id = t.id and r.questao_id = q.id
     where t.aluno_id = alvo and t.finalizada_em is not null
       and q.created_at <= t.finalizada_em
       and (not t.treino or exists (select 1 from respostas x where x.tentativa_id = t.id))
  ),
  ult as (select distinct on (questao_id) * from resp order by questao_id, finalizada_em desc, tentativa_id desc),
  disc as (
    select d.nome, d.area::text as area, count(*)::int as respondidas, count(*) filter (where u.acertou)::int as acertos
      from ult u join disciplinas d on d.id = u.disciplina_id group by d.id, d.nome, d.area
  ),
  comp as (
    select c.id, coalesce(c.nome, 'Sem competência') as nome, c.area::text as area, count(*)::int as respondidas, count(*) filter (where u.acertou)::int as acertos
      from ult u left join competencias c on c.id = u.competencia_id group by c.id, c.nome, c.area
  ),
  evo as (
    select s.titulo, t.finalizada_em, t.nota, t.acertos, t.total
      from tentativas t join simulados s on s.id = t.simulado_id
     where t.aluno_id = alvo and t.finalizada_em is not null and not t.treino
     order by t.finalizada_em desc limit 12
  ),
  reinc as (select questao_id from resp group by questao_id having count(*) filter (where not acertou) >= 2)
  select jsonb_build_object(
    'respondidas', (select count(*) from ult),
    'acertos', (select count(*) filter (where acertou) from ult),
    'ainda_erradas', (select count(*) filter (where not acertou) from ult),
    'reincidentes', (select count(*) from reinc),
    'por_disciplina', coalesce((select jsonb_agg(to_jsonb(d) order by (d.acertos::numeric / d.respondidas), d.nome) from disc d), '[]'::jsonb),
    'por_competencia', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'area', c.area, 'respondidas', c.respondidas, 'acertos', c.acertos)
                                                  order by (c.acertos::numeric / c.respondidas), c.nome) from comp c), '[]'::jsonb),
    'evolucao', coalesce((select jsonb_agg(jsonb_build_object('titulo', e.titulo, 'data', e.finalizada_em, 'nota', e.nota, 'acertos', e.acertos, 'total', e.total)
                                              order by e.finalizada_em) from evo e), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function desempenho_do_aluno(uuid) from public, anon;
grant execute on function desempenho_do_aluno(uuid) to authenticated;

-- Questões que o aluno ainda erra (resultado mais recente errado ou em branco), das mais novas para as mais antigas.
create or replace function meus_erros(p_limite int default 20)
returns table (questao_id uuid, enunciado text, alternativas jsonb, correta smallint, comentario text, competencia text, disciplina text)
language sql stable security definer set search_path = public as $$
  select x.id, x.enunciado, x.alternativas, x.correta, x.comentario, x.competencia, x.disciplina from (
    select distinct on (q.id) q.id, q.enunciado, q.alternativas, q.correta, q.comentario, c.nome as competencia, d.nome as disciplina,
           (r.marcada is not distinct from q.correta) as acertou, t.finalizada_em
      from tentativas t
      join simulado_questoes sq on sq.simulado_id = t.simulado_id
      join questoes q on q.id = sq.questao_id
      join disciplinas d on d.id = q.disciplina_id
      left join competencias c on c.id = q.competencia_id
      left join respostas r on r.tentativa_id = t.id and r.questao_id = q.id
     where t.aluno_id = auth.uid() and t.finalizada_em is not null and papel_atual() = 'aluno'
       and q.created_at <= t.finalizada_em
       and (not t.treino or exists (select 1 from respostas x where x.tentativa_id = t.id))
     order by q.id, t.finalizada_em desc, t.id desc
  ) x
  where not x.acertou
  order by x.finalizada_em desc
  limit greatest(1, least(coalesce(p_limite, 20), 60))
$$;
revoke all on function meus_erros(int) from public, anon;
grant execute on function meus_erros(int) to authenticated;
