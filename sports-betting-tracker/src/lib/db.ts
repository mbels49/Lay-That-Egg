import { createClient } from "@libsql/client";
import path from "path";
import fs from "fs";

// Local dev (and any environment without TURSO_DATABASE_URL set) falls back to a
// SQLite file on disk — no account or setup needed. In production, set
// TURSO_DATABASE_URL + TURSO_AUTH_TOKEN (a free Turso database) so data persists
// across serverless invocations, since a local file won't survive those.
let url = process.env.TURSO_DATABASE_URL;
if (!url) {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  url = `file:${path.join(dataDir, "tracker.db")}`;
}

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    sport TEXT NOT NULL,
    espn_event_id TEXT,
    game_date TEXT NOT NULL,
    home_team TEXT NOT NULL,
    away_team TEXT NOT NULL,
    home_abbrev TEXT,
    away_abbrev TEXT,
    venue TEXT,
    venue_lat REAL,
    venue_lon REAL,
    is_indoor INTEGER DEFAULT 0,
    home_pitcher TEXT,
    away_pitcher TEXT,
    weather_json TEXT,
    status TEXT,
    home_score INTEGER,
    away_score INTEGER,
    updated_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS picks (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL,
    sport TEXT NOT NULL,
    bet_type TEXT NOT NULL,
    selection TEXT NOT NULL,
    line TEXT,
    odds TEXT,
    stake REAL,
    result TEXT DEFAULT 'pending',
    reasoning TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (game_id) REFERENCES games(id)
  )`,
  `CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL,
    team TEXT,
    category TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (game_id) REFERENCES games(id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_games_sport_date ON games(sport, game_date)`,
  `CREATE INDEX IF NOT EXISTS idx_picks_game ON picks(game_id)`,
  `CREATE INDEX IF NOT EXISTS idx_notes_game ON notes(game_id)`,
];

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const statement of SCHEMA_STATEMENTS) {
        await client.execute(statement);
      }
    })();
  }
  return schemaReady;
}

export default client;
