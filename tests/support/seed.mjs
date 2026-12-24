// Datos sintéticos (nombres inventados) para ver todas las pantallas con contenido.
const CLIENTS = [
  ["Cliente Demo Uno", "6000-0001", null], ["Cliente Demo Dos", "6000-0002", 250], ["Cliente Demo Tres", null, 50],
  ["Cliente Demo con un Nombre Extraordinariamente Largo de Prueba", "6000-0004", null], ["Cliente Demo Cinco", "6000-0005", 0], ["Cliente Demo Seis", "6000-0006", null],
];
const PRODUCTS = [
  ["Arroz demo", "Pantry", 1.25, 40, "lb", 10], ["Leche demo", "Dairy", 2.1, 3, "unit", 5], ["Pan demo", "Bakery", 0.35, 0, "unit", 12],
  ["Queso demo", "Dairy", 4.75, 6.5, "lb", 2], ["Jabón demo", "Cleaning", 1.1, 24, "unit", 6], ["Refresco demo con nombre muy largo para probar el ajuste de texto", "Beverages", 1.5, 18, "bottle", 4],
];
export async function seedDemo(db, userId, { movements = 40 } = {}) {
  await db.query("update public.profiles set full_name = 'Persona Demo', store_name = 'Tienda Demo', phone = '6000-0000' where id = $1", [userId]);
  const clients = [];
  for (const [name, phone, limit] of CLIENTS) {
    const { rows } = await db.query("insert into public.clients (owner_id, name, phone, credit_limit) values ($1,$2,$3,$4) returning id", [userId, name, phone, limit]);
    clients.push(rows[0].id);
  }
  for (const p of PRODUCTS) {
    await db.query("insert into public.products (owner_id, name, category, price, stock, unit, min_stock) values ($1,$2,$3,$4,$5,$6,$7)", [userId, ...p]);
  }
  await db.query("update public.profiles set auto_block = false where id = $1", [userId]);
  for (let i = 0; i < movements; i += 1) {
    const client = clients[i % 4];
    const days = Math.round(((movements - i) * 60) / movements);
    const pago = i % 5 === 4;
    const amount = pago ? 4 + (i % 3) : 6.35 + (i % 7) * 2.4;
    await db.query(
      `insert into public.credit_entries (owner_id, client_id, kind, amount, description, due_date, created_at)
       values ($1,$2,$3,$4,$5, case when $3 = 'fiado' then (now() - make_interval(days => $6))::date + 15 end, now() - make_interval(days => $6))`,
      [userId, client, pago ? "pago" : "fiado", amount.toFixed(2), pago ? "Abono" : `Compra demo ${i + 1}`, days]
    );
  }
  await db.query("update public.profiles set auto_block = true where id = $1", [userId]);
  return { clients };
}
