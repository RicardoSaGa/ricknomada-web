CREATE TABLE IF NOT EXISTS wrapped (id INTEGER PRIMARY KEY, creado TEXT DEFAULT (datetime('now')), ip_hash TEXT, num_cerros INTEGER, metros INTEGER, nubes INTEGER, cerros TEXT);
CREATE INDEX IF NOT EXISTS i_num ON wrapped(num_cerros);
CREATE INDEX IF NOT EXISTS i_ip ON wrapped(ip_hash, creado);
