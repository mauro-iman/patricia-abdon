import crypto from "node:crypto";
import { sql } from "../lib/db.js";
import { getPayment } from "../lib/mp.js";
import { sendOrderConfirmation, sendSellerNotice } from "../lib/email.js";

// Validación de firma según https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks
function verifySignature(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true; // sin secret configurado no se valida (útil en sandbox)
  const signature = req.headers["x-signature"] || "";
  const requestId = req.headers["x-request-id"] || "";
  const parts = Object.fromEntries(
    signature.split(",").map((p) => p.trim().split("=").map((s) => s.trim()))
  );
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(parts.v1);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(200).end();

  try {
    const type = req.query.type || req.query.topic || req.body?.type;
    const paymentId = req.query["data.id"] || req.query.id || req.body?.data?.id;

    if (type !== "payment" || !paymentId) return res.status(200).end();
    if (!verifySignature(req, paymentId)) {
      console.error("mp-webhook: invalid signature for payment", paymentId);
      return res.status(200).end();
    }

    // Nunca confiar en el payload: consultar el pago a la API de MP
    const payment = await getPayment(paymentId);
    const orderId = payment.external_reference;
    if (!orderId) return res.status(200).end();

    if (payment.status === "approved") {
      // Update condicional: webhooks duplicados devuelven 0 filas y no re-envían emails
      const rows = await sql`
        UPDATE orders
        SET status = 'paid', mp_payment_id = ${String(payment.id)}, paid_at = now()
        WHERE id = ${orderId} AND status = 'pending'
        RETURNING *
      `;
      if (rows.length === 1) {
        const order = rows[0];
        try {
          await sendOrderConfirmation(order);
        } catch (err) {
          console.error("mp-webhook: buyer email failed:", err);
        }
        try {
          await sendSellerNotice(order);
        } catch (err) {
          console.error("mp-webhook: seller email failed:", err);
        }
      }
    } else if (payment.status === "rejected" || payment.status === "cancelled") {
      await sql`
        UPDATE orders
        SET status = 'failed', mp_payment_id = ${String(payment.id)}
        WHERE id = ${orderId} AND status = 'pending'
      `;
    }
    // Otros estados (in_process, pending) quedan como pending hasta resolverse

    return res.status(200).end();
  } catch (err) {
    console.error("mp-webhook error:", err);
    // 500 para que MP reintente; el update condicional hace el reintento idempotente
    return res.status(500).end();
  }
}
