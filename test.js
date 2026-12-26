import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from './render.js'
import items from './library.json' with { type: 'json' }

const host = 'https://micromax.example'
const get = (path) => render(host, path)[1]
test('The full catalog is readable before hydration', () => {
  const index = get('/')
  assert.equal(items.length, 155)
  assert.deepEqual(
    items.map((i) => i.id),
    Array.from({ length: 155 }, (_, n) => n + 1),
  )
  assert.equal(new Set(items.map((i) => i.category)).size, 10)
  assert.equal(index.match(/<textarea /g).length, 155)
  assert.equal(index.match(/<article /g).length, 155)
  assert.equal(get('/llms.txt'), get('/LLMs.txt'))
  for (const r of items) {
    assert.ok(get('/llms.txt').includes(r.prompt))
    assert.ok(index.includes(r.prompt.replaceAll('&', '&amp;').replaceAll('"', '&quot;')))
  }
})
test('Crawl files and internal links use the configured origin', () => {
  const sitemap = get('/sitemap.xml')
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]))
  assert.equal(paths.length, 166)
  assert.equal(new Set(paths.map((p) => p.href)).size, 166)
  assert.ok(get('/robots.txt').includes('Sitemap: ' + host + '/sitemap.xml'))
  const links = new Set([...get('/').matchAll(/href="(\/[^"]+)"/g)].map((m) => m[1]))
  for (const u of paths) {
    assert.equal(u.origin, host)
    const [type, body, status = 200] = render(host, u.pathname)
    assert.equal(status, 200)
    assert.ok(type.startsWith('text/html'))
    if (u.pathname != '/') assert.ok(links.has(u.pathname))
    assert.ok(body.includes('rel="canonical" href="' + u.href + '"'))
    const data = JSON.parse(body.split('application/ld+json">')[1].split('</script>')[0])
    assert.equal(data.url, u.href)
    if (u.pathname.startsWith('/interactions/'))
      assert.ok(items.some((i) => i.prompt === data.mainEntity.text))
  }
  assert.equal(render(host, '/not-a-page')[2], 404)
})

test('Pages build serves all links from a repository subpath', async (t) => {
  const { execFileSync } = await import('node:child_process')
  const { existsSync, readFileSync, mkdtempSync, rmSync } = await import('node:fs')
  const prefix = '/Micromax'
  const output = mkdtempSync('.test-site-')
  t.after(() => rmSync(output, { recursive: true }))
  const base = host + prefix
  execFileSync(process.execPath, ['build.js'], {
    env: { ...process.env, SITE_URL: base + '/', BUILD_DIR: output },
  })
  function fileFor(path) {
    assert.ok(path.startsWith(prefix + '/'), path)
    const file = output + path.slice(prefix.length) + (path.endsWith('/') ? 'index.html' : '')
    assert.ok(existsSync(file), file)
    return file
  }
  const map = readFileSync(output + '/sitemap.xml', 'utf8')
  const locations = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  assert.equal(locations.length, 166)
  for (const url of [...locations, base + '/saved/']) {
    const path = new URL(url).pathname
    const src = readFileSync(fileFor(path), 'utf8')
    assert.ok(src.includes('rel="canonical" href="' + url + '"'))
    for (const match of src.matchAll(/(?:href|src)="(\/[^"]*)"/g)) fileFor(match[1])
    const data = JSON.parse(src.split('application/ld+json">')[1].split('</script>')[0])
    assert.equal(data.url, url)
    assert.deepEqual(data.author, {
      '@type': 'Person',
      name: 'Vinita Mathreja',
      url: 'https://whattheweb.co.in/',
    })
    assert.ok(src.includes('<meta name="author" content="Vinita Mathreja">'))
    assert.ok(src.includes('Built by <a href="https://whattheweb.co.in/" rel="author">Vinita Mathreja'))
  }
  assert.ok(readFileSync(output + '/robots.txt', 'utf8').includes('Sitemap: ' + base + '/sitemap.xml'))
  for (const item of readFileSync(output + '/llms.txt', 'utf8').matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
    assert.ok(locations.includes(item[1]))
  }
})

test('Vercel serves the static site at the production domain root', async (t) => {
  const { execFileSync } = await import('node:child_process')
  const { existsSync, readFileSync, mkdtempSync, rmSync } = await import('node:fs')
  const output = mkdtempSync('.test-site-')
  t.after(() => rmSync(output, { recursive: true }))
  const domain = 'micromax.vercel.app'
  execFileSync(process.execPath, ['build.js'], {
    env: { ...process.env, SITE_URL: '', VERCEL: '1', VERCEL_PROJECT_PRODUCTION_URL: domain, BUILD_DIR: output },
  })
  const home = readFileSync(output + '/index.html', 'utf8')
  assert.ok(home.includes('rel="canonical" href="https://' + domain + '/"'))
  assert.ok(home.includes('src="/app.js"'))
  assert.ok(existsSync(output + '/interactions/heart-pop-like-burst/index.html'))
  assert.ok(readFileSync(output + '/robots.txt', 'utf8').includes('https://' + domain + '/sitemap.xml'))
})
