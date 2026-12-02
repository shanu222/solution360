import pg from "pg";
import bcrypt from "bcryptjs";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("[db] DATABASE_URL is not set. Add a Postgres database to this Railway project and reference its DATABASE_URL.");
}

// Railway's internal network does not use SSL; public proxy URLs do.
const useSsl = /sslmode=require/.test(connectionString || "") || process.env.DATABASE_SSL === "true";

export const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 5,
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function migrate() {
  await query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_by TEXT
    );
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      data BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_by TEXT
    );
    ALTER TABLE media ADD COLUMN IF NOT EXISTS storage TEXT NOT NULL DEFAULT 'db';
    ALTER TABLE media ADD COLUMN IF NOT EXISTS r2_key TEXT;
    ALTER TABLE media ALTER COLUMN data DROP NOT NULL;
    ALTER TABLE media ALTER COLUMN size TYPE BIGINT;
    CREATE TABLE IF NOT EXISTS audit_log (
      id SERIAL PRIMARY KEY,
      email TEXT,
      action TEXT NOT NULL,
      target TEXT,
      at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

/**
 * Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if no admin with that email exists.
 * Set ADMIN_RESET_PASSWORD=true for one deploy to force the password back to ADMIN_PASSWORD
 * (for example if it was forgotten), then remove the variable again.
 */
export async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password) {
    console.warn("[db] ADMIN_EMAIL / ADMIN_PASSWORD not set; no admin account was seeded.");
    return;
  }
  const existing = await query("SELECT id FROM admin_users WHERE email = $1", [email]);
  const hash = await bcrypt.hash(password, 12);
  if (existing.rowCount === 0) {
    await query("INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)", [email, hash]);
    console.log(`[db] Admin account created for ${email}`);
  } else if (process.env.ADMIN_RESET_PASSWORD === "true") {
    await query("UPDATE admin_users SET password_hash = $2, updated_at = now() WHERE email = $1", [email, hash]);
    console.log(`[db] Admin password reset from ADMIN_PASSWORD for ${email}`);
  }
}

export async function audit(email, action, target) {
  try {
    await query("INSERT INTO audit_log (email, action, target) VALUES ($1, $2, $3)", [email, action, target || null]);
  } catch (err) {
    console.error("[audit]", err.message);
  }
}
