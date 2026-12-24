-- 004 - Permisos explícitos, errores técnicos reintentables y arreglos pequeños.
--
-- Antes: la 003 (o un schema.sql que ya la incluya). Se puede ejecutar más de una vez.
-- No modifica ni borra ninguna fila, y no cambia límites, saldos ni quién ve qué (RLS queda igual).
--
-- Qué cambia:
--   1. apply_sync_op ya no responde "applied" a un tipo que no conoce, y solo rechaza para siempre lo que
--      impide una regla. Un fallo técnico (bloqueo, permiso, tiempo agotado) se devuelve como error y se reintenta.
--   2. client_balances calcula lo vencido como la app: los pagos cubren primero el fiado más antiguo.
--   3. Un movimiento no puede quedar con fecha futura, y la fecha de un mensaje de contacto la pone el servidor.
--   4. Índices en las claves foráneas.
--   5. app_releases y su bucket, que solo estaban en schema.sql.
--   6. GRANT explícitos: los proyectos nuevos de Supabase ya no los dan solos.
--
-- Compatibilidad: funciona con la web y con las versiones de Android ya instaladas (mismas firmas y mismas respuestas).
-- Orden: primero este SQL y después la app; al revés tampoco se rompe nada.
-- Volver atrás: ejecutar otra vez la 003 (restaura apply_sync_op) y, si hace falta,
--   drop trigger credit_entry_date_guard on public.credit_entries;
--   Los índices y los GRANT se pueden dejar.

begin;

-- 1. Sincronización ----------------------------------------------------------------------------------
create or replace function public.apply_sync_op(p_op jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_owner  uuid := auth.uid();
  v_id     uuid := nullif(p_op ->> 'id', '')::uuid;
  v_type   text := p_op ->> 'type';
  v_rid    uuid := nullif(p_op ->> 'record_id', '')::uuid;
  v_pay    jsonb := coalesce(p_op -> 'payload', '{}'::jsonb);
  v_base   timestamptz := nullif(p_op ->> 'base_version', '')::timestamptz;
  v_force  boolean := coalesce((p_op ->> 'force')::boolean, false);
  v_when   timestamptz := least(coalesce(nullif(p_op ->> 'occurred_at', '')::timestamptz, now()), now());
  v_table  text;
  v_oper   text;
  v_status text := 'applied';
  v_msg    text;
  v_old    jsonb;
  v_new    jsonb;
  v_prev   record;
begin
  if v_owner is null then
    raise exception 'Not authenticated.';
  end if;
  if v_id is null or v_type is null then
    raise exception 'Invalid operation.';
  end if;

  -- Serialize the idempotency check, the write and its audit row as one unit.
  perform pg_advisory_xact_lock(hashtext(v_owner::text), hashtext(v_id::text));

  -- Already received? (a retry after a lost answer)
  select a.status, a.message into v_prev
    from public.audit_log a
   where a.id = v_id and a.owner_id = v_owner;
  if found then
    return jsonb_build_object(
      'status', case when v_prev.status = 'applied' then 'duplicate' else v_prev.status end,
      'message', v_prev.message
    );
  end if;

  v_table := case split_part(v_type, '.', 1)
    when 'client'   then 'clients'
    when 'product'  then 'products'
    when 'credit'   then 'credit_entries'
    when 'sale'     then 'credit_entries'
    when 'reminder' then 'reminders'
    when 'profile'  then 'profiles'
  end;
  -- An unknown type is an error, never "applied": the phone keeps the change until this function knows it.
  -- It is raised here, before the audit row, so the same operation can be sent again after updating the SQL.
  if v_table is null or v_type not in (
    'client.create', 'client.update', 'client.archive',
    'product.create', 'product.update', 'product.archive',
    'credit.fiado', 'credit.pago', 'sale.fiado', 'reminder.log', 'profile.update'
  ) then
    raise exception 'Unknown operation type.';
  end if;
  v_oper := case when v_type like '%.archive' then 'delete'
                 when v_type like '%.update'  then 'update'
                 else 'create' end;

  -- Everything inside this block is undone if a rule rejects the change
  begin
    if v_type = 'client.create' then
      insert into public.clients (id, name, phone, credit_limit)
      values (coalesce(v_rid, gen_random_uuid()), v_pay ->> 'name', nullif(v_pay ->> 'phone', ''), nullif(v_pay ->> 'credit_limit', '')::numeric)
      returning to_jsonb(clients) into v_new;

    elsif v_type in ('client.update', 'client.archive') then
      select to_jsonb(c) into v_old from public.clients c where c.id = v_rid for update; -- two devices: one waits
      if v_old is null then
        raise exception 'Customer not found.';
      end if;
      if v_type = 'client.update' and not v_force and v_base is not null
         and (v_old ->> 'updated_at')::timestamptz <> v_base then
        v_status := 'conflict';
        v_msg := 'The customer was changed on another device.';
        v_new := v_old;
      elsif v_type = 'client.archive' then
        update public.clients set archived = true where id = v_rid returning to_jsonb(clients) into v_new;
      else
        update public.clients set
          name         = case when v_pay ? 'name' then v_pay ->> 'name' else name end,
          phone        = case when v_pay ? 'phone' then nullif(v_pay ->> 'phone', '') else phone end,
          credit_limit = case when v_pay ? 'credit_limit' then nullif(v_pay ->> 'credit_limit', '')::numeric else credit_limit end
        where id = v_rid
        returning to_jsonb(clients) into v_new;
      end if;

    elsif v_type = 'product.create' then
      insert into public.products (id, name, category, price, stock, unit, min_stock, image_url)
      values (
        coalesce(v_rid, gen_random_uuid()),
        v_pay ->> 'name',
        nullif(v_pay ->> 'category', ''),
        coalesce(nullif(v_pay ->> 'price', '')::numeric, 0),
        coalesce(nullif(v_pay ->> 'stock', '')::numeric, 0),
        coalesce(nullif(v_pay ->> 'unit', ''), 'unit'),
        coalesce(nullif(v_pay ->> 'min_stock', '')::numeric, 0),
        nullif(v_pay ->> 'image_url', '')
      )
      returning to_jsonb(products) into v_new;

    elsif v_type in ('product.update', 'product.archive') then
      select to_jsonb(p) into v_old from public.products p where p.id = v_rid for update;
      if v_old is null then
        raise exception 'Product not found.';
      end if;
      if v_type = 'product.update' and not v_force and v_base is not null
         and (v_old ->> 'updated_at')::timestamptz <> v_base then
        v_status := 'conflict';
        v_msg := 'The product was changed on another device.';
        v_new := v_old;
      elsif v_type = 'product.archive' then
        update public.products set archived = true where id = v_rid returning to_jsonb(products) into v_new;
      else
        update public.products set
          name      = case when v_pay ? 'name' then v_pay ->> 'name' else name end,
          category  = case when v_pay ? 'category' then nullif(v_pay ->> 'category', '') else category end,
          price     = case when v_pay ? 'price' then (v_pay ->> 'price')::numeric else price end,
          stock     = case when v_pay ? 'stock' then (v_pay ->> 'stock')::numeric else stock end,
          unit      = case when v_pay ? 'unit' then coalesce(nullif(v_pay ->> 'unit', ''), unit) else unit end,
          min_stock = case when v_pay ? 'min_stock' then (v_pay ->> 'min_stock')::numeric else min_stock end,
          image_url = case when v_pay ? 'image_url' then nullif(v_pay ->> 'image_url', '') else image_url end
        where id = v_rid
        returning to_jsonb(products) into v_new;
      end if;

    elsif v_type in ('credit.fiado', 'credit.pago') then
      -- The date of the sale is when it happened on the device (it may have been offline)
      insert into public.credit_entries (id, client_id, kind, amount, description, due_date, created_at)
      values (
        coalesce(v_rid, gen_random_uuid()),
        (v_pay ->> 'client_id')::uuid,
        case when v_type = 'credit.fiado' then 'fiado' else 'pago' end,
        (v_pay ->> 'amount')::numeric,
        nullif(v_pay ->> 'description', ''),
        case
          when nullif(v_pay ->> 'due_date', '') is not null then (v_pay ->> 'due_date')::date
          when v_type = 'credit.fiado' then
            (v_when at time zone 'America/Panama')::date
            + coalesce((select p.default_due_days from public.profiles p where p.id = v_owner), 15)
        end,
        v_when
      )
      returning to_jsonb(credit_entries) into v_new;

    elsif v_type = 'sale.fiado' then
      v_rid := public.register_fiado_sale(
        (v_pay ->> 'client_id')::uuid,
        v_pay -> 'items',
        nullif(v_pay ->> 'due_date', '')::date,
        nullif(v_pay ->> 'note', ''),
        v_rid,    -- clave de idempotencia = id de la operación
        v_when    -- fecha original de la venta
      );
      select to_jsonb(e) into v_new from public.credit_entries e where e.id = v_rid;

    elsif v_type = 'reminder.log' then
      insert into public.reminders (id, client_id, channel, message, sent_at)
      values (coalesce(v_rid, gen_random_uuid()), (v_pay ->> 'client_id')::uuid, 'whatsapp', nullif(v_pay ->> 'message', ''), v_when)
      returning to_jsonb(reminders) into v_new;

    elsif v_type = 'profile.update' then
      insert into public.profiles (id) values (v_owner) on conflict (id) do nothing;
      select to_jsonb(p) into v_old from public.profiles p where p.id = v_owner;
      update public.profiles set
        full_name             = case when v_pay ? 'full_name' then v_pay ->> 'full_name' else full_name end,
        store_name            = case when v_pay ? 'store_name' then v_pay ->> 'store_name' else store_name end,
        phone                 = case when v_pay ? 'phone' then v_pay ->> 'phone' else phone end,
        address               = case when v_pay ? 'address' then v_pay ->> 'address' else address end,
        ruc                   = case when v_pay ? 'ruc' then v_pay ->> 'ruc' else ruc end,
        default_credit_limit  = case when v_pay ? 'default_credit_limit' then (v_pay ->> 'default_credit_limit')::numeric else default_credit_limit end,
        default_due_days      = case when v_pay ? 'default_due_days' then (v_pay ->> 'default_due_days')::integer else default_due_days end,
        auto_block            = case when v_pay ? 'auto_block' then (v_pay ->> 'auto_block')::boolean else auto_block end,
        notifications_enabled = case when v_pay ? 'notifications_enabled' then (v_pay ->> 'notifications_enabled')::boolean else notifications_enabled end,
        language              = case when v_pay ? 'language' then v_pay ->> 'language' else language end,
        updated_at            = now()
      where id = v_owner
      returning to_jsonb(profiles) into v_new;
    end if;

    if v_type in ('client.create', 'product.create', 'credit.fiado', 'credit.pago', 'sale.fiado', 'reminder.log') then
      v_rid := coalesce(v_rid, (v_new ->> 'id')::uuid);
    end if;
  exception
    -- Only a rule or invalid data is a final "rejected". Anything technical (deadlock, timeout, missing
    -- permission or column...) goes up as an error and leaves no audit row, so the phone can try again.
    when raise_exception or integrity_constraint_violation or data_exception then
      v_status := 'rejected';
      v_msg := sqlerrm;
      v_new := null;
  end;

  insert into public.audit_log
    (id, owner_id, table_name, record_id, operation, op_type, old_values, new_values, device_id, occurred_at, status, message)
  values
    (v_id, v_owner, v_table, v_rid, v_oper, v_type, v_old,
     case when v_status = 'applied' then v_new else v_pay end,
     p_op ->> 'device_id', v_when, v_status, v_msg);

  return jsonb_build_object(
    'status', v_status,
    'message', v_msg,
    'row', case when v_status = 'conflict' then v_new else null end,
    'version', case when v_status = 'applied' then v_new ->> 'updated_at' else null end
  );
end;
$$;

revoke all on function public.apply_sync_op(jsonb) from public, anon;
grant execute on function public.apply_sync_op(jsonb) to authenticated;


-- 2. Saldos y vencido por cliente --------------------------------------------------------------------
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


-- 3. Fechas que decide el servidor --------------------------------------------------------------------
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


-- 4. Índices de claves foráneas ----------------------------------------------------------------------
create index if not exists credit_entry_items_entry_idx on public.credit_entry_items (entry_id);
create index if not exists credit_entry_items_product_idx on public.credit_entry_items (product_id);
create index if not exists credit_entry_items_owner_idx on public.credit_entry_items (owner_id);
create index if not exists reminders_client_idx on public.reminders (client_id);
create index if not exists reminders_owner_idx on public.reminders (owner_id);
create index if not exists contact_messages_user_created_idx on public.contact_messages (user_id, created_at desc);


-- 5. Versiones de Android ----------------------------------------------------------------------------
create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  platform text not null default 'android' check (platform in ('android')),
  version_name text not null,
  version_code integer not null check (version_code > 0),
  apk_url text not null,
  notes_es text,
  notes_en text,
  mandatory boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (platform, version_code)
);

alter table public.app_releases enable row level security;

drop policy if exists app_releases_read on public.app_releases;
create policy app_releases_read on public.app_releases
  for select to anon, authenticated using (published);

-- Public storage bucket for the APK files (upload them from Supabase > Storage)
insert into storage.buckets (id, name, public)
values ('app-releases', 'app-releases', true)
on conflict (id) do nothing;


-- 6. Permisos ----------------------------------------------------------------------------------------
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.clients, public.products, public.reminders to authenticated;
grant select, insert on public.credit_entries, public.credit_entry_items, public.contact_messages, public.audit_log to authenticated;
grant select on public.client_balances to authenticated;
grant select on public.app_releases to anon, authenticated;
grant all on all tables in schema public to service_role;

commit;
