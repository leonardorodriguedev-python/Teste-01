PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS leads (
 id INTEGER PRIMARY KEY, instagram_username TEXT NOT NULL COLLATE NOCASE UNIQUE, meta_user_id TEXT UNIQUE,
 funnel TEXT NOT NULL CHECK(funnel IN ('customer','affiliate')), pipeline_state TEXT NOT NULL DEFAULT 'discovered',
 channel_state TEXT NOT NULL DEFAULT 'browser_contact_pending', profile_json TEXT NOT NULL DEFAULT '{}', score INTEGER NOT NULL DEFAULT 0,
 next_action_at TEXT, do_not_contact INTEGER NOT NULL DEFAULT 0 CHECK(do_not_contact IN (0,1)), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
 id INTEGER PRIMARY KEY, lead_id INTEGER NOT NULL REFERENCES leads(id), external_id TEXT UNIQUE, direction TEXT NOT NULL CHECK(direction IN ('inbound','outbound')),
 channel TEXT NOT NULL CHECK(channel IN ('browser','instagram_api','whatsapp')), body TEXT NOT NULL, variant TEXT, idempotency_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS jobs (
 id INTEGER PRIMARY KEY, type TEXT NOT NULL, payload_json TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, run_at TEXT NOT NULL, locked_at TEXT, last_error TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, lead_id INTEGER REFERENCES leads(id), type TEXT NOT NULL, data_json TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ai_calls (id INTEGER PRIMARY KEY, lead_id INTEGER REFERENCES leads(id), model TEXT NOT NULL, input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL, estimated_cost_usd REAL NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS webhook_events (external_id TEXT PRIMARY KEY, payload_json TEXT NOT NULL, processed_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS experiments (id INTEGER PRIMARY KEY, name TEXT NOT NULL, variable TEXT NOT NULL, control_variant TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS experiment_assignments (experiment_id INTEGER NOT NULL REFERENCES experiments(id), lead_id INTEGER NOT NULL REFERENCES leads(id), variant TEXT NOT NULL, assigned_at TEXT NOT NULL, PRIMARY KEY(experiment_id,lead_id));
CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, data_json TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS jobs_due ON jobs(status,run_at);
CREATE INDEX IF NOT EXISTS leads_pipeline ON leads(funnel,pipeline_state);
