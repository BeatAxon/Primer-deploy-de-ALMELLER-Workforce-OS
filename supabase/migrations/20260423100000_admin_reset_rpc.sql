-- =============================================================================
-- RPC admin_reset_demo_users
-- Permite al service_role borrar usuarios de auth.users por email, para que
-- el seed pueda recrearlos limpios sin depender de listUsers (que falla si
-- hay filas rotas dejadas por seeds SQL previos).
-- =============================================================================

create or replace function public.admin_reset_demo_users(emails text[])
returns int
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  affected int;
begin
  delete from auth.users where email = any(emails);
  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke all on function public.admin_reset_demo_users(text[]) from public;
revoke all on function public.admin_reset_demo_users(text[]) from anon, authenticated;
grant execute on function public.admin_reset_demo_users(text[]) to service_role;
