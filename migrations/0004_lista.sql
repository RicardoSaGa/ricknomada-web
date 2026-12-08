-- Lista gratis "Lugares secretos del mes" (antes de abrir la suscripción de pago)
CREATE TABLE IF NOT EXISTS lista (
  id INTEGER PRIMARY KEY,
  correo TEXT UNIQUE NOT NULL,
  nombre TEXT,
  ciudad TEXT,
  interes TEXT,
  origen TEXT,
  pagaria TEXT,
  ip_hash TEXT,
  creado TEXT DEFAULT (datetime('now')),
  baja INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS i_lista_creado ON lista(creado);
