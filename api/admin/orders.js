import { sql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;

  const filter = String(req.query.status || "paid");
  try {
    let rows;
    if (filter === "all") {
      rows = await sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`;
    } else if (["pending", "paid", "shipped", "failed"].includes(filter)) {
      rows = await sql`SELECT * FROM orders WHERE status = ${filter} ORDER BY created_at DESC LIMIT 500`;
    } else {
      return res.status(400).json({ error: "Filtro inválido" });
    }
    return res.status(200).json({ orders: rows });
  } catch (err) {
    console.error("admin/orders error:", err);
    return res.status(500).json({ error: "Error interno" });
  }
}
