ALTER TABLE analyses ADD COLUMN country text NOT NULL DEFAULT 'de';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS feedback (
  id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  analysis_id integer,
  rating integer NOT NULL,
  comment text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'ar',
  country text NOT NULL DEFAULT 'de',
  created_at integer NOT NULL
);
