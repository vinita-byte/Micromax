import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { render, paths, assets } from './render.js'

// GitHub Pages serves a project at /repo-name/ unless a custom domain is configured.
const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'micromax.vercel.app'
const fallback = process.env.VERCEL ? 'https://' + productionDomain : 'http://localhost:4173/'
const site = new URL(process.env.SITE_URL || fallback)
if (
  !['https:', 'http:'].includes(site.protocol) ||
  site.username ||
  site.password ||
  site.search ||
  site.hash
) {
  throw new Error('SITE_URL must be an HTTP(S) site URL without credentials, query, or fragment')
}
const prefix = site.pathname.replace(/\/$/, '')
const base = site.origin + prefix
const pages = new Set([...paths, '/saved'])
function save(file, body) {
  const target = join(process.env.BUILD_DIR || 'dist', file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, body)
}
function route(path) {
  return path !== '/' && pages.has(path) ? path + '/' : path
}
function staticURLs(body) {
  // Give canonical, social, structured data and discovery links the directory URL.
  return body
    .replaceAll(base + '/', '\u0000')
    .replace(/\u0000([a-z0-9./-]*)/gi, (_, path) => base + route('/' + path))
}
for (const [path, [, body]] of assets) save(path, body)
for (const path of pages) {
  const body = staticURLs(render(base, path)[1]).replace(
    /(href|src)="(\/[^"]*)"/g,
    (_, attr, url) => attr + '="' + prefix + route(url) + '"',
  )
  save(join(path, 'index.html'), body)
}
for (const file of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/LLMs.txt']) {
  save(file, staticURLs(render(base, file)[1]))
}
save('.nojekyll', '')
save('404.html', render(base, '/missing')[1].replace('href="/"', 'href="' + prefix + '/"'))
console.log('Built ' + pages.size + ' pages for ' + base + '/')
