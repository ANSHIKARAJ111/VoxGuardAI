import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dataDirectory = path.resolve(process.cwd(), "data");

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const databasePath = path.join(dataDirectory, "voxguard.db");

const db: Database.Database = new Database(databasePath);

db.pragma("foreign_keys = ON");

// Calls table
db.exec(`
  CREATE TABLE IF NOT EXISTS calls (
    call_id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL,
    transcript TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    received_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'RECEIVED'
  );
`);

// Analysis results table
db.exec(`
  CREATE TABLE IF NOT EXISTS analysis_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    call_id TEXT NOT NULL,
    risk_score INTEGER NOT NULL DEFAULT 0,
    risk_level TEXT NOT NULL,
    safe INTEGER NOT NULL,
    total_violations INTEGER NOT NULL,
    violations_json TEXT NOT NULL,
    reasons_json TEXT NOT NULL DEFAULT '[]',
    analyzed_at TEXT NOT NULL,

    deterministic_analysis_json TEXT NOT NULL DEFAULT '{}',
    contextual_findings_json TEXT NOT NULL DEFAULT '[]',
    contextual_confidence REAL NOT NULL DEFAULT 0,
    contextual_analysis_status TEXT NOT NULL DEFAULT 'DISABLED',

    FOREIGN KEY (call_id) REFERENCES calls(call_id)
      ON DELETE CASCADE
  );
`);

// Backward-compatible migrations for existing databases.
function ensureColumn(
  columnName: string,
  columnDefinition: string
): void {
  const columns = db.pragma(
    "table_info(analysis_results)"
  ) as { name: string }[];

  if (!columns.some((column) => column.name === columnName)) {
    db.exec(`
      ALTER TABLE analysis_results
      ADD COLUMN ${columnDefinition}
    `);
  }
}

ensureColumn("risk_score", "risk_score INTEGER NOT NULL DEFAULT 0");
ensureColumn("reasons_json", "reasons_json TEXT NOT NULL DEFAULT '[]'");

ensureColumn(
  "deterministic_analysis_json",
  "deterministic_analysis_json TEXT NOT NULL DEFAULT '{}'"
);

ensureColumn(
  "contextual_findings_json",
  "contextual_findings_json TEXT NOT NULL DEFAULT '[]'"
);

ensureColumn(
  "contextual_confidence",
  "contextual_confidence REAL NOT NULL DEFAULT 0"
);

ensureColumn(
  "contextual_analysis_status",
  "contextual_analysis_status TEXT NOT NULL DEFAULT 'DISABLED'"
);

ensureColumn(
  "ml_prediction_json",
  "ml_prediction_json TEXT NOT NULL DEFAULT 'null'"
);
ensureColumn(
  "ml_analysis_status",
  "ml_analysis_status TEXT NOT NULL DEFAULT 'DISABLED'"
);// Security alerts table
db.exec(`
  CREATE TABLE IF NOT EXISTS alerts (
    alert_id TEXT PRIMARY KEY,
    call_id TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    risk_score INTEGER NOT NULL,
    message TEXT NOT NULL,
    reasons_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',

    FOREIGN KEY (call_id) REFERENCES calls(call_id)
      ON DELETE CASCADE,

    UNIQUE (call_id, risk_level)
  );
`);

console.log("VoxGuard AI database connected successfully.");

export default db;