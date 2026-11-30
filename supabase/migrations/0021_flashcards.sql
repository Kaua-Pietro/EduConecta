-- Flashcards pessoais do aluno, com revisão espaçada (caixas de 0 a 4). Cada aluno só vê e mexe nos próprios.
-- Rode no SQL Editor do Supabase, um bloco só. Seguro rodar mais de uma vez.

create table if not exists flashcards (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  materia text check (materia is null or char_length(materia) <= 40),
  frente text not null check (char_length(frente) between 1 and 400),
  verso text not null check (char_length(verso) between 1 and 800),
  caixa smallint not null default 0 check (caixa between 0 and 4),
  proxima date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists flashcards_aluno on flashcards (aluno_id, proxima);
alter table flashcards enable row level security;

drop policy if exists fc_dono on flashcards;
create policy fc_dono on flashcards for all to authenticated
  using (aluno_id = auth.uid() and papel_atual() is not null) with check (aluno_id = auth.uid() and papel_atual() is not null);

-- No máximo 300 cartões por aluno.
create or replace function limitar_flashcards() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from flashcards where aluno_id = new.aluno_id) >= 300 then
    raise exception 'Limite de 300 cartões atingido. Apague alguns para criar novos.';
  end if;
  return new;
end $$;
drop trigger if exists limitar_flashcards on flashcards;
create trigger limitar_flashcards before insert on flashcards for each row execute function limitar_flashcards();

revoke all on function limitar_flashcards() from public, anon, authenticated;
