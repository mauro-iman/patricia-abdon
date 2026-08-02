const MP_API = "https://api.mercadopago.com";

function authHeaders() {
  return {
    Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  };
}

export async function createPreference(order) {
  const siteUrl = process.env.SITE_URL;
  const backUrl = `${siteUrl}/gracias?order=${order.id}`;
  const body = {
    items: [
      {
        id: "libro-tnme",
        title: "Libro: Tu Negocio en Modo Éxito",
        description: "Libro físico, envío incluido a todo el país",
        quantity: 1,
        unit_price: Number(order.amount),
        currency_id: "ARS",
      },
    ],
    payer: { name: order.name, email: order.email },
    external_reference: order.id,
    back_urls: {
      success: backUrl,
      pending: backUrl,
      failure: `${backUrl}&fail=1`,
    },
    auto_return: "approved",
    notification_url: `${siteUrl}/api/mp-webhook`,
    metadata: { order_id: order.id },
    statement_descriptor: "PATRICIA ABDON",
  };

  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`MP preference failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function getPayment(paymentId) {
  const res = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`MP get payment failed (${res.status}): ${text}`);
  }
  return res.json();
}
