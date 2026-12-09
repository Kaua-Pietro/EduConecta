-- Ajuste do plano de estudos: a data da prova só é conferida quando muda.
-- (Antes, depois que a prova passava, o aluno não conseguia nem trocar as horas.) Seguro rodar mais de uma vez.
create or replace function proteger_plano() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if new.data_prova is not null and (tg_op = 'INSERT' or new.data_prova is distinct from old.data_prova)
     and (new.data_prova < current_date - 1 or new.data_prova > current_date + 1100) then
    raise exception 'Data da prova inválida.';
  end if;
  return new;
end $$;
revoke all on function proteger_plano() from public, anon, authenticated;
