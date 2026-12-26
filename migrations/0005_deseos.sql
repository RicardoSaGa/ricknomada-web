-- La Nave de los Deseos (Año Nuevo 2027). De los secretos NO se guarda ni nombre ni texto.
CREATE TABLE IF NOT EXISTS deseos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  secreto INTEGER NOT NULL DEFAULT 0,
  tipo TEXT NOT NULL,
  color INTEGER NOT NULL DEFAULT 0,
  nombre TEXT,
  mensaje TEXT,
  permiso_video INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'pendiente', -- pendiente | aprobado | oculto
  ip_hash TEXT,
  creado TEXT DEFAULT (datetime('now')),
  revisado TEXT
);
CREATE INDEX IF NOT EXISTS i_deseos_estado ON deseos(estado, id);
CREATE INDEX IF NOT EXISTS i_deseos_ip ON deseos(ip_hash, creado);
CREATE TABLE IF NOT EXISTS deseos_reportes (
  deseo INTEGER NOT NULL,
  ip_hash TEXT NOT NULL,
  creado TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (deseo, ip_hash)
);
