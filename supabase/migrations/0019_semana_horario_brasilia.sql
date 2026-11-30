-- A "semana" do painel (estudo da semana, meta, alunos em risco) passa a começar na segunda-feira às 00:00
-- no horário de Brasília. Antes usava o horário de Londres (UTC) e errava por 3 horas na virada do domingo.
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.
create or replace view painel_alunos with (security_invoker = true) as
select p.id, p.nome, p.turma_id, p.meta_semanal_min,
  coalesce((select sum(s.minutos) from sessoes_estudo s
             where s.aluno_id = p.id
               and s.feito_em >= (date_trunc('week', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')), 0)::int as min_semana,
  (select max(s.feito_em) from sessoes_estudo s where s.aluno_id = p.id) as ultimo_estudo,
  (select round(avg(t.nota)) from tentativas t where t.aluno_id = p.id and t.finalizada_em is not null and not t.treino)::int as media
from profiles p where p.papel = 'aluno' and p.status = 'ativo';
