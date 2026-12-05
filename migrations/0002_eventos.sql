CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY,
  ts TEXT DEFAULT (datetime('now')),
  tipo TEXT, ruta TEXT, etiqueta TEXT, destino TEXT,
  pais TEXT, region TEXT, ciudad TEXT, disp TEXT, ref TEXT,
  utm_source TEXT, utm_campaign TEXT, visitante TEXT
);
CREATE INDEX IF NOT EXISTS i_ev_ts ON eventos(ts);
CREATE INDEX IF NOT EXISTS i_ev_tipo ON eventos(tipo, ts);
