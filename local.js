import http from 'node:http'
import { gzipSync } from 'node:zlib'
import { render } from './render.js'

const server = http.createServer((req, res) => {
  try {
    const host = req.headers.host
    if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) throw Error()
    const scheme =
      req.headers['x-forwarded-proto'] === 'https' || !/^localhost|^127\.|^\d+\./.test(host)
        ? 'https'
        : 'http'
    const url = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : scheme + '://' + host
    const [mime, body, status = 200] = render(url, new URL(req.url, url).pathname)
    const zip =
      /\bgzip\b/.test(req.headers['accept-encoding']) && body.length > 1024 && !mime.startsWith('font')
    res.writeHead(status, {
      'Content-Type': mime,
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Accept-Encoding',
      ...(zip ? { 'Content-Encoding': 'gzip' } : {}),
    })
    res.end(zip ? gzipSync(body) : body)
  } catch (e) {
    console.error(e)
    res.writeHead(400)
    res.end('Invalid request')
  }
})
server.listen(Number(process.env.PORT || 3000), '0.0.0.0')
