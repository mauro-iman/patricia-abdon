import { Resend } from "resend";

function formatARS(amount) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function waLink() {
  const phone = process.env.CONTACT_WHATSAPP || "5493515907616";
  return `https://wa.me/${phone}`;
}

function layout(title, bodyHtml) {
  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px;">
    <div style="background:#000;color:#fff;padding:20px 24px;border-radius:12px 12px 0 0;">
      <div style="font-size:20px;font-weight:bold;letter-spacing:1px;">TU NEGOCIO EN MODO ÉXITO</div>
      <div style="font-size:13px;color:#bbb;">Patricia Abdón</div>
    </div>
    <div style="background:#fff;padding:24px;border-radius:0 0 12px 12px;">
      <h1 style="font-size:20px;margin:0 0 16px;">${title}</h1>
      ${bodyHtml}
    </div>
    <div style="text-align:center;font-size:12px;color:#888;padding:16px 0;">
      Patricia Abdón · <a href="${waLink()}" style="color:#888;">WhatsApp</a>
    </div>
  </div>
</body></html>`;
}

function addressBlock(order) {
  return `<div style="background:#f7f7f7;border-radius:8px;padding:12px 16px;font-size:14px;line-height:1.6;">
    <strong>${order.name}</strong><br>
    ${order.address}<br>
    ${order.city}, ${order.province} (CP ${order.zip})<br>
    Tel: ${order.phone}
  </div>`;
}

async function send(to, subject, html) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
  if (error) throw new Error(`Resend error: ${JSON.stringify(error)}`);
}

export async function sendOrderConfirmation(order) {
  const html = layout(
    "¡Gracias por tu compra!",
    `<p style="font-size:14px;line-height:1.6;">Recibimos tu pago por el libro <strong>Tu Negocio en Modo Éxito</strong>.</p>
     <p style="font-size:14px;line-height:1.6;">
       Pedido: <strong>${order.id}</strong><br>
       Total: <strong>${formatARS(order.amount)}</strong> (envío incluido)
     </p>
     <p style="font-size:14px;margin-bottom:8px;">Lo vamos a enviar a:</p>
     ${addressBlock(order)}
     <p style="font-size:14px;line-height:1.6;margin-top:16px;">Te vamos a avisar por este medio cuando el libro esté despachado. Si tenés alguna consulta, escribinos por <a href="${waLink()}" style="color:#0a9e5c;">WhatsApp</a>.</p>`
  );
  await send(order.email, `Confirmación de compra · Pedido ${order.id}`, html);
}

export async function sendShippedNotice(order) {
  const trackingHtml = order.tracking
    ? `<p style="font-size:14px;line-height:1.6;">Número de seguimiento: <strong>${order.tracking}</strong></p>`
    : "";
  const html = layout(
    "¡Tu libro está en camino!",
    `<p style="font-size:14px;line-height:1.6;">Despachamos tu pedido <strong>${order.id}</strong> a:</p>
     ${addressBlock(order)}
     ${trackingHtml}
     <p style="font-size:14px;line-height:1.6;margin-top:16px;">Cualquier consulta sobre la entrega, escribinos por <a href="${waLink()}" style="color:#0a9e5c;">WhatsApp</a>. ¡Que lo disfrutes!</p>`
  );
  await send(order.email, `Tu libro está en camino · Pedido ${order.id}`, html);
}

export async function sendSellerNotice(order) {
  const to = process.env.SELLER_EMAIL;
  if (!to) return;
  const html = layout(
    "Nueva venta 🎉",
    `<p style="font-size:14px;line-height:1.6;">
       Pedido: <strong>${order.id}</strong><br>
       Total: <strong>${formatARS(order.amount)}</strong><br>
       Email: ${order.email}
     </p>
     ${addressBlock(order)}
     <p style="font-size:14px;margin-top:16px;"><a href="${process.env.SITE_URL}/admin" style="color:#0a9e5c;">Abrir panel de ventas</a></p>`
  );
  await send(to, `Nueva venta · ${order.name} · ${formatARS(order.amount)}`, html);
}
