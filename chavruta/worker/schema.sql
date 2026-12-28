-- The record of every sitting, and the learner's notes: one row per thing that happened.
CREATE TABLE IF NOT EXISTS events (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  at   TEXT NOT NULL,          -- "YYYY-MM-DD HH:MM:SS", the learner's local time
  kind TEXT NOT NULL,          -- heard, answer, navigate, note, discarded, error, ...
  ref  TEXT,                   -- the amud, when there is one
  body TEXT NOT NULL,          -- the whole row, as JSON
  who  TEXT                    -- whose: the id in that browser's cookie (/x/me)
);
CREATE INDEX IF NOT EXISTS events_kind_at ON events (kind, at);
-- A database from before 2026-12-28 first needs: ALTER TABLE events ADD COLUMN who TEXT;  (run.sh does it)
CREATE INDEX IF NOT EXISTS events_who ON events (who, id);
-- Whose app it is: owner = 1 has no daily ceiling on the app's key.
CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, owner INTEGER NOT NULL DEFAULT 0);
-- Calls on the app's key, a day: one row a guest, and "*" for all guests together.
CREATE TABLE IF NOT EXISTS used (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, who));
