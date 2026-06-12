import { Pool } from 'pg'

const connectionString = process.env.DATABASE_URL || ''

// Supabase requires SSL; a local Postgres (or sslmode=disable) does not.
// Picking SSL off the connection string avoids the "server does not support
// SSL connections" error when pointing at a non-SSL database.
const noSsl =
  /sslmode=disable/.test(connectionString) ||
  /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(connectionString)

export const pool = new Pool({
  connectionString,
  ssl: noSsl ? false : { rejectUnauthorized: false },
})
