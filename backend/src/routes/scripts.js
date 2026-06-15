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

// Load the collection for routes that need one. Templates (user_id null) are
// readable by everyone; otherwise the collection must belong to the caller.
async function loadCollection(req, res, next) {
  const { rows } = await pool.query(
    `select id, name, created_at, is_template
       from public.script_collections
      where id = $1 and (user_id = $2 or is_template = true)`,
    [req.params.id, req.user.id]
  )
  if (!rows[0]) return res.status(404).json({ error: 'Collection not found' })
  req.collection = rows[0]
  next()
}

scriptsRouter.get('/', async (req, res, next) => {
  try {
    const [{ rows: userRows }, { rows: templateRows }] = await Promise.all([
      pool.query(
        `select c.id, c.name, c.created_at, false as is_template,
                (select count(*)::int from public.scripts s where s.collection_id = c.id) as page_count
           from public.script_collections c
          where c.user_id = $1
          order by c.created_at desc`,
        [req.user.id]
      ),
      pool.query(
        `select c.id, c.name, c.created_at, true as is_template,
                (select count(*)::int from public.scripts s where s.collection_id = c.id) as page_count
           from public.script_collections c
          where c.is_template = true
          order by c.name asc`
      ),
    ])
    res.json({ collections: [...userRows, ...templateRows] })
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
    const { rows: scripts } = req.collection.is_template
      ? await pool.query(
          `select id, position, content, created_at
             from public.scripts
            where collection_id = $1
            order by position asc, created_at asc`,
          [req.params.id]
        )
      : await pool.query(
          `select id, position, content, created_at
             from public.scripts
            where collection_id = $1 and user_id = $2
            order by position asc, created_at asc`,
          [req.params.id, req.user.id]
        )
    res.json({ collection: req.collection, scripts })
  } catch (e) { next(e) }
})

// Copy a template collection (and all its pages) into the caller's own
// collections so they can edit their own copy. Template stays untouched.
scriptsRouter.post('/:id/use', loadCollection, async (req, res, next) => {
  try {
    if (!req.collection.is_template) {
      return res.status(400).json({ error: 'Only templates can be copied.' })
    }
    const { rows: countRows } = await pool.query(
      'select count(*)::int as count from public.script_collections where user_id = $1',
      [req.user.id]
    )
    const limits = await getLimitsForUser(req.user.id)
    if (countRows[0].count >= limits.scriptCollections) {
      return limitResponse(res, 'scriptCollections', limits.scriptCollections,
        `Your plan allows up to ${limits.scriptCollections} script collections. Upgrade your plan to get more space.`)
    }

    const { rows: newRows } = await pool.query(
      `insert into public.script_collections (user_id, name)
       values ($1, $2)
       returning id, name, created_at`,
      [req.user.id, req.collection.name]
    )
    const newId = newRows[0].id

    await pool.query(
      `insert into public.scripts (user_id, collection_id, position, content)
       select $1, $2, position, content
         from public.scripts
        where collection_id = $3
        order by position asc, created_at asc`,
      [req.user.id, newId, req.params.id]
    )

    const { rows: pageRows } = await pool.query(
      'select count(*)::int as count from public.scripts where collection_id = $1',
      [newId]
    )
    res.status(201).json({ collection: { ...newRows[0], is_template: false, page_count: pageRows[0].count } })
  } catch (e) { next(e) }
})

scriptsRouter.patch('/:id', loadCollection, async (req, res, next) => {
  try {
    if (req.collection.is_template) return res.status(403).json({ error: 'Templates cannot be modified.' })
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
    if (req.collection.is_template) return res.status(403).json({ error: 'Templates cannot be modified.' })
    await pool.query('delete from public.script_collections where id = $1 and user_id = $2', [req.params.id, req.user.id])
    res.status(204).end()
  } catch (e) { next(e) }
})

scriptsRouter.post('/:id/pages', loadCollection, async (req, res, next) => {
  try {
    if (req.collection.is_template) return res.status(403).json({ error: 'Templates cannot be modified.' })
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

scriptsRouter.patch('/:id/pages/:pageId', loadCollection, async (req, res, next) => {
  try {
    if (req.collection.is_template) return res.status(403).json({ error: 'Templates cannot be modified.' })
    const content = (req.body?.content || '').trim()
    if (!content) return res.status(400).json({ error: 'Script text is required' })

    const { rows } = await pool.query(
      `update public.scripts set content = $1
        where id = $2 and collection_id = $3 and user_id = $4
       returning id, position, content, created_at`,
      [content, req.params.pageId, req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Page not found' })
    res.json({ script: rows[0] })
  } catch (e) { next(e) }
})

// Delete a page, then close the gap so positions stay contiguous 1..N
// (e.g. deleting page 1 of two makes the old page 2 become page 1).
scriptsRouter.delete('/:id/pages/:pageId', loadCollection, async (req, res, next) => {
  const client = await pool.connect()
  try {
    if (req.collection.is_template) return res.status(403).json({ error: 'Templates cannot be modified.' })
    await client.query('begin')
    const { rowCount } = await client.query(
      'delete from public.scripts where id = $1 and collection_id = $2 and user_id = $3',
      [req.params.pageId, req.params.id, req.user.id]
    )
    if (!rowCount) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Page not found' })
    }
    await client.query(
      `update public.scripts s
          set position = ranked.rn
         from (
           select id, row_number() over (order by position asc, created_at asc) as rn
             from public.scripts
            where collection_id = $1 and user_id = $2
         ) ranked
        where s.id = ranked.id and s.position <> ranked.rn`,
      [req.params.id, req.user.id]
    )
    const { rows } = await client.query(
      `select id, position, content, created_at
         from public.scripts
        where collection_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [req.params.id, req.user.id]
    )
    await client.query('commit')
    res.json({ scripts: rows })
  } catch (e) {
    try { await client.query('rollback') } catch {}
    next(e)
  } finally {
    client.release()
  }
})
