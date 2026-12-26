CREATE TABLE deadlines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id INTEGER,
  title TEXT NOT NULL,
  due_date TEXT NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  snoozed_until TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE letters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  explanation TEXT NOT NULL,
  checklist_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
