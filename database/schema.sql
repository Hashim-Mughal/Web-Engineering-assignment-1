-- Campus Safety Issue Reporter: schema (SQLite)
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'staff'))
);

CREATE TABLE reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_id   TEXT UNIQUE,                  -- CSR-1001 etc. (set after insert)
  user_id       INTEGER NOT NULL REFERENCES users(id),   -- the reporter (owner)
  category      TEXT NOT NULL CHECK (category IN ('Harassment','Theft','Facilities hazard','Lighting','Medical','Other')),
  location      TEXT NOT NULL,
  incident_date TEXT NOT NULL,                -- YYYY-MM-DD
  severity      TEXT NOT NULL CHECK (severity IN ('Low','Medium','High')),
  description   TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','In review','Resolved')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id  INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id),   -- staff author
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id),
  role       TEXT NOT NULL,
  action     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX idx_reports_user ON reports(user_id);
CREATE INDEX idx_reports_status ON reports(status);
