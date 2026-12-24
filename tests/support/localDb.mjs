// Postgres en memoria (PGlite) con lo mínimo de Supabase para cargar el SQL real del proyecto.
// Nunca se conecta a nada externo: sirve para probar esquema, migraciones, RLS y RPC sin tocar un proyecto remoto.
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const sql = (path) => new URL(`../../supabase/${path}`, import.meta.url);
export const SCHEMA = sql("schema.sql");
export const migration = (name) => sql(`migrations/${name}.sql`);

const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean default false);
  grant usage on schema public to anon, authenticated, service_role;
`;

// Proyectos de Supabase anteriores al 30-05-2026: todo concedido por defecto y RLS como única barrera.
const OLD_DEFAULT_GRANTS = `
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export async function createDb({ files = [SCHEMA], defaultGrants = true } = {}) {
  const db = await PGlite.create();
  await db.exec(SUPABASE);
  if (defaultGrants) await db.exec(OLD_DEFAULT_GRANTS);
  for (const file of files) await db.exec(await readFile(file, "utf8"));
  return db;
}

// Ejecuta `work(tx)` en una transacción con el rol y el usuario indicados, como hace la API de Supabase.
export function as(db, userId, work, role = userId ? "authenticated" : "anon") {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [userId ? JSON.stringify({ sub: userId, role }) : ""]);
    await tx.exec(`set local role ${role}`);
    return work(tx);
  });
}

export async function createUser(db, email) {
  const { rows } = await db.query("insert into auth.users (email) values ($1) returning id", [email]);
  return rows[0].id;
}
