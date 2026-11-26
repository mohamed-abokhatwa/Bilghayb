-- Account recovery without e-mail: the app creates a random recovery code
-- (XXXX-XXXX-XXXX-XXXX). This function turns the user's anonymous account into a
-- password account whose login is derived from the first 8 characters of the code
-- and whose password is the whole code (stored only as a bcrypt hash).
-- On a new phone the user types the code and the app signs in with it.
-- No e-mail is ever sent: the address uses a reserved internal domain.
create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_recovery_code(p_code text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  em text;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_code !~ '^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$' then raise exception 'bad code'; end if;
  em := lower(replace(substr(p_code, 1, 9), '-', '')) || '@restore.bilghayb.app';
  if exists (select 1 from auth.users where email = em and id <> uid) then return 'taken'; end if;
  update auth.users
     set email = em,
         encrypted_password = extensions.crypt(p_code, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         is_anonymous = false,
         updated_at = now()
   where id = uid;
  return 'ok';
end $$;

revoke all on function public.set_recovery_code(text) from public, anon;
grant execute on function public.set_recovery_code(text) to authenticated;
