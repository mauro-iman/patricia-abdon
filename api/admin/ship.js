import { sql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/auth.js";
import { sendShippedNotice } from "../../lib/email.js";

export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const id = String(req.body?.id || "");
  const tracking = String(req.body?.tracking || "").trim().slice(0, 100) || null;
  if (!/^ord_[0-9a-f]{10}$/.test(id)) {
    return res.status(400).json({ error: "Orden inválida" });
  }

  try {
    const rows = await sql`
      UPDATE orders
      SET status = 'shipped', shipped_at = now(), tracking = ${tracking}
      WHERE id = ${id} AND status = 'paid'
      RETURNING *
    `;
    if (rows.length === 0) {
      return res.status(409).json({ error: "La orden no está en estado 'pagada'" });
    }
    const order = rows[0];

    let emailSent = true;
    try {
      await sendShippedNotice(order);
    } catch (err) {
      console.error("admin/ship email failed:", err);
      emailSent = false;
    }

    const phoneDigits = order.phone.replace(/\D/g, "");
    const waPhone = phoneDigits.startsWith("54") ? phoneDigits : `549${phoneDigits}`;
    const waText =
      `¡Hola ${order.name.split(" ")[0]}! Soy Patricia Abdón. ` +
      `Tu libro "Tu Negocio en Modo Éxito" (pedido ${order.id}) ya fue despachado a ${order.address}, ${order.city}.` +
      (tracking ? ` Número de seguimiento: ${tracking}.` : "") +
      ` ¡Gracias por tu compra!`;
    const waLink = `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`;

    return res.status(200).json({ ok: true, emailSent, waLink });
  } catch (err) {
    console.error("admin/ship error:", err);
    return res.status(500).json({ error: "Error interno" });
  }
}
