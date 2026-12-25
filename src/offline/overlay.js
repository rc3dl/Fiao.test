// Muestra los cambios pendientes (todavía sin sincronizar) encima de los datos guardados en el dispositivo.
// Es puro: recibe datos y operaciones, y devuelve datos nuevos. No toca la red ni el navegador.

import { defaultDueDate } from "../lib/businessDate.js";
import { lineCents } from "../lib/products.js";

const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

// Una operación ya aplicada solo se superpone hasta que se descarga la copia nueva: no se marca como pendiente
// y aporta la versión que le dio el servidor (la siguiente edición debe partir de ella).
const mark = (row, op) => {
  if (op.status === "applied") return op.version ? { ...row, updated_at: op.version } : row;
  return { ...row, _sync: op.status === "conflict" ? "conflict" : "pending" };
};

// ¿Hay algo de este cliente que el servidor no ha confirmado, o que rechazó y nadie ha resuelto?
export const hasUnconfirmed = (ops, clientId) =>
  ops.some((op) => op.group === `clients:${clientId}` && op.type !== "reminder.log" && !["applied", "discarded"].includes(op.status));

// data = { clients, products, entries, profile }
export function applyPending(data, ops) {
  let clients = [...(data.clients || [])];
  let products = [...(data.products || [])];
  let entries = [...(data.entries || [])];
  let profile = data.profile ? { ...data.profile } : null;

  const patch = (list, id, fn) => list.map((r) => (r.id === id ? fn(r) : r));
  const has = (list, id) => list.some((r) => r.id === id); // la copia ya la trae: no se suma dos veces

  for (const op of ops) {
    const p = op.payload || {};
    switch (op.type) {
      case "client.create":
        if (has(clients, op.record_id)) break;
        clients.push(
          mark({ id: op.record_id, name: p.name, phone: p.phone ?? null, credit_limit: num(p.credit_limit), archived: false, created_at: op.occurred_at }, op)
        );
        break;
      case "client.update":
        clients = patch(clients, op.record_id, (r) => mark({ ...r, ...p, credit_limit: "credit_limit" in p ? num(p.credit_limit) : r.credit_limit }, op));
        break;
      case "client.archive":
        clients = patch(clients, op.record_id, (r) => mark({ ...r, archived: true }, op));
        break;
      case "product.create":
        if (has(products, op.record_id)) break;
        products.push(
          mark(
            { id: op.record_id, unit: "unit", stock: 0, min_stock: 0, price: 0, category: null, image_url: null, archived: false, created_at: op.occurred_at, ...p },
            op
          )
        );
        break;
      case "product.update":
        products = patch(products, op.record_id, (r) => mark({ ...r, ...p }, op));
        break;
      case "product.archive":
        products = patch(products, op.record_id, (r) => mark({ ...r, archived: true }, op));
        break;
      case "credit.fiado":
      case "credit.pago": {
        if (has(entries, op.record_id)) break;
        const fiado = op.type === "credit.fiado";
        const days = Number(profile?.default_due_days ?? 15);
        entries.unshift(
          mark(
            {
              id: op.record_id,
              client_id: p.client_id,
              kind: fiado ? "fiado" : "pago",
              amount: Number(p.amount),
              description: p.description ?? null,
              due_date: fiado ? p.due_date || defaultDueDate(op.occurred_at, days) : null,
              created_at: op.occurred_at,
            },
            op
          )
        );
        break;
      }
      case "sale.fiado": {
        if (has(entries, op.record_id)) break; // el fiado y el descuento de stock llegan juntos
        let cents = 0;
        const parts = [];
        for (const item of p.items || []) {
          const prod = products.find((x) => x.id === item.product_id);
          if (!prod) continue;
          const qty = Number(item.quantity);
          cents += lineCents(prod.price, qty);
          parts.push(`${prod.name} x${qty}`);
          products = patch(products, prod.id, (r) => mark({ ...r, stock: Math.max(0, Number(r.stock) - qty) }, op));
        }
        const days = Number(profile?.default_due_days ?? 15);
        entries.unshift(
          mark(
            {
              id: op.record_id || op.id,
              client_id: p.client_id,
              kind: "fiado",
              amount: cents / 100,
              description: p.note || parts.join(", "),
              due_date: p.due_date || defaultDueDate(op.occurred_at, days),
              created_at: op.occurred_at,
            },
            op
          )
        );
        break;
      }
      case "profile.update":
        profile = mark({ ...(profile || {}), ...p }, op);
        break;
      default:
        break; // reminder.log y otros: no cambian lo que se muestra
    }
  }

  entries.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return { clients, products, entries, profile };
}
