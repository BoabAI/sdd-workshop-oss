import "server-only";
import { type Connection, connect } from "@tursodatabase/serverless";

const SCHEMA =
  "CREATE TABLE IF NOT EXISTS course_leads (email TEXT PRIMARY KEY, app TEXT, joined_at TEXT NOT NULL)";

let connection: Connection | null = null;
let ready: Promise<unknown> | null = null;

export function leadsConfigured() {
  return Boolean(
    process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN,
  );
}

function database() {
  connection ??= connect({
    url: process.env.TURSO_DATABASE_URL ?? "",
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  ready ??= connection.exec(SCHEMA).catch((error) => {
    ready = null;
    throw error;
  });
  return { connection, ready };
}

export async function saveLead(email: string, app: string) {
  const db = database();
  await db.ready;
  await db.connection.run(
    "INSERT INTO course_leads (email, app, joined_at) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET app = excluded.app",
    email,
    app,
    new Date().toISOString(),
  );
}
