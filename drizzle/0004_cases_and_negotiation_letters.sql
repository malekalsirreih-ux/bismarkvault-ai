CREATE TABLE IF NOT EXISTS cases (
  id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  title text NOT NULL,
  created_at integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE analyses ADD COLUMN case_id integer;
