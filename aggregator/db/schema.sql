PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS proofs (
 id TEXT PRIMARY KEY, app_id TEXT, payload_hash TEXT, payload TEXT, status TEXT,
 batch_id TEXT, root_id TEXT, error TEXT, created_at INTEGER, updated_at INTEGER
);
CREATE INDEX IF NOT EXISTS pending ON proofs(status,created_at);
CREATE TABLE IF NOT EXISTS batches (
 id TEXT PRIMARY KEY, parent TEXT, status TEXT, size INTEGER, tx_hash TEXT,
 cpu_instructions INTEGER, fee_stroops INTEGER, envelope TEXT, created_at INTEGER, updated_at INTEGER
);
CREATE TABLE IF NOT EXISTS attempts (
 id INTEGER PRIMARY KEY, batch_id TEXT, attempt_no INTEGER, error TEXT, created_at INTEGER
);
CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY, proof_id TEXT, status TEXT, batch_id TEXT, created_at INTEGER
);
PRAGMA user_version=1;
