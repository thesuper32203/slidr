import { pool } from './db.js'
import { publishSlideshowToTikTok } from './tiktok-publish.js'
import { logInfo, logError } from './logger.js'

const POLL_MS = Number(process.env.SCHEDULER_POLL_MS || 60_000)
const BATCH = Number(process.env.SCHEDULER_BATCH || 5)

let ticking = false

// Atomically claim due posts: flip pending -> posting in one statement so a slow
// tick (or a second instance) can never grab the same row. FOR UPDATE SKIP
// LOCKED lets concurrent workers take disjoint rows instead of blocking.
async function claimDuePosts() {
  const { rows } = await pool.query(
    `update public.scheduled_posts
        set status = 'posting', updated_at = now()
      where id in (
        select id from public.scheduled_posts
         where status = 'pending' and scheduled_at <= now()
         order by scheduled_at asc
         limit $1
         for update skip locked
      )
      returning id, user_id, slideshow_id, caption, privacy`,
    [BATCH]
  )
  return rows
}

async function tick() {
  if (ticking) return
  ticking = true
  try {
    const due = await claimDuePosts()
    for (const post of due) {
      try {
        const result = await publishSlideshowToTikTok({
          userId: post.user_id,
          slideshowId: post.slideshow_id,
          caption: post.caption,
          privacy: post.privacy,
        })
        await pool.query(
          `update public.scheduled_posts
              set status = 'posted', tiktok_publish_id = $1, posted_at = now(), error = null, updated_at = now()
            where id = $2`,
          [result.publish_id, post.id]
        )
        logInfo('scheduler.post.ok', {
          id: post.id, userId: post.user_id, slideshowId: post.slideshow_id, publishId: result.publish_id,
        })
      } catch (e) {
        await pool.query(
          `update public.scheduled_posts
              set status = 'failed', error = $1, updated_at = now()
            where id = $2`,
          [String(e?.message || e).slice(0, 500), post.id]
        )
        logError('scheduler.post.failed', {
          id: post.id, userId: post.user_id, slideshowId: post.slideshow_id,
          code: e?.code ?? null, error: e?.message ?? String(e),
        })
      }
    }
  } catch (e) {
    logError('scheduler.tick.error', { error: e?.message ?? String(e) })
  } finally {
    ticking = false
  }
}

// Poll for due scheduled posts in-process. Disable on extra Railway replicas via
// SCHEDULER_DISABLED=1 if this ever scales beyond a single web instance.
export function startScheduler() {
  if (process.env.SCHEDULER_DISABLED === '1') {
    console.log('scheduler disabled (SCHEDULER_DISABLED=1)')
    return
  }
  setInterval(tick, POLL_MS)
  console.log(`scheduler started — polling every ${POLL_MS}ms`)
}
