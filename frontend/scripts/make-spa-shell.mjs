// After SSG, dist/index.html is the prerendered HOME page. Non-prerendered SPA
// routes (/dashboard, /login, ...) fall back via vercel.json to a shell — if that
// shell were index.html, deep-links/refreshes would flash the landing page and
// hydrate-mismatch. So emit dist/200.html: the same document with an EMPTY #root
// (identical asset/script tags, no prerendered body). vercel.json points the
// catch-all rewrite at /200.html.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const html = readFileSync(resolve(dist, 'index.html'), 'utf8')

// The prerendered root div may carry attributes (e.g. data-reactroot), so match
// on the id and find the end of its opening tag rather than a literal string.
const idIdx = html.indexOf('id="root"')
if (idIdx === -1) {
  throw new Error('make-spa-shell: id="root" not found in index.html')
}
const openEnd = html.indexOf('>', idIdx)
if (openEnd === -1) throw new Error('make-spa-shell: malformed #root opening tag')
const contentStart = openEnd + 1

// Walk from the content start, balancing <div>/</div> to find the matching close.
let depth = 1
let i = contentStart
const re = /<div\b|<\/div>/gi
re.lastIndex = i
let m
while ((m = re.exec(html))) {
  depth += m[0].toLowerCase() === '</div>' ? -1 : 1
  if (depth === 0) {
    i = m.index
    break
  }
}
if (depth !== 0) throw new Error('make-spa-shell: unbalanced #root div')

const shell = html.slice(0, contentStart) + html.slice(i)
writeFileSync(resolve(dist, '200.html'), shell, 'utf8')
console.log(`[make-spa-shell] wrote dist/200.html (${shell.length} bytes, root emptied)`)
