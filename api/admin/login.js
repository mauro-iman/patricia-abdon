import { checkPassword, sessionCookie } from "../../lib/auth.js";

export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  if (!checkPassword(req.body?.password)) {
    return res.status(401).json({ error: "Contraseña incorrecta" });
  }
  res.setHeader("Set-Cookie", sessionCookie());
  return res.status(200).json({ ok: true });
}
