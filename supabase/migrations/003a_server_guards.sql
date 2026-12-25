-- 003a - Protecciones del servidor que no dependen de la sincronización central.
--
-- Son partes de la 003 y la 004, sin cambios, que se pueden aplicar solas y antes que ellas. Después, la 003 y la 004
-- se aplican igual: vuelven a crear estas piezas en su versión. No crea, cambia ni borra filas o columnas.
--
-- Qué queda fuera, y por qué (guardia de riesgo, 25-12-2026):
--   apply_sync_op, audit_log y updated_at: un APK 1.0.8 o anterior daría por rechazado un pago ya guardado al
--     reintentarlo, y la persona podría anotarlo dos veces. Esperan a que los teléfonos tengan un APK posterior al 1.0.8 (con el arreglo cf79973).
--   Rechazar movimientos de clientes archivados y cantidades con decimales: un teléfono viejo puede tener alguno sin enviar.
--
-- Volver atrás: supabase/rollback/003a_server_guards.sql (solo mientras no se hayan aplicado la 003 y la 004)

begin;

-- 1. Un cliente con deuda no se archiva. "for no key update" y no "for update" como en la 003: sin el check_credit_entry
--    de la 003, el bloqueo más fuerte podría cruzarse con un pago del mismo cliente en el mismo instante.
create or replace function public.prevent_client_archive_with_balance()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_balance numeric(12,2);
begin
  if new.archived and not old.archived then
    -- Explicitly hold the client row before the shared balance lock.
    perform 1
      from public.clients c
     where c.id = new.id and c.owner_id = new.owner_id
       for no key update;
    if not found then
      raise exception 'Customer not found.';
    end if;

    perform pg_advisory_xact_lock(hashtext(new.id::text));

    select coalesce(sum(case when e.kind = 'fiado' then e.amount else -e.amount end), 0)
      into v_balance
      from public.credit_entries e
     where e.client_id = new.id
       and e.owner_id = new.owner_id;

    if v_balance > 0 then
      raise exception 'Cannot archive a customer with an outstanding balance.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists clients_prevent_archive_with_balance on public.clients;
create trigger clients_prevent_archive_with_balance
  before update of archived on public.clients
  for each row execute function public.prevent_client_archive_with_balance();

-- 2. Lo vencido se calcula como en la app: los pagos cubren primero el fiado más antiguo. El saldo no cambia
create or replace view public.client_balances with (security_invoker = true) as
with ledger as (
  select
    e.client_id,
    e.kind,
    e.amount,
    e.due_date,
    -- credit accumulated up to this row, and everything the customer has paid
    sum(e.amount) filter (where e.kind = 'fiado')
      over (partition by e.client_id order by e.created_at, e.id rows unbounded preceding) as credit_so_far,
    coalesce(sum(e.amount) filter (where e.kind = 'pago') over (partition by e.client_id), 0) as paid
  from public.credit_entries e
)
select
  c.id as client_id,
  c.owner_id,
  coalesce(sum(l.amount) filter (where l.kind = 'fiado'), 0) as total_fiado,
  coalesce(sum(l.amount) filter (where l.kind = 'pago'), 0) as total_pagado,
  coalesce(sum(case when l.kind = 'fiado' then l.amount else -l.amount end), 0) as balance,
  -- what is left unpaid of each credit whose due date has passed
  coalesce(sum(least(l.amount, greatest(l.credit_so_far - l.paid, 0)))
    filter (where l.kind = 'fiado' and l.due_date < (now() at time zone 'America/Panama')::date), 0) as overdue_balance
from public.clients c
left join ledger l on l.client_id = c.id
group by c.id, c.owner_id;

-- 3. Fechas que decide el servidor
-- A movement cannot be dated in the future (a phone with the wrong clock): same rule as register_fiado_sale
create or replace function public.limit_entry_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := least(new.created_at, now());
  return new;
end;
$$;

drop trigger if exists credit_entry_date_guard on public.credit_entries;
create trigger credit_entry_date_guard
  before insert on public.credit_entries
  for each row execute function public.limit_entry_date();

create or replace function public.limit_contact_messages()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now(); -- the server decides the time: otherwise the limit could be skipped with an old date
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

-- 4. Índices de claves foráneas
create index if not exists credit_entry_items_entry_idx on public.credit_entry_items (entry_id);
create index if not exists credit_entry_items_product_idx on public.credit_entry_items (product_id);
create index if not exists credit_entry_items_owner_idx on public.credit_entry_items (owner_id);
create index if not exists reminders_client_idx on public.reminders (client_id);
create index if not exists reminders_owner_idx on public.reminders (owner_id);
create index if not exists contact_messages_user_created_idx on public.contact_messages (user_id, created_at desc);

commit;
