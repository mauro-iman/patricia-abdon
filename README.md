# Landing + venta de "Tu Negocio en Modo Éxito"

Landing page estática con flujo de compra del libro físico: checkout propio (`/comprar`), pago con Mercado Pago Checkout Pro, emails transaccionales con Resend y panel de ventas (`/admin`) para gestionar envíos. Corre en Vercel (estático + funciones serverless en `/api`) con Postgres de Neon.

## Estructura

- `index.html` — landing (CTA "Lo quiero" en la sección El libro)
- `comprar.html` — checkout: datos personales + envío → redirect a Mercado Pago
- `gracias.html` — retorno del pago (aprobado / pendiente con polling / fallido)
- `admin.html` — panel de ventas (password + cookie firmada)
- `api/` — funciones serverless: `config`, `checkout`, `mp-webhook`, `order-status`, `admin/{login,orders,ship}`
- `lib/` — helpers: `db` (Neon), `mp` (API Mercado Pago), `email` (Resend), `auth`
- `schema.sql` — tabla `orders` (correr una vez en Neon)

Estados de una orden: `pending` → `paid` (webhook de MP) → `shipped` (panel). `failed` si MP rechaza.

## Deploy en Vercel (primera vez)

1. **Repo**: subir este repo a GitHub e importarlo en Vercel (o `npx vercel` desde esta carpeta).
2. **Base de datos**: en el proyecto de Vercel → Storage → agregar **Neon** (marketplace, plan free). Esto inyecta `DATABASE_URL`. En la consola SQL de Neon, pegar y ejecutar `schema.sql`.
3. **Resend**: crear cuenta en resend.com, verificar el dominio (registros DNS que indica Resend) y crear una API key.
4. **Mercado Pago**: en [mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers) crear una aplicación con la cuenta de Patricia. Copiar el **Access Token** (usar `TEST-...` para probar, `APP_USR-...` para producción). En la aplicación → Webhooks → configurar la URL `https://<sitio>/api/mp-webhook` con el tópico **Pagos** y copiar el secret.
5. **Variables de entorno** en Vercel (Settings → Environment Variables): ver `.env.example`. Todas son necesarias salvo `MP_WEBHOOK_SECRET` (recomendada) y `CONTACT_WHATSAPP` (tiene default).
6. Redeploy para tomar las variables.

## Prueba end-to-end (sandbox)

1. Con `MP_ACCESS_TOKEN` de test, comprar desde `/comprar`.
2. Pagar con tarjeta de prueba: Mastercard `5031 7557 3453 0604`, vencimiento futuro, CVV `123`, titular `APRO` (aprueba) u `OTHE` (rechaza).
3. Verificar: orden en `/admin` como "Pagado", email de confirmación al comprador, email "Nueva venta" a Patricia.
4. En `/admin`, marcar como enviado → email "en camino" + link de WhatsApp prellenado.

Nota: hasta verificar el dominio en Resend, los emails solo llegan a la casilla dueña de la cuenta de Resend.

## Go-live

1. Cambiar `MP_ACCESS_TOKEN` al de producción y setear `MP_WEBHOOK_SECRET` (modo productivo del webhook).
2. Setear `PRICE_ARS` bajo (ej. `1000`), hacer una compra real, verificar todo el flujo y reembolsar desde el panel de MP.
3. Restaurar `PRICE_ARS` al precio final. Listo.

## Desarrollo local

```
npm install
npx vercel dev
```

Requiere `.env` local (copiar de `.env.example`). El webhook de MP necesita URL pública: probarlo en un preview deployment de Vercel.
