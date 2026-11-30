-- Registro de saídas da tela durante o simulado (só informa o professor; não bloqueia nem encerra nada).
-- Rode no SQL Editor do Supabase, um bloco só. É seguro rodar mais de uma vez.

alter table tentativas add column if not exists saidas int not null default 0;
alter table tentativas add column if not exists fora_seg int not null default 0;

-- O aluno não tem permissão de alterar "tentativas" direto: o registro passa por esta função.
-- Só aceita a própria tentativa, ainda em andamento, e os números só podem subir (não dá para "apagar" saídas).
create or replace function registrar_saidas(p_tentativa uuid, p_saidas int, p_segundos int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tentativas
     set saidas   = greatest(saidas,   least(greatest(coalesce(p_saidas, 0), 0), 500)),
         fora_seg = greatest(fora_seg, least(greatest(coalesce(p_segundos, 0), 0), 36000))
   where id = p_tentativa and aluno_id = auth.uid() and finalizada_em is null;
end $$;

revoke all on function registrar_saidas(uuid, int, int) from public, anon;
grant execute on function registrar_saidas(uuid, int, int) to authenticated;
