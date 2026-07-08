import { pool } from './db.js'
import { createSlideshowFromScript, BuildError } from './slideshow-builder.js'
import { logInfo, logError } from './logger.js'

const POLL_MS = Number(process.env.AUTOMATION_POLL_MS || 60_000)
const BATCH = Number(process.env.AUTOMATION_BATCH || 5)

let ticking = false

async function claimDueAutomations() {
  const { rows } = await pool.query(
    `select id, user_id, album_id, script_collection_ids, privacy,
            total_days, days_completed, script_cursor, photo_cursor, name
       from public.automations
      where status = 'active' and next_run_at <= now()
      order by next_run_at asc
      limit $1`,
    [BATCH]
  )
  return rows
}

// Generates the next day's slideshow for one automation — rotating
// sequentially through the chosen scripts and through the album's photos
// (matching whatever page count the picked script needs) — then hands it to
// the existing scheduled_posts/scheduler.js pipeline to actually publish.
async function runAutomation(auto) {
  const { rows: images } = await pool.query(
    `select id from public.images where album_id = $1 order by position asc, created_at asc`,
    [auto.album_id]
  )
  if (images.length === 0) throw new BuildError('Album has no photos', 'ALBUM_EMPTY')

  const scriptIds = auto.script_collection_ids
  const scriptId = scriptIds[auto.script_cursor % scriptIds.length]

  const colRes = await pool.query(
    `select is_template from public.script_collections where id = $1 and (user_id = $2 or is_template = true)`,
    [scriptId, auto.user_id]
  )
  if (!colRes.rows[0]) throw new BuildError('Script not found', 'SCRIPT_NOT_FOUND', 404)
  const isTemplate = colRes.rows[0].is_template

  const pageCountRes = isTemplate
    ? await pool.query(`select count(*)::int as count from public.scripts where collection_id = $1`, [scriptId])
    : await pool.query(
        `select count(*)::int as count from public.scripts where collection_id = $1 and user_id = $2`,
        [scriptId, auto.user_id]
      )
  const pageCount = pageCountRes.rows[0].count
  if (pageCount === 0) throw new BuildError('Script has no pages', 'SCRIPT_EMPTY')

  const pictureIds = []
  for (let i = 0; i < pageCount; i++) {
    pictureIds.push(images[(auto.photo_cursor + i) % images.length].id)
  }

  const built = await createSlideshowFromScript({
    userId: auto.user_id,
    scriptId,
    pictureIds,
    name: `${auto.name || 'Automation'} — Day ${auto.days_completed + 1}`,
  })

  await pool.query(
    `insert into public.scheduled_posts (user_id, slideshow_id, scheduled_at, privacy, status, automation_id)
     values ($1, $2, now(), $3, 'pending', $4)`,
    [auto.user_id, built.slideshowId, auto.privacy, auto.id]
  )

  const daysCompleted = auto.days_completed + 1
  const status = daysCompleted >= auto.total_days ? 'completed' : 'active'
  await pool.query(
    `update public.automations
        set script_cursor = script_cursor + 1,
            photo_cursor = photo_cursor + $1,
            days_completed = $2,
            next_run_at = next_run_at + interval '1 day',
            status = $3,
            updated_at = now()
      where id = $4`,
    [pageCount, daysCompleted, status, auto.id]
  )
}

async function tick() {
  if (ticking) return
  ticking = true
  try {
    const due = await claimDueAutomations()
    for (const auto of due) {
      try {
        await runAutomation(auto)
        logInfo('automation.generate.ok', { id: auto.id, userId: auto.user_id })
      } catch (e) {
        // Leave cursors/next_run_at untouched on failure so it's retried next
        // tick — mirrors the render-failure handling in slideshow-builder.js.
        logError('automation.generate.failed', {
          id: auto.id, userId: auto.user_id,
          code: e?.code ?? null, error: e?.message ?? String(e),
        })
      }
    }
  } catch (e) {
    logError('automation.tick.error', { error: e?.message ?? String(e) })
  } finally {
    ticking = false
  }
}

// Poll for due automations in-process, same shape/limitation as scheduler.js:
// doesn't scale beyond one instance. Disable on extra Railway replicas via
// SCHEDULER_DISABLED=1.
export function startAutomationScheduler() {
  if (process.env.SCHEDULER_DISABLED === '1') {
    console.log('automation scheduler disabled (SCHEDULER_DISABLED=1)')
    return
  }
  setInterval(tick, POLL_MS)
  console.log(`automation scheduler started — polling every ${POLL_MS}ms`)
}
