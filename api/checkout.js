import crypto from "node:crypto";
import { sql } from "../lib/db.js";
import { createPreference } from "../lib/mp.js";

export const PROVINCES = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba",
  "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja",
  "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan",
  "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero",
  "Tierra del Fuego", "Tucumán",
];

function validate(body) {
  const clean = {};
  const required = ["name", "email", "phone", "address", "city", "province", "zip"];
  for (const field of required) {
    const value = String(body?.[field] ?? "").trim();
    if (!value) return { error: `Falta el campo: ${field}` };
    if (value.length > 200) return { error: `El campo ${field} es demasiado largo` };
    clean[field] = value;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
    return { error: "El email no es válido" };
  }
  if (!/^[\d\s()+-]{6,20}$/.test(clean.phone)) {
    return { error: "El teléfono no es válido" };
  }
  if (!PROVINCES.includes(clean.province)) {
    return { error: "La provincia no es válida" };
  }
  if (!/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(clean.zip.replace(/\s/g, ""))) {
    return { error: "El código postal no es válido" };
  }
  return { clean };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  const { clean, error } = validate(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const id = "ord_" + crypto.randomBytes(5).toString("hex");
    const amount = Number(process.env.PRICE_ARS || 35000);
    const order = { id, amount, ...clean };

    await sql`
      INSERT INTO orders (id, name, email, phone, address, city, province, zip, amount)
      VALUES (${id}, ${clean.name}, ${clean.email}, ${clean.phone},
              ${clean.address}, ${clean.city}, ${clean.province}, ${clean.zip}, ${amount})
    `;

    const pref = await createPreference(order);
    await sql`UPDATE orders SET mp_preference_id = ${pref.id} WHERE id = ${id}`;

    return res.status(200).json({ initPoint: pref.init_point });
  } catch (err) {
    console.error("checkout error:", err);
    return res.status(500).json({ error: "No pudimos iniciar el pago. Intentá de nuevo en unos minutos." });
  }
}
