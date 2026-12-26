import http from 'node:http'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import * as icons from 'lucide'
import library from './library.json' with { type: 'json' }
import { icon as i } from './public/icons.js'
import { wave } from './wave.js'

const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')
const itemURL = (r) => '/interactions/' + slug(r.name)
const categories = [...new Set(library.map((r) => r.category))]
const catURL = (c) => '/categories/' + slug(c)
const palette = [
  '#ff3657',
  '#7651ff',
  '#ff631b',
  '#20212a',
  '#3569fa',
  '#f04b40',
  '#11b981',
  '#456dec',
  '#8752f8',
  '#ff641f',
  '#5e4ddd',
  '#2071e8',
  '#ed4450',
  '#ffad17',
  '#704cfe',
  '#fe6726',
  '#24996c',
  '#feaa12',
  '#ff3c66',
  '#ef413e',
]
const color = (id) => palette[(id - 1) % palette.length]
const plain = 'text/plain; charset=utf-8',
  xml = 'application/xml; charset=utf-8',
  html = 'text/html; charset=utf-8'
const assets = new Map()
for (const file of ['app.js', 'demos.js', 'icons.js', 'style.css', 'demo.css', 'logo.svg', 'land.svg']) {
  assets.set('/' + file, [
    file.endsWith('svg') ? 'image/svg+xml' : file.endsWith('css') ? 'text/css' : 'text/javascript',
    readFileSync('public/' + file),
  ])
}
for (const f of ['inter', 'manrope'])
  assets.set('/' + f + '.woff2', [
    'font/woff2',
    readFileSync('node_modules/@fontsource-variable/' + f + '/files/' + f + '-latin-wght-normal.woff2'),
  ])
assets.set('/wave.svg', ['image/svg+xml', wave()])
const paths = ['/', ...categories.map(catURL), ...library.map(itemURL)]
const intro =
  'Try 155 live micro-interactions, customize the colors, and copy ready-to-use prompts for your coding agent.'
const iconNames =
  `Bookmark Moon Sun Search ChevronDown ChevronUp ChevronRight ChevronLeft LayoutGrid List Copy Check X CircleHelp SlidersHorizontal RotateCcw ArrowLeft ArrowRight ArrowUp ArrowDown ArrowUpRight Grid2x2 Menu Palette SquareTerminal Heart Send Plus Minus Sparkles Zap Magnet Trash2 Pencil Share2 Link Mail Download Bell Star ShoppingBag ThumbsUp ThumbsDown Play Pause House Compass User Trash Archive Layers RefreshCw MousePointer2 Move GripVertical Image Reply Upload Cloud Loader CircleCheck WifiOff MessageCircle Volume2 VolumeX Volume1 Mic Music BatteryMedium Eye EyeOff Ellipsis Lock KeyRound Calendar MapPin Gift Flame Trophy Award Smile Frown Meh Camera AlarmClock Headphones PanelRight Maximize Minimize Monitor Folder File FileText Settings Info Command GripHorizontal Pin CheckCheck Clock CircleAlert RotateCw MoveRight MoveLeft WandSparkles Hand MousePointerClick Mouse Notebook Vibrate Inbox Save ShoppingCart ArrowDownToLine CircleX BookOpen HeartHandshake Lightbulb Timer Undo2 AudioLines CirclePlay Square Circle CheckSquare CloudCheck ListFilter SwatchBook`.split(
    ' ',
  )
const sprite =
  '<svg aria-hidden="true" style="display:none">' +
  iconNames
    .map((name) => {
      if (!icons[name]) throw Error(name)
      return (
        '<symbol id="i' +
        name +
        '" viewBox="0 0 24 24">' +
        icons[name]
          .map(
            ([tag, props]) =>
              '<' +
              tag +
              ' ' +
              Object.entries(props)
                .map(([k, v]) => k + '="' + v + '"')
                .join(' ') +
              '/>',
          )
          .join('') +
        '</symbol>'
      )
    })
    .join('') +
  '</svg>'
function card(r, detail, saved) {
  return `<article class="card" ${saved ? 'hidden' : ''} id="demo-${r.id}" data-id="${r.id}" data-color="${color(r.id)}" style="--accent:${color(r.id)}">
 <div class="stage"><span class="number">${String(r.id).padStart(3, '0')}</span>
 <button type="button" class="bookmark iconbtn" aria-label="Save ${esc(r.name)}" aria-pressed="false" title="Save interaction">${i('Bookmark')}</button>
 <div class="demo" aria-label="${esc(r.name)} example" role="group"></div></div>
 <div class="caption">
 ${detail ? '' : '<h2><a href="' + itemURL(r) + '">' + esc(r.name) + '</a></h2>'}
 <div class="actions"><button class="show-prompt" aria-expanded="${detail}" aria-controls="prompt-${r.id}">${i('SquareTerminal')}<span>${detail ? 'Hide' : 'View'} prompt</span>${i('ChevronDown')}</button>
 <button class="copy">${i('Copy')}Copy prompt</button></div>
 <div id="prompt-${r.id}" class="prompt" ${detail ? '' : 'hidden'}>
 <label>Editable prompt<textarea aria-label="Prompt for ${esc(r.name)}" rows="6" spellcheck="false">${esc(r.prompt)}</textarea></label>
 <div class="prompt-tools"><button class="reset">${i('RotateCcw')} Reset</button><label class="single"><input type="color" value="${color(r.id)}"> Color</label></div>
 </div></div></article>`
}
const logo = '<a class="logo" href="/"><img src="/logo.svg" width="37" height="30" alt="">MicroMax</a>'
const categoryMenu = (
  category,
) => `<div class="dropdown"><button class="control category" aria-expanded="false" aria-controls="category-menu">${i('ListFilter')}<span>${category || 'All categories'}</span>${i('ChevronDown')}</button>
<nav class="popover categories" aria-label="Categories" hidden id="category-menu">${['', ...categories].map((c) => `<a href="${c ? catURL(c) : '/'}" ${(category || '') === c ? 'aria-current="page"' : ''}>${c || 'All categories'}<small>${c ? library.filter((r) => r.category === c).length : library.length}</small></a>`).join('')}</nav></div>`
const colors = `<div class="dropdown color-menu"><button class="control customize" aria-controls="colors" aria-expanded="false"><b class="wheel"></b><span>Colors</span>${i('ChevronDown')}</button>
<div class="popover colors" id="colors" hidden><div class="row"><strong>Interaction color</strong><button class="reset-all">${i('RotateCcw')} Reset</button></div><p>Apply a color to every demo and prompt.</p>
<div class="swatches">${['#ff3657', '#ff631b', '#e6a000', '#16ae75', '#0aa7b4', '#3569fa', '#7651ff', '#ce41df', '#262733'].map((c) => '<button aria-label="Apply ' + c + '" style="--sw:' + c + '"></button>').join('')}</div>
<div class="custom"><input type="color" aria-label="Custom color" value="#ff541c"><input aria-label="Hex color" maxlength="7" value="#FF541C"><button>Apply</button></div></div></div>`
function page(url, path, category, detail, saved) {
  const rows = detail ? [detail] : category ? library.filter((r) => r.category === category) : library
  const title = detail?.name || category || (saved ? 'Saved interactions' : 'Micro-interactions')
  const desc = detail
    ? detail.prompt
    : category
      ? `Explore ${rows.length} interactive examples of ${category.toLowerCase()} with customizable colors and editable prompts.`
      : saved
        ? 'Your bookmarked examples, saved in this browser.'
        : intro
  const data = {
    '@context': 'https://schema.org',
    '@type': detail ? 'WebPage' : 'CollectionPage',
    name: title,
    url: url + path,
    description: desc,
    mainEntity: detail
      ? { '@type': 'CreativeWork', name: title, text: detail.prompt }
      : {
          '@type': 'ItemList',
          itemListElement: rows.map((r, j) => ({
            '@type': 'ListItem',
            name: r.name,
            position: j + 1,
            url: url + itemURL(r),
          })),
        },
  }
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${esc(title)}${path === '/' ? ' Library & Coding Prompts' : ''} | MicroMax</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="${saved ? 'noindex' : 'index, follow, max-snippet:-1'}">
 <link rel="canonical" href="${url + path}"><meta property="og:title" content="${esc(title)} | MicroMax"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url + path}"><meta property="og:type" content="website">
 <link rel="icon" href="/logo.svg"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/demo.css">
 <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
 <script type="module" src="/app.js"></script></head>
 <body class="${detail ? 'detail' : ''}${saved ? 'saved' : ''}">${sprite}
 <header><div class="wrap">${logo}<nav aria-label="Main">
 <a class="nav-link ${saved ? '' : 'active'}" href="/">Library</a>
 <a class="nav-link ${saved ? 'active' : ''}" href="/saved">${i('Bookmark')}Saved<span id="count"></span></a>
 <button class="nav-link help" data-info="help">${i('CircleHelp')}<span>How it works</span></button>
 <span class="divider"></span><button class="iconbtn theme" aria-label="Switch to dark mode">${i('Moon')}</button>
 </nav></div></header>
 <main class="wrap">
 ${
   detail
     ? `<div class="crumb"><a href="/">Library</a>${i('ChevronRight')}<a href="${catURL(detail.category)}">${detail.category}</a></div>
 <div class="detail-title"><h1>${esc(title)}</h1>${colors}</div>`
     : `
 <section class="hero ${category ? 'filtered' : ''}"><div><h1>${title}<span>.</span></h1><p>${esc(desc)}</p></div><img src="/wave.svg" alt=""></section>
 <section class="toolbar" aria-label="Library controls">
 <div class="search">${i('Search')}<input type="search" placeholder="Search interactions..." aria-label="Search interactions"><kbd>/</kbd></div>
 ${categoryMenu(category)}
 ${colors}
 <div class="views"><button aria-label="Grid view" aria-pressed="true">${i('LayoutGrid')}</button><button aria-label="List view" aria-pressed="false">${i('List')}</button></div>
 </section>`
 }
 <noscript>Enable JavaScript to run the demos and customize prompts.<style>.prompt[hidden]{display:block}.stage,.actions{display:none}</style></noscript>
 <section class="grid" aria-label="Interaction library">${rows.map((r) => card(r, !!detail, saved)).join('')}</section>
 ${
   detail
     ? `<section class="notes"><h2>Use it for</h2><p>${esc(detail.use[0].toUpperCase() + detail.use.slice(1))}</p><h2>In Figma</h2><p>${esc(detail.figma)}</p><p>Reference — ${esc(detail.reference)}</p><nav>${[library[detail.id - 2], library[detail.id]].map((r, j) => (r ? '<a href="' + itemURL(r) + '">' + (j ? '' : i('ArrowLeft')) + esc(r.name) + (j ? i('ArrowRight') : '') + '</a>' : '<span></span>')).join('')}</nav></section>`
     : '<div class="empty" hidden><h2></h2><p></p><a href="/">Browse library</a></div>'
 }
 </main>
 <footer><div class="wrap"><strong>Created by What the Web</strong><nav><button data-info="privacy">Privacy policy</button><button data-info="cookies">Cookie policy & consent</button><button data-info="terms">Terms & conditions</button><a href="/sitemap.xml">Sitemap</a></nav></div></footer>
 <dialog id="info" aria-labelledby="info-title"></dialog><div id="status" role="status" hidden></div>
 </body></html>`
}
export function render(url, path) {
  if (assets.has(path)) return assets.get(path)
  if (path === '/robots.txt')
    return [plain, 'User-agent: *\nAllow: /\nSitemap: ' + url + '/sitemap.xml\n']
  if (path === '/sitemap.xml')
    return [
      xml,
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        paths.map((p) => '\n<url><loc>' + url + p + '</loc></url>').join('') +
        '\n</urlset>',
    ]
  if (path.toLowerCase() === '/llms.txt')
    return [
      plain,
      '# MicroMax\n\n> ' +
        intro +
        ' Created by What the Web.\n\n[Library](' +
        url +
        '/)\n' +
        categories
          .map(
            (c) =>
              '\n## [' +
              c +
              '](' +
              url +
              catURL(c) +
              ')\n\n' +
              library
                .filter((r) => r.category === c)
                .map((r) => '- [' + r.name + '](' + url + itemURL(r) + '): ' + r.prompt)
                .join('\n'),
          )
          .join('\n'),
    ]
  if (paths.includes(path) || path === '/saved')
    return [
      html,
      page(
        url,
        path,
        categories.find((c) => catURL(c) === path),
        library.find((r) => itemURL(r) === path),
        path === '/saved',
      ),
    ]
  return [
    html,
    '<title>Page missing | MicroMax</title><h1>Page missing</h1><a href="/">MicroMax library</a>',
    404,
  ]
}
export const server = http.createServer((req, res) => {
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
if (process.argv[1] === import.meta.filename) server.listen(Number(process.env.PORT || 3000), '0.0.0.0')

export { paths, assets }
