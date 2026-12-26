CREATE TABLE IF NOT EXISTS dev_waitlist (
  id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  name text DEFAULT '' NOT NULL,
  email text NOT NULL,
  interest text DEFAULT 'api' NOT NULL,
  use_case text DEFAULT '' NOT NULL,
  language text DEFAULT 'ar' NOT NULL,
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS dev_waitlist_email_idx ON dev_waitlist (email);
