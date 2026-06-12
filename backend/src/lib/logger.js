// Structured logging for the Express backend.
//
// Runtime sink is stdout/stderr as single-line JSON, which is what Railway's
// log viewer indexes — there is no persistent app filesystem to write to.
// Every line carries { level, msg, ts, ...fields } so logs are greppable and
// machine-parseable. Use logError() from the central error middleware and
// logInfo() for notable request outcomes.

function emit(level, msg, fields) {
  const line = { level, msg, ts: new Date().toISOString(), ...fields }
  const out = level === 'error' ? console.error : console.log
  out(JSON.stringify(line))
}

export function logInfo(msg, fields = {}) {
  emit('info', msg, fields)
}

export function logError(msg, fields = {}) {
  emit('error', msg, fields)
}

// Normalize any thrown value into a structured, agent/client-friendly shape.
// `code` is a stable machine string the caller can branch on; `status` is the
// HTTP status to send. Postgres errors carry a `.code` (e.g. 23505 unique
// violation) which we surface so clients don't have to parse messages.
export function describeError(err) {
  const pgCode = err?.code && /^[0-9A-Z]{5}$/.test(err.code) ? err.code : null
  let status = err?.status || err?.statusCode || 500
  let code = err?.errorCode || 'INTERNAL_ERROR'

  if (pgCode === '23505') { status = 409; code = 'DUPLICATE' }
  else if (pgCode === '23503') { status = 409; code = 'FOREIGN_KEY' }
  else if (pgCode === '23502') { status = 400; code = 'MISSING_REQUIRED' }

  return {
    status,
    code,
    pgCode,
    message: err?.message || 'Internal error',
    stack: err?.stack || null,
  }
}
