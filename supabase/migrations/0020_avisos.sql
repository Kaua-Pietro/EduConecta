-- Mural de avisos: a equipe publica, o aluno lê na tela inicial.
-- turma_id vazio = aviso para a escola toda (só a gestão publica). Rode no SQL Editor, um bloco só. Seguro rodar mais de uma vez.

create table if not exists avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text not null check (char_length(texto) between 1 and 1500),
  turma_id uuid references turmas(id) on delete cascade,
  criado_por uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists avisos_recentes on avisos (created_at desc);
alter table avisos enable row level security;

drop policy if exists avisos_ver on avisos;
create policy avisos_ver on avisos for select to authenticated
  using (papel_atual() is not null and (eh_equipe() or turma_id is null or turma_id = turma_atual()));   -- só quem tem cadastro ativo

drop policy if exists avisos_criar on avisos;
create policy avisos_criar on avisos for insert to authenticated
  with check (
    criado_por = auth.uid() and (
      eh_gestao()
      or (eh_equipe() and turma_id is not null and exists (select 1 from professor_turmas pt where pt.professor_id = auth.uid() and pt.turma_id = avisos.turma_id))
    )
  );

drop policy if exists avisos_apagar on avisos;
create policy avisos_apagar on avisos for delete to authenticated
  using (eh_gestao() or (eh_equipe() and criado_por = auth.uid()));
