CREATE TABLE sentinel_checks (check_key TEXT PRIMARY KEY, done INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sentinel_scans (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, label TEXT NOT NULL, verdict TEXT NOT NULL, score INTEGER NOT NULL, signals_json TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE trust_checks (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, label TEXT NOT NULL, score INTEGER NOT NULL, verdict TEXT NOT NULL, signals_json TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE trust_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, indicator_hash TEXT NOT NULL, masked TEXT NOT NULL, category TEXT NOT NULL, created_at INTEGER NOT NULL);
