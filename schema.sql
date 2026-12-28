CREATE TABLE IF NOT EXISTS sync_lists (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, code TEXT NOT NULL UNIQUE,
  updated_at TEXT NOT NULL, deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS sync_items (
  id TEXT PRIMARY KEY, list_id TEXT NOT NULL, title TEXT NOT NULL,
  due_at TEXT, completed_at TEXT, updated_at TEXT NOT NULL, deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS sync_items_list ON sync_items (list_id);
CREATE TABLE IF NOT EXISTS pushes (
  key TEXT PRIMARY KEY, due_at INTEGER NOT NULL, job TEXT NOT NULL
);