import { sql } from "../lib/db.js";

export default async function handler(req, res) {
  const id = String(req.query.id || "");
  if (!/^ord_[0-9a-f]{10}$/.test(id)) {
    return res.status(400).json({ error: "Orden inválida" });
  }
  try {
    const rows = await sql`SELECT status FROM orders WHERE id = ${id}`;
    if (rows.length === 0) return res.status(404).json({ error: "Orden no encontrada" });
    // Solo el estado, sin datos personales
    return res.status(200).json({ status: rows[0].status });
  } catch (err) {
    console.error("order-status error:", err);
    return res.status(500).json({ error: "Error interno" });
  }
}
