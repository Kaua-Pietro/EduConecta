-- Massa de dados realista para o teste de carga: 8 turmas, 400 alunos, 24 professores, 2 gestores, ~240 aulas, 10 simulados,
-- histórico de estudo, progresso, tentativas e respostas. Roda só no banco de teste local (carga.sh).
\set ON_ERROR_STOP on
insert into turmas(nome) select 'T' || g from generate_series(1, 8) g;
insert into disciplinas(nome, area, ordem)
  select n, a::area_enem, o from (values ('História','humanas',1),('Geografia','humanas',2),('Português','linguagens',3),('Matemática','matematica',4),('Biologia','natureza',5),('Química','natureza',6)) v(n,a,o);
insert into competencias(area, codigo, nome) select 'humanas','C'||g,'Competência '||g from generate_series(1,5) g;
insert into modulos(disciplina_id, nome, ordem) select d.id, 'Módulo ' || m, m from disciplinas d, generate_series(1, 4) m;
insert into itens(modulo_id, tipo, titulo, minutos, ordem, competencia_id, url)
  select m.id, 'video', 'Aula ' || m.nome || '.' || g, 20, g, (select id from competencias order by random() limit 1), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' from modulos m, generate_series(1, 10) g;
insert into item_turmas select i.id, t.id from itens i, turmas t;
insert into questoes(disciplina_id, competencia_id, enunciado, alternativas, correta)
  select d.id, (select id from competencias order by random() limit 1), 'Questão ' || g || ' de ' || d.nome || ' com enunciado longo para simular peso real de texto ' || repeat('lorem ipsum ', 20), '["a","b","c","d","e"]', (random()*4)::int
  from disciplinas d, generate_series(1, 40) g;
insert into simulados(titulo, minutos) select 'Simulado ' || g, 60 from generate_series(1, 10) g;
insert into simulado_questoes select s.id, q.id, row_number() over () from (select id, row_number() over () rn from simulados) s
  join lateral (select id from questoes order by random() limit 20) q on true;
insert into simulado_turmas select s.id, t.id, null from simulados s, turmas t;

-- usuários: 400 alunos (50 por turma), 24 professores, 2 gestão
insert into auth.users(id, email, raw_user_meta_data)
  select gen_random_uuid(), 'u' || g || '@x.com', jsonb_build_object('nome', 'Pessoa ' || g) from generate_series(1, 426) g;
create table carga_pessoas as select row_number() over (order by email) n, id from auth.users;
update profiles p set status = 'ativo', turma_id = (select id from (select id, row_number() over (order by nome) r from turmas) t where t.r = ((c.n - 1) % 8) + 1)
  from carga_pessoas c where c.id = p.id and c.n <= 400;
update profiles p set status = 'ativo', papel = 'professor' from carga_pessoas c where c.id = p.id and c.n between 401 and 424;
update profiles p set status = 'ativo', papel = 'gestao' from carga_pessoas c where c.id = p.id and c.n > 424;
insert into professor_turmas select c.id, (select id from (select id, row_number() over (order by nome) r from turmas) t where t.r = ((c.n - 401) % 8) + 1)
  from carga_pessoas c where c.n between 401 and 424;
insert into professor_turmas select c.id, (select id from (select id, row_number() over (order by nome) r from turmas) t where t.r = ((c.n - 401 + 3) % 8) + 1)
  from carga_pessoas c where c.n between 401 and 424 on conflict do nothing;

-- histórico (os gatilhos de XP disparam como na vida real)
insert into progresso(aluno_id, item_id, pct, concluido_em)
  select c.id, i.id, 100, now() - make_interval(secs => random() * 60 * 86400) from carga_pessoas c join lateral (select id from itens order by random() limit 60) i on true where c.n <= 400;
insert into sessoes_estudo(aluno_id, minutos, feito_em)
  select c.id, 10 + (random() * 80)::int, now() - make_interval(secs => random() * 60 * 86400) from carga_pessoas c, generate_series(1, 40) where c.n <= 400;
insert into tentativas(aluno_id, simulado_id, finalizada_em, nota, acertos, total)
  select c.id, s.id, now() - make_interval(secs => random() * 40 * 86400), (random() * 1000)::int, (random() * 20)::int, 20 from carga_pessoas c join lateral (select id from simulados order by random() limit 6) s on true where c.n <= 400;
insert into respostas select t.id, sq.questao_id, (random() * 4)::int from tentativas t join simulado_questoes sq on sq.simulado_id = t.simulado_id;
insert into flashcards(aluno_id, frente, verso) select c.id, 'f' || g, 'v' || g from carga_pessoas c, generate_series(1, 30) g where c.n <= 400;
analyze;
