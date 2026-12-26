CREATE TABLE sync_lists (
  id         UUID PRIMARY KEY,
  owner_id   TEXT NOT NULL,
  title      TEXT NOT NULL,
  code       TEXT NOT NULL UNIQUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE list_members (
  list_id UUID NOT NULL REFERENCES sync_lists(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  PRIMARY KEY (list_id, user_id)
);

CREATE TABLE sync_items (
  id           UUID PRIMARY KEY,
  list_id      UUID NOT NULL REFERENCES sync_lists(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  due_at       TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at   TIMESTAMPTZ
);

CREATE INDEX sync_items_list ON sync_items (list_id, updated_at);