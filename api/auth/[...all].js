import { betterAuth } from 'better-auth'
import { Pool } from 'pg'
import { toNodeHandler } from 'better-auth/node'

const auth = betterAuth({
  database: new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false
  },
  trustedOrigins: (process.env.BETTER_AUTH_TRUSTED_ORIGINS || 'http://localhost:3000').split(',')
})

export default toNodeHandler(auth)
