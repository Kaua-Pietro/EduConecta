-- Plano de estudos do aluno: data da prova, horas por semana e dias em que ele estuda. Cada aluno só vê e mexe no próprio.
-- Rode no SQL Editor do Supabase, um bloco só. Seguro rodar mais de uma vez.
create table if not exists plano_estudos (
  aluno_id uuid primary key default auth.uid() references profiles(id) on delete cascade,
  data_prova date,
  horas_semana smallint not null default 8 check (horas_semana between 1 and 40),
  dias smallint[] not null default '{1,2,3,4,5}' check (cardinality(dias) between 1 and 7 and dias <@ array[0,1,2,3,4,5,6]::smallint[]),
  atualizado_em timestamptz not null default now()
);
alter table plano_estudos enable row level security;
drop policy if exists plano_dono on plano_estudos;
create policy plano_dono on plano_estudos for all to authenticated
  using (aluno_id = auth.uid() and papel_atual() is not null) with check (aluno_id = auth.uid() and papel_atual() is not null);

create or replace function proteger_plano() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if new.data_prova is not null and (new.data_prova < current_date - 1 or new.data_prova > current_date + 1100) then
    raise exception 'Data da prova inválida.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_plano on plano_estudos;
create trigger proteger_plano before insert or update on plano_estudos for each row execute function proteger_plano();
revoke all on function proteger_plano() from public, anon, authenticated;
