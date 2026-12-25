// Backend de Supabase simulado para desarrollo y pruebas: HTTP local + Postgres en memoria con el SQL real del proyecto.
// Implementa solo lo que usa src/ (Auth por correo y el subconjunto de PostgREST). Datos siempre sintéticos.
import { createServer } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { as, createUser } from "./localDb.mjs";

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(name)) throw httpError(400, "PGRST100", `Invalid identifier: ${name}`);
  return `"${name}"`;
};
const httpError = (status, code, message) => Object.assign(new Error(message), { status, code });

const OPERATORS = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" };
const RESERVED = new Set(["select", "order", "offset", "limit", "columns", "on_conflict"]);

function whereFrom(params, values) {
  const parts = [];
  for (const [column, raw] of params) {
    if (RESERVED.has(column)) continue;
    const dot = raw.indexOf(".");
    const op = raw.slice(0, dot);
    const value = raw.slice(dot + 1);
    if (op === "is") parts.push(`${ident(column)} is ${value === "null" ? "null" : value === "true"}`);
    else if (OPERATORS[op]) {
      values.push(value);
      parts.push(`${ident(column)}::text ${OPERATORS[op]} $${values.length}::text`);
    } else throw httpError(400, "PGRST100", `Unsupported filter: ${raw}`);
  }
  return parts.length ? ` where ${parts.join(" and ")}` : "";
}

const orderFrom = (raw) =>
  raw
    ? ` order by ${raw
        .split(",")
        .map((item) => {
          const [column, ...mods] = item.split(".");
          return `${ident(column)} ${mods.includes("desc") ? "desc" : "asc"}`;
        })
        .join(", ")}`
    : "";

// newAccount: crea una cuenta de prueba con sus datos (solo para las pruebas de navegador, POST /__users).
export async function startFakeSupabase({ db, port = 0, log = false, newAccount = null }) {
  const sessions = new Map(); // access_token -> userId
  const refresh = new Map(); // refresh_token -> userId
  const passwords = new Map(); // email -> { userId, password, confirmed }
  const codes = new Map(); // código OAuth -> { userId, challenge }
  const faults = []; // { match: RegExp | string, action, times, status, ms }
  const requests = []; // registro { method, path, at } para comprobar cuántas veces se llamó

  const userJson = async (userId) => {
    const { rows } = await db.query("select id, email, raw_user_meta_data, created_at from auth.users where id = $1", [userId]);
    if (!rows[0]) return null;
    return {
      id: rows[0].id, aud: "authenticated", role: "authenticated", email: rows[0].email,
      email_confirmed_at: rows[0].created_at, app_metadata: { provider: "email" }, user_metadata: rows[0].raw_user_meta_data,
      identities: [{ id: rows[0].id, provider: "email" }], created_at: rows[0].created_at,
    };
  };

  const newSession = async (userId) => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const access_token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: userId, role: "authenticated", exp, jti: randomUUID() })}.${b64("local")}`;
    const refresh_token = randomUUID();
    sessions.set(access_token, userId);
    refresh.set(refresh_token, userId);
    return { access_token, refresh_token, token_type: "bearer", expires_in: 3600, expires_at: exp, user: await userJson(userId) };
  };

  async function auth(req, url, body) {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const userId = sessions.get(token) || null;
    const path = url.pathname.replace("/auth/v1", "");
    if (path === "/health") return [200, { name: "local" }];
    if (path === "/settings") return [200, { external: { email: true, google: true, facebook: true, apple: false, azure: false } }];
    if (path === "/token") {
      if (url.searchParams.get("grant_type") === "refresh_token") {
        const id = refresh.get(body.refresh_token);
        if (!id) return [400, { code: "refresh_token_not_found", msg: "Invalid Refresh Token" }];
        return [200, await newSession(id)];
      }
      if (url.searchParams.get("grant_type") === "pkce") {
        const flow = codes.get(body.auth_code);
        codes.delete(body.auth_code); // un solo uso, acierte o no
        const challenge = createHash("sha256").update(String(body.code_verifier)).digest("base64url");
        if (!flow || flow.challenge !== challenge) return [400, { code: "bad_code_verifier", msg: "code challenge does not match previously saved code verifier" }];
        return [200, await newSession(flow.userId)];
      }
      const account = passwords.get(String(body.email || "").toLowerCase());
      if (!account || account.password !== body.password) return [400, { code: "invalid_credentials", msg: "Invalid login credentials" }];
      if (!account.confirmed) return [400, { code: "email_not_confirmed", msg: "Email not confirmed" }];
      return [200, await newSession(account.userId)];
    }
    if (path === "/signup") {
      const email = String(body.email || "").toLowerCase();
      if (passwords.has(email)) return [200, { ...(await userJson(passwords.get(email).userId)), identities: [] }];
      const id = await createUser(db, email);
      passwords.set(email, { userId: id, password: body.password, confirmed: false });
      return [200, await userJson(id)];
    }
    if (path === "/verify") {
      const account = passwords.get(String(body.email || "").toLowerCase());
      if (!account || body.token !== "123456") return [403, { code: "otp_expired", msg: "Token has expired or is invalid" }];
      account.confirmed = true;
      return [200, await newSession(account.userId)];
    }
    if (path === "/resend" || path === "/recover") return [200, {}];
    if (path === "/user") {
      if (!userId) return [401, { code: "bad_jwt", msg: "invalid JWT" }];
      if (req.method === "PUT" && body.data) {
        await db.query("update auth.users set raw_user_meta_data = raw_user_meta_data || $2::jsonb where id = $1", [userId, JSON.stringify(body.data)]);
      }
      return [200, await userJson(userId)];
    }
    if (path === "/logout") {
      if (userId) {
        for (const [key, id] of sessions) if (id === userId && (url.searchParams.get("scope") !== "local" || key === token)) sessions.delete(key);
      }
      return [204, null];
    }
    return [404, { msg: `Unsupported auth route: ${path}` }];
  }

  async function rest(req, url, body) {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const userId = sessions.get(token) || null;
    if (token.split(".").length === 3 && !userId) throw httpError(401, "PGRST301", "JWT expired");
    const target = url.pathname.replace("/rest/v1/", "");
    const returning = /return=representation/.test(req.headers.prefer || "");

    return as(db, userId, async (tx) => {
      if (target.startsWith("rpc/")) {
        const name = target.slice(4);
        const keys = Object.keys(body);
        const { rows: found } = await tx.query(
          `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = $1 and $2::text[] <@ p.proargnames`,
          [name, keys]
        );
        if (!found.length) throw httpError(404, "PGRST202", `Could not find the function public.${name}(${keys.join(", ")}) in the schema cache`);
        const args = keys.map((key, i) => `${ident(key)} => $${i + 1}`).join(", ");
        const values = keys.map((key) => (body[key] !== null && typeof body[key] === "object" ? JSON.stringify(body[key]) : body[key]));
        const { rows } = await tx.query(`select to_json(public.${ident(name)}(${args}))::text as result`, values);
        return [200, JSON.parse(rows[0].result)];
      }

      const table = `public.${ident(target)}`;
      const values = [];
      if (req.method === "GET") {
        const columns = (url.searchParams.get("select") || "*").split(",").map((c) => (c.trim() === "*" ? "*" : ident(c.trim()))).join(", ");
        const where = whereFrom(url.searchParams, values);
        const limit = url.searchParams.has("limit") ? ` limit ${Number(url.searchParams.get("limit"))}` : " limit 1000";
        const offset = url.searchParams.has("offset") ? ` offset ${Number(url.searchParams.get("offset"))}` : "";
        const { rows } = await tx.query(
          `select coalesce(json_agg(t), '[]')::text as result from (select ${columns} from ${table}${where}${orderFrom(url.searchParams.get("order"))}${limit}${offset}) t`,
          values
        );
        return [200, JSON.parse(rows[0].result)];
      }
      if (req.method === "POST") {
        const list = Array.isArray(body) ? body : [body];
        const cols = [...new Set(list.flatMap(Object.keys))];
        const names = cols.map(ident).join(", ");
        const upsert = /resolution=merge-duplicates/.test(req.headers.prefer || "");
        const conflict = upsert ? ` on conflict (id) do update set ${cols.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")}` : "";
        const { rows } = await tx.query(
          `insert into ${table} (${names}) select ${names} from json_populate_recordset(null::${table}, $1::json)${conflict}${returning ? " returning *" : ""}`,
          [JSON.stringify(list)]
        );
        return [201, returning ? rows : null];
      }
      if (req.method === "PATCH") {
        const cols = Object.keys(body);
        values.push(JSON.stringify(body));
        const where = whereFrom(url.searchParams, values);
        const set = cols.map((c) => `${ident(c)} = (select r.${ident(c)} from json_populate_record(null::${table}, $1::json) r)`).join(", ");
        const { rows } = await tx.query(`update ${table} set ${set}${where}${returning ? " returning *" : ""}`, values);
        return returning ? [200, rows] : [204, null];
      }
      throw httpError(405, "PGRST105", `Unsupported method: ${req.method}`);
    });
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://local");
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-headers", "*, authorization, apikey, content-type, prefer, accept-profile, content-profile, x-client-info, x-supabase-api-version, range");
    res.setHeader("access-control-allow-methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") return void res.writeHead(204).end();

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString("utf8");
    const signature = `${req.method} ${url.pathname}`;
    const reply = (status, payload) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(payload === null || payload === undefined ? undefined : JSON.stringify(payload));
    };

    try {
      const body = text ? JSON.parse(text) : {};
      if (url.pathname === "/__faults") {
        faults.length = 0;
        faults.push(...body);
        return reply(200, { ok: true });
      }
      if (url.pathname === "/__requests") return reply(200, requests);
      if (url.pathname === "/__users" && newAccount) return reply(200, await newAccount(body));

      requests.push({ method: req.method, path: url.pathname, body });
      const fault = faults.find((f) => f.times !== 0 && new RegExp(f.match).test(signature + url.search));
      if (fault) {
        if (fault.times > 0) fault.times -= 1;
        if (fault.ms) await new Promise((resolve) => setTimeout(resolve, fault.ms));
        if (fault.action === "drop") return void req.socket.destroy(); // la petición nunca llegó a aplicarse
        if (fault.action === "status") return reply(fault.status, { code: String(fault.status), message: "Simulated failure" });
      }

      const [status, payload] = url.pathname.startsWith("/auth/v1") ? await auth(req, url, body) : await rest(req, url, body);
      if (log) console.log(signature, status);
      if (fault?.action === "lose-response") return void req.socket.destroy(); // se aplicó, pero la respuesta se perdió
      return reply(status, payload);
    } catch (error) {
      if (log) console.log(signature, "ERROR", error.code, error.message);
      const status = error.status || (error.code === "23505" ? 409 : error.code === "42501" ? 403 : 400);
      return reply(status, { code: error.code || "XX000", message: error.message, details: null, hint: null });
    }
  });

  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    db, faults, requests,
    async addUser(email, password, { confirmed = true, metadata = {} } = {}) {
      const userId = await createUser(db, email);
      await db.query("update auth.users set raw_user_meta_data = $2::jsonb where id = $1", [userId, JSON.stringify(metadata)]);
      passwords.set(email.toLowerCase(), { userId, password, confirmed });
      return userId;
    },
    // Lo que haría el proveedor al aceptar: apunta el reto de la dirección que abrió la app y devuelve el código.
    approveOAuth(authorizeUrl, userId) {
      const code = randomUUID();
      codes.set(code, { userId, challenge: new URL(authorizeUrl).searchParams.get("code_challenge") });
      return code;
    },
    close: () => new Promise((resolve) => { server.closeAllConnections?.(); server.close(resolve); }),
  };
}
