import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { getLimitsForUser, limitResponse } from '../lib/limits.js'

const MAX_PAGES = 10

export const scriptsRouter = Router()

// Resolve the session on every scripts request; 401 if not signed in.
scriptsRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) {
    next(e)
  }
})

// Load + ownership-check the collection for routes that need one.
async function loadCollection(req, res, next) {
  const { rows } = await pool.query(
    'select id, name, created_at from public.script_collections where id = $1 and user_id = $2',
    [req.params.id, req.user.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Collection not found' })
  req.collection = rows[0]
  next()
}

scriptsRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select c.id, c.name, c.created_at,
              (select count(*)::int from public.scripts s where s.collection_id = c.id) as page_count
         from public.script_collections c
        where c.user_id = $1
        order by c.created_at desc`,
      [req.user.id]
    )
    res.json({ collections: rows })
  } catch (e) { next(e) }
})

scriptsRouter.post('/', async (req, res, next) => {
  try {
    const name = (req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Name is required' })

    const { rows: countRows } = await pool.query(
      'select count(*)::int as count from public.script_collections where user_id = $1',
      [req.user.id]
    )
    const limits = await getLimitsForUser(req.user.id)
    if (countRows[0].count >= limits.scriptCollections) {
      return limitResponse(res, 'scriptCollections', limits.scriptCollections,
        `Your plan allows up to ${limits.scriptCollections} script collections. Upgrade your plan to get more space.`)
    }

    const { rows } = await pool.query(
      `insert into public.script_collections (user_id, name)
       values ($1, $2)
       returning id, name, created_at`,
      [req.user.id, name]
    )
    res.status(201).json({ collection: { ...rows[0], page_count: 0 } })
  } catch (e) { next(e) }
})

scriptsRouter.get('/:id', loadCollection, async (req, res, next) => {
  try {
    const { rows: scripts } = await pool.query(
      `select id, position, content, created_at
         from public.scripts
        where collection_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [req.params.id, req.user.id]
    )
    res.json({ collection: req.collection, scripts })
  } catch (e) { next(e) }
})

scriptsRouter.patch('/:id', loadCollection, async (req, res, next) => {
  try {
    const name = (req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Name is required' })
    const { rows } = await pool.query(
      `update public.script_collections set name = $1, updated_at = now()
        where id = $2 and user_id = $3
       returning id, name, created_at`,
      [name, req.params.id, req.user.id]
    )
    res.json({ collection: rows[0] })
  } catch (e) { next(e) }
})

scriptsRouter.delete('/:id', loadCollection, async (req, res, next) => {
  try {
    await pool.query('delete from public.script_collections where id = $1 and user_id = $2', [req.params.id, req.user.id])
    res.status(204).end()
  } catch (e) { next(e) }
})

scriptsRouter.post('/:id/pages', loadCollection, async (req, res, next) => {
  try {
    const content = (req.body?.content || '').trim()
    if (!content) return res.status(400).json({ error: 'Script text is required' })

    const { rows: countRows } = await pool.query(
      'select count(*)::int as count from public.scripts where collection_id = $1 and user_id = $2',
      [req.params.id, req.user.id]
    )
    const count = countRows[0].count
    if (count >= MAX_PAGES) {
      return res.status(400).json({ error: `This collection already has the maximum of ${MAX_PAGES} pages` })
    }

    const { rows } = await pool.query(
      `insert into public.scripts (user_id, collection_id, position, content)
       values ($1, $2, $3, $4)
       returning id, position, content, created_at`,
      [req.user.id, req.params.id, count + 1, content]
    )
    res.status(201).json({ script: rows[0] })
  } catch (e) { next(e) }
})
