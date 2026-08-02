-- Tabla de órdenes. Correr una vez en la consola SQL de Neon.
CREATE TABLE IF NOT EXISTS orders (
  id               text PRIMARY KEY,                -- 'ord_' + hex aleatorio
  created_at       timestamptz NOT NULL DEFAULT now(),
  status           text NOT NULL DEFAULT 'pending', -- pending | paid | shipped | failed
  name             text NOT NULL,
  email            text NOT NULL,
  phone            text NOT NULL,
  address          text NOT NULL,
  city             text NOT NULL,
  province         text NOT NULL,
  zip              text NOT NULL,
  amount           numeric(10,2) NOT NULL,          -- precio al momento de la orden
  mp_preference_id text,
  mp_payment_id    text,
  paid_at          timestamptz,
  shipped_at       timestamptz,
  tracking         text
);

CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at DESC);
