import { icon as i } from './icons.js'
import { mount } from './demos.js'
const $ = (s, el = document) => el.querySelector(s),
  all = (s, el = document) => [...el.querySelectorAll(s)]
const store = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k)
    else if (v !== undefined) localStorage.setItem(k, v)
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const favorites = new Set(JSON.parse(store('micromax-saved') || '[]'))
const saved = document.body.classList.contains('saved')
const search = $('.search input'),
  grid = $('.grid'),
  cards = all('.card')
const queryColor = new URLSearchParams(location.search).get('color')
let timer,
  globalColor = /^[a-f0-9]{6}$/i.test(queryColor)
    ? '#' + queryColor
    : store('consent') === 'yes'
      ? store('color')
      : null
if (!/^#[a-f0-9]{6}$/i.test(globalColor)) globalColor = null
function status(t) {
  clearTimeout(timer)
  $('#status').hidden = false
  $('#status').textContent = t
  timer = setTimeout(() => ($('#status').hidden = true), 2100)
}
function setDark(on) {
  document.documentElement.classList.toggle('dark', on)
  $('.theme').innerHTML = i(on ? 'Sun' : 'Moon', 20)
  $('.theme').ariaLabel = 'Switch to ' + (on ? 'light' : 'dark') + ' mode'
}
setDark(store('theme') === 'dark')
$('.theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  setDark(dark)
  store('theme', dark ? 'dark' : 'light')
}
function closeMenus(except) {
  for (const el of all('.dropdown'))
    if (el !== except) {
      $('.popover', el).hidden = true
      $('.control', el).ariaExpanded = 'false'
    }
}
for (const el of all('.dropdown')) {
  const trigger = $('.control', el),
    menu = $('.popover', el)
  trigger.onclick = () => {
    closeMenus(el)
    menu.hidden = !menu.hidden
    trigger.ariaExpanded = String(!menu.hidden)
  }
  el.onkeydown = (e) => {
    if (e.key === 'Escape') {
      closeMenus()
      trigger.focus()
    }
  }
  el.onfocusout = (e) => {
    if (e.relatedTarget && !el.contains(e.relatedTarget)) closeMenus()
  }
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown')) closeMenus()
})
function filter() {
  const term = search?.value.trim().toLowerCase() || ''
  let n = 0
  for (const card of cards) {
    const match = (
      card.dataset.id.padStart(3, '0') +
      ' ' +
      $('h2', card)?.textContent +
      ' ' +
      $('textarea', card).defaultValue
    )
      .toLowerCase()
      .includes(term)
    card.hidden = (saved && !favorites.has(card.dataset.id)) || !match
    if (!card.hidden) n++
  }
  $('#count').textContent = favorites.size || ''
  if (!search) return
  const empty = $('.empty')
  empty.hidden = !!n
  $('h2', empty).textContent = term ? 'No matching interactions' : 'No saved interactions yet'
  $('p', empty).textContent = term
    ? 'Try a different name or number.'
    : 'Use the bookmark on any example to save it here.'
}
if (search) {
  const topLink = document.createElement('button')
  topLink.className = 'top-link'
  topLink.innerHTML = i('ArrowUp')
  topLink.ariaLabel = 'Back to top'
  document.body.append(topLink)
  const showTop = () => (topLink.hidden = window.scrollY < innerHeight)
  window.addEventListener('scroll', showTop, { passive: true })
  showTop()
  topLink.onclick = () => {
    document.querySelector('.logo').focus({ preventScroll: true })
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  search.oninput = () => {
    filter()
    if (scrollY > $('.hero').offsetHeight)
      window.scrollTo(0, $('.toolbar').parentNode.offsetTop + $('.hero').offsetHeight - 20)
  }
  search.value = new URLSearchParams(location.hash.slice(1)).get('q') || ''
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.target.matches('input,textarea,select,[contenteditable]') &&
      !$('dialog[open]')
    ) {
      e.preventDefault()
      search.focus()
    }
  })
  const views = all('.views button')
  views.forEach(
    (b, k) =>
      (b.onclick = () => {
        grid.classList.toggle('list', !!k)
        views.forEach((v) => (v.ariaPressed = String(v === b)))
      }),
  )
}
function paint(card, c) {
  card.style.setProperty('--accent', c || card.dataset.color)
  const rgb = (c || card.dataset.color)
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16))
  const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114
  card.style.setProperty('--fg', c && lum > 155 ? '#171719' : 'white')
  $('.single input', card).value = c || card.dataset.color
  const detail = $('h2 a', card)
  if (detail) detail.href = detail.pathname + (c ? '?color=' + c.slice(1) : '')
  const t = $('textarea', card)
  const base = t.value.replace(/\n\nUse #[a-fA-F0-9]{6} as the interaction accent color\.$/, '')
  t.value = base + (c ? '\n\nUse ' + c.toUpperCase() + ' as the interaction accent color.' : '')
}
const picker = $('.custom input'),
  hex = $('.custom input:last-of-type')
function apply(c) {
  globalColor = c
  if (store('consent') === 'yes') store('color', c)
  if (c) {
    picker.value = c
    hex.value = c.toUpperCase()
  }
  $('.wheel').style.background = c || ''
  for (const link of all('header a, .categories a, .crumb a, .notes a, .empty a')) {
    const u = new URL(link.href)
    if (c) u.searchParams.set('color', c.slice(1))
    else u.searchParams.delete('color')
    link.href = u.pathname + u.search
  }
  for (const card of cards) if (!saved || favorites.has(card.dataset.id)) paint(card, c)
}
for (const b of all('.swatches button')) b.onclick = () => apply(b.style.getPropertyValue('--sw'))
picker.oninput = () => apply(picker.value)
hex.oninput = () => {
  hex.setCustomValidity('')
  if (/^#?[a-f0-9]{6}$/i.test(hex.value)) picker.value = '#' + hex.value.replace('#', '')
}
$('.custom button').onclick = () => {
  if (!/^#?[a-f0-9]{6}$/i.test(hex.value)) {
    hex.setCustomValidity('Enter a six-digit hex color.')
    return hex.reportValidity()
  }
  apply(picker.value)
  closeMenus()
}
hex.onkeydown = (e) => {
  if (e.key === 'Enter') $('.custom button').click()
}
$('.reset-all').onclick = () => {
  apply(null)
  picker.value = '#ff541c'
  hex.value = '#FF541C'
}
filter()
if (globalColor) apply(globalColor)
const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) {
        observer.unobserve(target)
        mount($('.demo', target), +target.dataset.id)
      }
  },
  { rootMargin: '650px' },
)
cards.forEach((card) => {
  const bookmark = $('.bookmark', card),
    toggle = $('.show-prompt', card),
    prompt = $('.prompt', card),
    t = $('textarea', card),
    copy = $('.copy', card),
    id = card.dataset.id
  function mark() {
    const on = favorites.has(id)
    bookmark.ariaPressed = String(on)
    bookmark.title = on ? 'Remove from saved' : 'Save interaction'
    bookmark.ariaLabel = bookmark.title + ' ' + id + ' ' + t.ariaLabel.slice(11)
  }
  mark()
  bookmark.onclick = () => {
    if (favorites.has(id)) {
      favorites.delete(id)
      status('Removed from saved')
    } else {
      favorites.add(id)
      status('Interaction saved')
    }
    if (!store('micromax-saved', JSON.stringify([...favorites])))
      status('Storage unavailable. Saved for this page only.')
    mark()
    filter()
  }
  toggle.onclick = () => {
    prompt.hidden = !prompt.hidden
    toggle.ariaExpanded = String(!prompt.hidden)
    $('span', toggle).textContent = prompt.hidden ? 'View prompt' : 'Hide prompt'
  }
  $('.single input', card).oninput = (e) => paint(card, e.target.value)
  $('.reset', card).onclick = () => {
    t.value = t.defaultValue
    paint(card, globalColor)
  }
  let timeout
  copy.onclick = async () => {
    try {
      if (!t.value.trim()) throw Error()
      await navigator.clipboard.writeText(t.value)
      copy.innerHTML = i('Check') + 'Copied!'
      clearTimeout(timeout)
      timeout = setTimeout(() => (copy.innerHTML = i('Copy') + 'Copy prompt'), 1700)
    } catch {
      if (prompt.hidden) toggle.click()
      t.select()
      status(t.value ? 'Select Copy to copy the highlighted text.' : 'Enter a prompt first.')
    }
  }
  observer.observe(card)
})
const info = $('#info')
const pages = {
  help: [
    'How it works',
    '<strong>1. Try an interaction</strong><br>Tap, hover, scroll or drag inside a card. Select its title for a larger example, use case and Figma notes. Saved examples stay in this browser.',
    '<strong>2. Pick your colors</strong><br>Colors updates every example. Open View prompt to change a single example’s color or edit its instructions.',
    '<strong>3. Copy the prompt</strong><br>Paste it into your coding agent with details about your project. These demos use sample data and simulate network, device and account events. Sound starts only on request.',
  ],
  privacy: [
    'Privacy policy',
    'Vinita Mathreja built MicroMax. The app runs searches, bookmarks, prompt edits and examples in your browser. It does not send your entries or selected files to us. Use sample information in the demos.',
    'No advertising or analytics trackers are included. The hosting provider may process standard request data, including your IP address, to deliver and protect the site.',
    'A custom color may appear in page URLs as a hex value when you follow a library link. The site stores requested settings and bookmarks on this device. You can remove bookmarks individually or clear site data in your browser. Cookie settings control optional color storage.',
  ],
  terms: [
    'Terms & conditions',
    'You may use, edit and share prompts from this library for personal or commercial projects. References identify design guidance and do not imply endorsement.',
    'These examples illustrate interaction patterns using sample data. They are provided as is. Review generated code for accessibility, security and suitability before use. Do not misuse the site or disrupt its availability.',
    'You are responsible for the material you share with your coding agent and for following any applicable third-party terms.',
  ],
  cookies: [
    'Cookie policy & consent',
    'MicroMax sets no tracking cookies. We use local storage to keep your saved interactions, theme, requested demo settings and consent choice on this device.',
    'With your permission, we can also remember your gallery color across visits. Declining removes the stored color. You can change your choice here at any time.',
  ],
}
for (const b of all('[data-info]'))
  b.onclick = () => {
    const key = b.dataset.info,
      [heading, ...paras] = pages[key]
    info.innerHTML =
      '<div class="row"><h2 id="info-title">' +
      heading +
      '</h2><button aria-label="Close" class="iconbtn">' +
      i('X') +
      '</button></div>' +
      paras.map((p) => '<p>' + p + '</p>').join('')
    if (key === 'cookies') {
      info.insertAdjacentHTML(
        'beforeend',
        '<p>Current setting — ' +
          (store('consent') === 'yes' ? 'Remember colors' : 'Essential only') +
          '</p><div class="row"><button>Essential only</button><button class="primary">Remember colors</button></div>',
      )
      all('.row:last-child button', info).forEach(
        (b, k) =>
          (b.onclick = () => {
            store('color', k ? globalColor : null)
            status(
              store('consent', k ? 'yes' : 'no') ? 'Preferences saved' : 'Browser storage unavailable',
            )
            info.close()
          }),
      )
    }
    $('button', info).onclick = () => info.close()
    info.onclick = (e) => {
      const r = info.getBoundingClientRect()
      if (
        e.target === info &&
        (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
      )
        info.close()
    }
    info.showModal()
  }
