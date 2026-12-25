-- Deshace la 003a: deja las funciones y la vista como estaban en la base real el 25 de diciembre de 2026.
-- No toca filas ni columnas. Los índices se quedan: solo aceleran las lecturas.
-- No usar si ya se aplicaron la 003 y la 004: quitaría protecciones que también son suyas.
begin;

drop trigger if exists clients_prevent_archive_with_balance on public.clients;
drop function if exists public.prevent_client_archive_with_balance();
drop trigger if exists credit_entry_date_guard on public.credit_entries;
drop function if exists public.limit_entry_date();

create or replace function public.limit_contact_messages()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.contact_messages m
     where m.user_id = new.user_id
       and m.created_at > now() - interval '1 minute'
  ) then
    raise exception 'Please wait a minute before sending another message.';
  end if;
  return new;
end;
$$;

create or replace view public.client_balances with (security_invoker = true) as
select
  c.id as client_id,
  c.owner_id,
  coalesce(sum(case when e.kind = 'fiado' then e.amount end), 0) as total_fiado,
  coalesce(sum(case when e.kind = 'pago' then e.amount end), 0) as total_pagado,
  coalesce(sum(case when e.kind = 'fiado' then e.amount else -e.amount end), 0) as balance,
  greatest(
    coalesce(sum(case when e.kind = 'fiado' and e.due_date < (now() at time zone 'America/Panama')::date then e.amount end), 0)
      - coalesce(sum(case when e.kind = 'pago' then e.amount end), 0), 0) as overdue_balance
from public.clients c
left join public.credit_entries e on e.client_id = c.id
group by c.id, c.owner_id;

commit;
