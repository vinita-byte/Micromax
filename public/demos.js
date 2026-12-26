import { icon as i } from './icons.js'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const anim = (el, frames, ms = 350, easing = 'ease-out') =>
  !reduce.matches && el.animate(frames, { duration: ms, easing })
const pop = (el) => anim(el, [{ scale: '.89' }, { scale: '1.2' }, { scale: '1' }], 360)
const shake = (el, x = 6) =>
  anim(
    el,
    [0, -x, x, -x, x, 0].map((n) => ({ translate: n + 'px' })),
    320,
  )
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const btn = (label, cl = 'solid', title = '') =>
  '<button class="' + cl + '" ' + (title ? 'aria-label="' + title + '"' : '') + '>' + label + '</button>'
const tile = (icon, label, cl = 'mini') => btn(i(icon, 19), cl, label)
const stack = (content) => '<div class="stack">' + content + '</div>'
const row = (content) => '<div class="row">' + content + '</div>'
const home = new URL('./', import.meta.url)
const image = `<img class="land" src="${home}land.svg" alt="Sunset in the mountains" draggable="false">`
const range = (val = 45, max = 100, label = 'Value') =>
  '<input aria-label="' + label + '" type="range" min="0" max="' + max + '" value="' + val + '">'
const repeat = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('')
const notice = (d, msg, time = 2000, undo) => {
  d.querySelector('.notice')?.remove()
  const n = document.createElement('div')
  n.className = 'notice'
  n.role = 'status'
  n.textContent = msg
  d.append(n)
  let timer
  if (undo) {
    n.insertAdjacentHTML('beforeend', btn('Undo', ''))
    n.firstElementChild.onclick = () => {
      undo()
      n.remove()
    }
  }
  const start = () => (timer = setTimeout(() => n.remove(), time))
  n.onmouseenter = n.onfocusin = () => clearTimeout(timer)
  n.onmouseleave = n.onfocusout = start
  start()
}
function burst(el, n = 26) {
  if (reduce.matches) return
  for (let j = 0; j < n; j++) {
    const a = Math.PI * 2 * (j / n),
      r = 55 + Math.random() * 64,
      b = document.createElement('b')
    b.className = 'particle'
    b.style.background = ['var(--accent)', '#ffb21d', '#ff5973', '#13c4a0', '#7f66ff'][j % 5]
    el.append(b)
    const dx = r * Math.cos(a),
      dy = r * Math.sin(a)
    b.animate(
      [
        { translate: '0 0' },
        { translate: dx + 'px ' + dy + 'px', rotate: '170deg', opacity: 1 },
        { translate: dx * 1.4 + 'px ' + (dy + 80) + 'px', rotate: '290deg', opacity: 0 },
      ],
      800 + Math.random() * 200,
    ).onfinish = () => b.remove()
  }
}
function drag(el, move, end = () => {}, start = () => {}) {
  let state
  el.style.touchAction = 'none'
  el.onpointerdown = (e) => {
    if (e.button !== 0 || state) return
    state = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }
    el.setPointerCapture(e.pointerId)
    start(e)
  }
  el.onpointermove = (e) => {
    if (state && e.pointerId === state.id) move(e.clientX - state.x, e.clientY - state.y, e)
  }
  el.onlostpointercapture = (e) => {
    if (!state || e.pointerId !== state.id) return
    const prev = state
    state = null
    end(e.clientX - prev.x, e.clientY - prev.y, performance.now() - prev.t, e)
  }
}
function magnet(d, b) {
  d.onpointermove = (e) => {
    if (e.pointerType === 'touch' || reduce.matches) return
    const r = d.getBoundingClientRect()
    b.style.translate =
      clamp((e.clientX - r.x - r.width / 2) * 0.12, -8, 8) +
      'px ' +
      clamp((e.clientY - r.y - r.height / 2) * 0.12, -8, 8) +
      'px'
  }
  d.onpointerleave = () => (b.style.translate = '')
}
function popup(d, content, cl = '') {
  const m = document.createElement('dialog')
  m.className = 'example ' + cl
  m.style.setProperty('--accent', getComputedStyle(d).getPropertyValue('--accent'))
  m.innerHTML =
    '<div class="row"><b>' +
    d.closest('article').querySelector('textarea').ariaLabel.slice(11) +
    '</b>' +
    tile('X', 'Close') +
    '</div>' +
    content
  document.body.append(m)
  m.showModal()
  m.querySelector('button').onclick = () => m.close()
  m.onclick = (e) => {
    if (
      e.target === m &&
      e.target !== document.elementFromPoint(e.clientX, e.clientY)?.closest('button')
    ) {
      const r = m.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        m.close()
    }
  }
  m.onclose = () => m.remove()
  return m
}
function hold(b, fn, ms = 1500) {
  let t
  const cancel = () => {
    clearTimeout(t)
    b.classList.remove('holding')
  }
  const begin = () => {
    cancel()
    b.classList.add('holding')
    t = setTimeout(() => {
      cancel()
      fn()
    }, ms)
  }
  b.onpointerdown = begin
  b.onpointerup = b.onpointercancel = b.onpointerleave = b.onblur = cancel
  b.onkeydown = (e) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault()
      begin()
    }
  }
  b.onkeyup = (e) => {
    if (e.code === 'Space') cancel()
  }
}
export function mount(d, id) {
  const $ = (s) => d.querySelector(s),
    all = (s) => [...d.querySelectorAll(s)]
  const draw = (s) => {
    d.innerHTML = s
    return $('button')
  }
  const say = (...args) => notice(d, ...args)
  const run = (label, fn, cl) => {
    const b = draw(btn(label, cl))
    b.onclick = (e) => fn(b, e)
    return b
  }
  const press = (b, on) => b.setAttribute('aria-pressed', on)
  const choose = (labels, fn, cl = 'seg') => {
    draw('<div class="' + cl + '">' + labels.map((t) => btn(t, '')).join('') + '</div>')
    const buttons = all('button')
    buttons.forEach(
      (b, k) =>
        (b.onclick = () => {
          buttons.forEach((v) => press(v, b === v))
          fn?.(b, k)
        }),
    )
    return buttons
  }
  let b,
    x,
    y,
    z,
    t,
    n = 0,
    on = false
  switch (id) {
    case 1: {
      b = draw(
        '<button class="heart" aria-label="Like" aria-pressed="true"><svg width="84" height="78" viewBox="0 0 84 78"><defs><linearGradient id="rose" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="color-mix(in srgb,var(--accent),white 13%)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs><path d="M42 71C38 71 5 48 5 28C5 7 29 1 42 17C55 1 79 7 79 28C79 48 46 71 42 71Z" fill="url(#rose)" stroke="currentColor" stroke-width="3"/></svg>' +
          repeat(8, (k) => '<b style="--angle:' + (45 * k + 17) + 'deg"></b>') +
          '</button>',
      )
      on = true
      b.onclick = () => {
        on = !on
        press(b, on)
        b.ariaLabel = on ? 'Unlike' : 'Like'
        if (on) pop(b.querySelector('svg'))
      }
      break
    }
    case 2:
      b = run(
        'Click me',
        (b, e) => {
          const r = b.getBoundingClientRect(),
            w = document.createElement('span')
          w.style.cssText =
            'left:' +
            (e.detail ? e.clientX - r.x : r.width / 2) +
            'px;top:' +
            (e.detail ? e.clientY - r.y : r.height / 2) +
            'px'
          b.append(w)
          setTimeout(() => w.remove(), 450)
        },
        'solid ripple',
      )
      b.insertAdjacentHTML('afterend', '<div class="ripples"></div>')
      break
    case 3:
      draw(btn('Press me', 'solid press'))
      break
    case 4:
    case 94:
      b = run(
        id === 4 ? 'Hover me ' + i('ArrowUpRight', 20) : i('Magnet', 26),
        (b) => pop(b),
        'solid magnet',
      )
      magnet(d, b)
      break
    case 5:
      b = run(
        'Submit ' + i('Send'),
        async (b) => {
          b.disabled = true
          b.style.width = '50px'
          b.innerHTML = '<span class="spin"></span>'
          b.ariaLabel = 'Submitting'
          await sleep(1050)
          b.innerHTML = i('Check', 25)
          b.ariaLabel = 'Submitted'
          pop(b)
          await sleep(1200)
          b.style.width = ''
          b.disabled = false
          b.removeAttribute('aria-label')
          b.innerHTML = 'Submit ' + i('Send')
        },
        'solid morph',
      )
      break
    case 6:
    case 20: {
      b = draw(
        stack(
          (id === 6
            ? btn(i('Trash2') + 'Hold to confirm', 'solid hold')
            : '<div class="slide">Slide to delete' + range(0, 100, 'Slide to delete') + '</div>') +
            btn('Confirm instead', 'quiet'),
        ),
      )
      function done() {
        say('Deleted', 3000, () => say('Restored'))
        pop(d.firstChild)
      }
      if (id === 6) hold(b, done)
      else
        $('input').onchange = (e) => {
          if (e.target.value >= 90) done()
          e.target.value = 0
        }
      $('.quiet').onclick = () => {
        const m = popup(d, '<p>Delete this sample item?</p>' + btn('Delete'))
        m.querySelector('.solid').onclick = () => {
          m.close()
          done()
        }
      }
      break
    }
    case 7:
    case 8:
    case 134: {
      b = draw(
        '<button role="switch" aria-checked="true" aria-label="Enable" class="switch ' +
          (id === 8 ? 'metal' : '') +
          '"><span></span></button>',
      )
      let moved = false
      function flip(val) {
        b.setAttribute('aria-checked', val)
        if (id === 134) {
          navigator.vibrate?.(32)
          say(val ? 'On' : 'Off')
        }
      }
      b.onclick = () => {
        if (!moved) flip(b.ariaChecked !== 'true')
        moved = false
      }
      if (id === 8)
        drag(
          b,
          (dx, dy, e) => {
            if (Math.abs(dx) > 3) {
              moved = true
              flip(e.clientX > b.getBoundingClientRect().x + 46)
            }
          },
          () => setTimeout(() => (moved = false), 100),
        )
      break
    }
    case 9:
      b = run(
        '<b></b><b></b><b></b>',
        (b) => {
          b.ariaLabel = b.classList.toggle('opened') ? 'Close menu' : 'Open menu'
        },
        'solid burger',
      )
      b.ariaLabel = 'Open menu'
      break
    case 10:
    case 11:
    case 12:
    case 18:
    case 49:
    case 113:
    case 114: {
      const options =
        id === 18
          ? ['😍', '😂', '😮', '😢', '👏']
          : id === 12
            ? ['Save as…', 'Save copy']
            : id === 11
              ? ['Mail', 'Link', 'Share', 'Save']
              : ['Edit', 'Share', 'Archive']
      const label = {
        10: i('Plus', 24),
        11: i('Plus', 24),
        12: i('ChevronDown'),
        18: i('ThumbsUp') + ' React',
        49: 'Hold me  ' + i('Ellipsis'),
        113: 'Right click ' + i('Menu'),
        114: 'Options ' + i('ChevronDown'),
      }[id]
      draw(
        '<div class="flyout f' +
          id +
          '">' +
          (id === 12 ? btn('Save', 'solid default') : '') +
          btn(label, 'solid trigger', 'Open actions') +
          '<div class="choices" hidden>' +
          options.map((v, k) => '<button style="--k:' + k + '">' + v + '</button>').join('') +
          '</div></div>',
      )
      b = $('.trigger')
      x = $('.choices')
      function open(show) {
        if (!show) x.querySelector('.sub')?.remove()
        x.hidden = !show
        b.ariaExpanded = String(show)
        $('.flyout').classList.toggle('open', show)
        if (show && id === 11) b.focus()
      }
      b.onclick = () => open(x.hidden || id === 18)
      if (id === 12) $('.default').onclick = () => say('Saved')
      if ([49, 18].includes(id)) hold(b, () => open(true), 500)
      if (id === 18) {
        b.onmouseenter = () => open(true)
        d.onmouseleave = () => open(false)
      }
      if (id === 113)
        d.oncontextmenu = (e) => {
          e.preventDefault()
          open(true)
        }
      all('.choices button').forEach(
        (v) =>
          (v.onclick = () => {
            if (id === 113 && v.textContent === 'Share') {
              if ($('.sub')) {
                $('.sub').remove()
                return
              }
              x.insertAdjacentHTML(
                'beforeend',
                '<div class="sub">' + btn('Email', '') + btn('Copy link', '') + '</div>',
              )
              all('.sub button').forEach(
                (opt) =>
                  (opt.onclick = () => {
                    say(opt.textContent + ' selected')
                    open(false)
                    b.focus()
                  }),
              )
              $('.sub button').focus()
              return
            }
            open(false)
            if (id === 18) b.textContent = v.textContent + ' Reacted'
            else say(v.textContent + ' selected')
            b.focus()
          }),
      )
      document.addEventListener('pointerdown', (e) => {
        if (!x.hidden && !$('.flyout').contains(e.target)) open(false)
      })
      d.onkeydown = (e) => {
        if (e.key === 'Escape') {
          open(false)
          b.focus()
        }
        if (!x.hidden && (e.key.startsWith('Arrow') || (id === 11 && e.key === 'Tab'))) {
          e.preventDefault()
          const opts = all('.trigger,.choices button')
          opts[
            (opts.indexOf(e.target) +
              (e.shiftKey || ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1) +
              opts.length) %
              opts.length
          ].focus()
        }
      }
      break
    }
    case 13:
      run('Continue', (b) => {
        shake(b)
        say('Select a plan first')
      })
      break
    case 14:
      b = run(
        i('Bookmark', 40),
        (b) => {
          on = !on
          press(b, on)
          if (on) {
            anim(b, [{ translate: '0 -24px', opacity: 0 }, { translate: '0 0' }])
            say('Saved', 3000, () => {
              on = false
              press(b, false)
            })
          } else say('Removed')
        },
        'ribbon',
      )
      b.ariaLabel = 'Bookmark example'
      break
    case 15:
      draw(row(tile('ArrowUp', 'Upvote') + '<b>42</b>' + tile('ArrowDown', 'Downvote')))
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            n = n === 1 - k * 2 ? 0 : 1 - k * 2
            all('button').forEach((a, j) => press(a, n === 1 - j * 2))
            $('b').textContent = 42 + n
            pop(v)
            anim($('b'), [{ translate: '0 8px' }, { translate: '0 0' }])
          }),
      )
      break
    case 16:
      b = draw(row(i('Headphones', 32) + btn('Add to cart') + '<b>' + i('ShoppingBag', 25) + ' 0</b>'))
      b.onclick = async () => {
        const clone = $('svg').cloneNode(true)
        d.append(clone)
        clone.style.position = 'absolute'
        anim(
          clone,
          [{ translate: '-95px' }, { translate: '0 -56px' }, { translate: '94px', scale: '.3' }],
          540,
        )
        await sleep(540)
        clone.remove()
        $('b').innerHTML = i('ShoppingBag', 25) + ' ' + ++n
        pop($('b'))
      }
      break
    case 17:
      b = draw(row('<code>micro-max</code>' + btn(i('Copy') + ' Copy')))
      b.onclick = async () => {
        try {
          await navigator.clipboard.writeText('micro-max')
          b.innerHTML = i('Check') + ' Copied'
          await sleep(1500)
          b.innerHTML = i('Copy') + ' Copy'
        } catch {
          window.getSelection().selectAllChildren($('code'))
          say('Copy selected text')
        }
      }
      break
    case 19:
      b = draw(stack('<div class="photo">' + image + '</div>' + btn(i('Heart') + ' Like', 'quiet')))
      x = $('.photo')
      x.onclick = (e) => {
        if (Date.now() - n < 400) {
          press(b, true)
          const r = x.getBoundingClientRect()
          x.insertAdjacentHTML('beforeend', i('Heart', 48))
          const h = x.lastChild
          h.style.cssText =
            'position:absolute;fill:currentColor;left:' +
            (e.clientX - r.x - 24) +
            'px;top:' +
            (e.clientY - r.y - 24) +
            'px'
          pop(h)
          setTimeout(() => h.remove(), 680)
        }
        n = Date.now()
      }
      b.onclick = () => press(b, b.ariaPressed !== 'true')
      break
    default:
      if (id <= 40) navigation()
      else if (id <= 56) gestures()
      else if (id <= 74) forms()
      else if (id <= 92 || id === 126 || id === 143) loading()
      else if (id <= 120) panels()
      else if (id <= 144) delight()
      else data()
  }

  function navigation() {
    const names = ['Design', 'Build', 'Launch']
    if (id === 31 || id === 32) {
      const items = choose(
        id === 31
          ? names
          : ['House', 'Compass', 'User'].map((v, k) => i(v, 23) + ['Home', 'Explore', 'Me'][k]),
        (b, k) => {
          if (id === 31) {
            $('.glider').style.transform = 'translateX(' + 100 * k + '%)'
            if (b === document.activeElement) history.replaceState(null, '', '#tab-' + k)
          } else pop(b.firstChild)
        },
        'tabs tabs' + id,
      )
      if (id === 31) $('.tabs').insertAdjacentHTML('beforeend', '<span class="glider"></span>')
      items[id === 31 && /^#tab-[012]$/.test(location.hash) ? Number(location.hash.at(-1)) : 0].click()
      d.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          const v = items[(items.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : 2)) % 3]
          v.focus()
          v.click()
        }
      }
      return
    }
    if (id === 33) {
      run('Open sheet', () => popup(d, '<p>Choose an action or tap the backdrop to close.</p>', 'sheet'))
      return
    }
    if (id === 34) {
      draw(
        '<div class="frame"><div class="sheetDemo">' +
          btn(i('GripHorizontal'), '', 'Adjust height') +
          '<b>Upcoming events</b><p>Design review</p><p>Team meeting</p></div></div>',
      )
      b = $('button')
      x = $('.sheetDemo')
      const snap = (k) => {
        n = k
        x.style.height = 48 + n * 37 + 'px'
      }
      snap(1)
      b.onclick = () => snap((n + 1) % 3)
      drag(
        b,
        (_, dy) => {
          if (Math.abs(dy) > 4) x.style.height = clamp(48 + n * 37 - dy, 48, 122) + 'px'
        },
        (_, dy, ms) => {
          if (Math.abs(dy) > 4) snap(clamp(n - Math.round((dy + (dy / ms) * 22) / 37), 0, 2))
        },
      )
      return
    }
    if (id === 35) {
      draw(
        '<div class="frame center">Library' +
          btn(i('ArrowLeft') + ' Swipe from left', 'front') +
          '</div>',
      )
      b = $('button')
      const change = () => {
        on = !on
        b.style.translate = on ? '80%' : ''
        b.innerHTML = on ? i('ArrowRight') : i('ArrowLeft') + ' Swipe from left'
      }
      b.onclick = change
      drag(
        b,
        (dx) => (b.style.translate = clamp((on ? 175 : 0) + dx, 0, 175) + 'px'),
        (dx) => {
          if (Math.abs(dx) > 3) {
            on = dx < 65
            change()
          }
        },
      )
      return
    }
    if (id === 36) {
      run(
        'Home / … / Photos',
        (b) => {
          b.textContent = (on = !on) ? 'Home / Work / 2026 / Photos' : 'Home / … / Photos'
          anim(b, [{ opacity: 0.3 }, { opacity: 1 }])
        },
        'crumbs',
      )
      return
    }
    if (id === 38 || id === 50) {
      b = draw(
        row(
          tile('ChevronLeft', 'Previous') +
            '<div class="carousel" tabindex="0">' +
            repeat(5, (k) => '<div style="--k:' + k + '">' + image + '</div>') +
            '</div>' +
            tile('ChevronRight', 'Next'),
        ),
      )
      x = $('.carousel')
      all('button').forEach(
        (v, k) =>
          (v.onclick = () =>
            x.scrollBy({ left: k ? 156 : -156, behavior: reduce.matches ? 'instant' : 'smooth' })),
      )
      if (id === 50) x.style.scrollSnapType = 'none'
      let initial
      drag(
        x,
        (dx) => (x.scrollLeft = initial - dx),
        (dx, dy, ms) => {
          x.style.scrollSnapType = ''
          x.scrollBy({ left: (-dx / ms) * 180, behavior: 'smooth' })
        },
        () => {
          initial = x.scrollLeft
          x.style.scrollSnapType = 'none'
        },
      )
      return
    }
    const label = {
      21: 'Pull either edge',
      22: 'Pull to refresh',
      23: 'Studio',
      24: 'Scroll down',
      25: 'Reading progress',
      26: 'Parallax',
      27: 'Scroll to rotate',
      28: 'Scroll to reveal',
      29: 'Snap to section',
      30: 'Scroll for top',
      39: 'Scroll this list',
    }[id]
    const jump = id === 37 || id === 40
    const list = repeat(
      12,
      (k) =>
        '<div class="sample" tabindex="-1">' +
        (id === 29
          ? names[k % 3]
          : [
              'Plan the layout',
              'Choose a palette',
              'Add typography',
              'Sketch the icons',
              'Build the header',
              'Create the grid',
              'Test gestures',
              'Review motion',
              'Check contrast',
              'Preview mobile',
              'Share a draft',
              'Publish the site',
            ][k]) +
        '</div>',
    )
    draw(
      '<div class="miniPage p' +
        id +
        '"><div class="bar">' +
        (jump
          ? names.map((v) => btn(v, '')).join('')
          : id === 22
            ? btn(i('RefreshCw', 15) + label, '')
            : label) +
        '</div><div class="scroll" tabindex="0"><div class="scroller">' +
        (id === 26 ? image : '') +
        list +
        '</div></div>' +
        (id === 27 ? i('Settings', 34) : '') +
        (id === 24 ? '<div class="lower">Home · Profile</div>' : '') +
        (id === 30 ? btn('↑ Top', 'toTop') : '') +
        '</div>',
    )
    x = $('.scroll')
    y = $('.scroller')
    z = $('.bar')
    const items = all('.sample')
    if (id === 22) {
      b = $('button')
      b.onclick = async () => {
        if (b.disabled) return
        b.disabled = true
        b.innerHTML = '<span class="spin"></span>'
        await sleep(740)
        b.disabled = false
        b.innerHTML = i('RefreshCw', 15) + label
        y.prepend(y.lastChild)
        say('Updated')
      }
    }
    if ([21, 22].includes(id)) {
      let start
      drag(
        x,
        (_, dy) => {
          x.scrollTop = start - dy
          if (
            (start === 0 && dy > 0) ||
            (id === 21 && start + x.clientHeight >= x.scrollHeight - 2 && dy < 0)
          ) {
            y.style.translate = '0 ' + clamp(dy * 0.4, -42, 48) + 'px'
            if (id === 22) b.innerHTML = i('ArrowDown', 14) + (dy > 55 ? 'Release' : 'Keep pulling')
          }
        },
        (_, dy) => {
          y.style.translate = ''
          if (id === 22 && !b.disabled) {
            b.innerHTML = i('RefreshCw', 15) + label
            if (start === 0 && dy > 55) b.click()
          }
        },
        () => (start = x.scrollTop),
      )
      if (id === 21)
        x.onwheel = (e) => {
          if (
            (x.scrollTop === 0 && e.deltaY < 0) ||
            (x.scrollTop + x.clientHeight >= x.scrollHeight - 1 && e.deltaY > 0)
          )
            anim(y, [
              { translate: '0 0' },
              { translate: '0 ' + -Math.sign(e.deltaY) * 18 + 'px' },
              { translate: '0 0' },
            ])
        }
    }
    if (jump)
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            items[k * 4].focus({ preventScroll: true })
            x.scrollTo({ top: items[k * 4].offsetTop, behavior: reduce.matches ? 'instant' : 'smooth' })
          }),
      )
    if (id === 30)
      $('button').onclick = () => {
        x.scrollTo({ top: 0, behavior: 'smooth' })
        x.focus({ preventScroll: true })
      }
    if (id === 28) {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e, k) => {
            if (e.isIntersecting) {
              anim(
                e.target,
                [
                  { translate: '0 24px', opacity: 0 },
                  { translate: '0 0', opacity: 1 },
                ],
                320 + k * 60,
              )
              io.unobserve(e.target)
            }
          }),
        { root: x },
      )
      items.forEach((v) => io.observe(v))
    }
    x.onscroll = () => {
      const s = x.scrollTop,
        p = s / (x.scrollHeight - x.clientHeight)
      if (id === 23) z.classList.toggle('compact', s > 80)
      if (id === 24) {
        $('.miniPage').classList.toggle('away', s > n && s > 0)
        n = s
      }
      if (id === 25) z.style.setProperty('--read', p * 100 + '%')
      if (id === 26 && !reduce.matches) $('img').style.translate = '0 ' + s / 2 + 'px'
      if (id === 27) $('svg').style.rotate = p * 540 + 'deg'
      if (id === 30) $('button').hidden = s < 180
      if (jump) all('button').forEach((v, k) => press(v, k === Math.min(2, Math.floor((s + 5) / 128))))
      if (id === 39) {
        x.classList.add('moving')
        clearTimeout(t)
        t = setTimeout(() => x.classList.remove('moving'), 900)
      }
    }
    x.onscroll()
  }
  function gestures() {
    if ([41, 42, 56].includes(id)) {
      const reply = id === 56,
        action = reply ? 'Reply' : id === 41 ? 'Archive' : 'Actions'
      draw(
        stack(
          '<div class="swipe"><div>' +
            (id === 42 ? btn('Edit', '') + btn('Delete', '') : i(reply ? 'Reply' : 'Archive')) +
            '</div><div class="bubble">' +
            i('Mail') +
            '<span>Design review</span>' +
            tile('Ellipsis', action) +
            '</div></div>' +
            btn(action, 'quiet'),
        ),
      )
      b = $('.bubble')
      function reveal() {
        on = !on
        b.style.translate = on ? '-114px' : '0'
      }
      function act() {
        if (reply) {
          b.style.translate = '0'
          $('.quiet').hidden = true
          if (!$('input')) {
            d.firstChild.insertAdjacentHTML(
              'beforeend',
              '<input class="field" placeholder="Reply to Design review" aria-label="Reply to Design review">',
            )
            $('input').onblur = () => {
              if (!$('input').value) {
                $('input').remove()
                $('.quiet').hidden = false
              }
            }
          }
          $('input').focus()
        } else if (id === 42) reveal()
        else {
          $('.swipe').hidden = true
          $('.quiet').textContent = 'Restore'
          say('Archived', 3000, restore)
        }
      }
      function restore() {
        $('.swipe').hidden = false
        b.style.translate = ''
        $('.quiet').textContent = action
      }
      $('.mini').onclick = act
      $('.quiet').onclick = () => ($('.swipe').hidden ? restore() : act())
      if (id === 42) {
        $('button').onclick = () => {
          const el = $('.bubble span')
          el.contentEditable = true
          el.focus()
          reveal()
        }
        all('button')[1].onclick = () => {
          $('.swipe').hidden = true
          $('.quiet').textContent = 'Restore'
          reveal()
        }
      }
      drag(
        $('.bubble span'),
        (dx) => (b.style.translate = clamp(dx, -155, reply ? 85 : 0) + 'px'),
        (dx) => {
          b.style.translate = ''
          if (Math.abs(dx) > 42) act()
        },
      )
      return
    }
    if (id === 43 || id === 44) {
      draw(
        stack(
          '<div class="deck" tabindex="0">' +
            (id === 43 ? image : i('GripVertical') + ' Drag me') +
            '</div>' +
            (id === 43
              ? row(btn('No', 'quiet') + btn('Undo', 'quiet') + btn('Yes', 'quiet'))
              : btn('Lift', 'quiet')),
        ),
      )
      x = $('.deck')
      const drop = (dx) => {
        if (id === 43 && Math.abs(dx) > 55) {
          anim(
            x,
            [
              { transform: 'translateX(' + dx + 'px)' },
              { transform: 'translateX(' + Math.sign(dx) * 240 + 'px) rotate(20deg)', opacity: 0 },
            ],
            220,
          )
          setTimeout(() => {
            x.style.filter = 'hue-rotate(' + ++n * 75 + 'deg)'
          }, 195)
        }
        x.style.transform = ''
        x.classList.remove('lifted')
      }
      drag(
        x,
        (dx, dy) =>
          (x.style.transform =
            'translate(' + dx + 'px,' + dy + 'px) rotate(' + (id === 43 ? dx * 0.13 : 5) + 'deg)'),
        drop,
        () => x.classList.add('lifted'),
      )
      if (id === 43)
        all('button').forEach(
          (v, k) =>
            (v.onclick = () => {
              if (k === 1) x.style.filter = 'hue-rotate(' + Math.max(0, --n) * 75 + 'deg)'
              else drop(k ? 80 : -80)
            }),
        )
      else $('button').onclick = () => x.classList.toggle('lifted')
      return
    }
    if (id === 45) {
      b = draw(
        btn(i('Upload') + ' Drop image or browse', 'drop') +
          '<input type="file" accept="image/*" hidden>',
      )
      b.onclick = () => $('input').click()
      const file = (f) => {
        b.classList.remove('over')
        if (f) say(f.type.startsWith('image/') ? 'Image accepted' : 'Choose an image file')
      }
      b.ondragover = (e) => {
        e.preventDefault()
        b.classList.add('over')
      }
      b.ondragleave = () => file()
      b.ondrop = (e) => {
        e.preventDefault()
        file(e.dataTransfer.files[0])
      }
      $('input').onchange = (e) => file(e.target.files[0])
      return
    }
    if (id === 46) {
      const arr = JSON.parse(read('order') || '["Draft","Review","Publish"]').filter((v) =>
        ['Draft', 'Review', 'Publish'].includes(v),
      )
      const render = () => {
        draw(
          '<div class="sort">' +
            arr
              .map((v) =>
                row(
                  i('GripVertical', 14) +
                    v +
                    tile('ChevronUp', 'Move up') +
                    tile('ChevronDown', 'Move down'),
                ),
              )
              .join('') +
            '</div>',
        )
        all('.row').forEach((el, k) => {
          const swap = (pos) => {
            pos = clamp(pos, 0, 2)
            arr.splice(pos, 0, ...arr.splice(k, 1))
            save('order', JSON.stringify(arr))
            render()
            anim(all('.row')[pos], [{ translate: '0 ' + (k - pos) * 38 + 'px' }, { translate: '0 0' }])
          }
          el.querySelectorAll('button').forEach((v, j) => (v.onclick = () => swap(k + (j ? 1 : -1))))
          drag(
            el,
            (_, dy) => {
              el.style.translate = '0 ' + dy + 'px'
              el.style.zIndex = 3
              all('.row').forEach((v, j) => {
                if (v !== el)
                  v.style.translate =
                    '0 ' +
                    (j > k && dy > (j - k - 0.5) * 38 ? -38 : j < k && dy < (j - k + 0.5) * 38 ? 38 : 0) +
                    'px'
              })
            },
            (_, dy) => {
              if (Math.abs(dy) > 3) swap(k + Math.round(dy / 38))
            },
          )
        })
      }
      render()
      return
    }
    if (id === 47 || id === 48) {
      const zoom = id === 47
      draw(
        row(
          tile(zoom ? 'Minus' : 'RotateCcw', 'Reduce') +
            '<div class="photo">' +
            image +
            '</div>' +
            tile(zoom ? 'Plus' : 'RotateCw', 'Increase'),
        ),
      )
      n = zoom ? 1 : 0
      x = $('img')
      b = $('.photo')
      function change(v) {
        n = zoom ? clamp(v, 1, 4) : v
        x.style.transform = zoom ? 'scale(' + n + ')' : 'rotate(' + n + 'deg)'
      }
      all('button').forEach((v, k) => (v.onclick = () => change(n + (k ? 1 : -1) * (zoom ? 0.5 : 90))))
      b.style.touchAction = 'none'
      let prev
      b.ontouchmove = (e) => {
        if (e.touches.length === 2) {
          const [a, c] = e.touches,
            dx = a.clientX - c.clientX,
            dy = a.clientY - c.clientY,
            val = zoom ? Math.hypot(dx, dy) : (Math.atan2(dy, dx) * 180) / Math.PI
          if (prev) change(zoom ? (n * val) / prev : n + val - prev)
          prev = val
        }
      }
      b.ontouchend = () => {
        prev = null
        if (!zoom && Math.abs(n - Math.round(n / 90) * 90) < 12) change(Math.round(n / 90) * 90)
      }
      b.ondblclick = () => change(zoom ? 1 : 0)
      return
    }
    if (id === 51) {
      draw(
        '<div class="selectbox" tabindex="0">' +
          repeat(12, (k) => btn(k + 1, '')) +
          '<b hidden></b></div>',
      )
      x = $('.selectbox')
      y = $('b')
      let left, top, add
      drag(
        x,
        (dx, dy) => {
          y.hidden = false
          Object.assign(y.style, {
            left: left + Math.min(dx, 0) + 'px',
            top: top + Math.min(dy, 0) + 'px',
            width: Math.abs(dx) + 'px',
            height: Math.abs(dy) + 'px',
          })
          all('button').forEach((v) => {
            const r = v.getBoundingClientRect(),
              s = y.getBoundingClientRect()
            press(v, add.has(v) || (r.x < s.right && r.right > s.x && r.y < s.bottom && r.bottom > s.y))
          })
        },
        (dx, dy) => {
          y.hidden = true
          if (Math.hypot(dx, dy) < 4) {
            const r = x.getBoundingClientRect(),
              v = document.elementFromPoint(r.x + left, r.y + top)
            if (v?.matches('button')) press(v, v.ariaPressed !== 'true')
          }
        },
        (e) => {
          const r = x.getBoundingClientRect()
          left = e.clientX - r.x
          top = e.clientY - r.y
          add = new Set(e.shiftKey ? all('[aria-pressed=true]') : [])
          x.focus()
        },
      )
      x.onkeydown = (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
          e.preventDefault()
          all('button').forEach((v) => press(v, true))
        }
      }
      all('button').forEach(
        (v) =>
          (v.onclick = (e) => {
            if (!e.detail) press(v, v.ariaPressed !== 'true')
          }),
      )
      return
    }
    if (id === 52) {
      draw(
        row(
          '<div class="slider"><output>45</output>' +
            range() +
            '</div><input class="field" type="number" min="0" max="100" value="45" aria-label="Amount">',
        ),
      )
      all('input').forEach(
        (v) =>
          (v.oninput = () => {
            const value = clamp(+v.value, 0, 100)
            all('input').forEach((a) => (a.value = value))
            $('output').value = value
            $('output').style.left = value + '%'
          }),
      )
      return
    }
    if (id === 53) {
      draw(
        stack(
          '<output>20 – 80</output><div class="dual">' +
            range(20, 100, 'Minimum') +
            range(80, 100, 'Maximum') +
            '</div>',
        ),
      )
      ;[x, y] = all('input')
      ;[x, y].forEach((el, k) => {
        el.step = 10
        el.oninput = () => {
          if (+x.value > +y.value) el.value = k ? x.value : y.value
          $('output').value = x.value + ' – ' + y.value
        }
      })
      return
    }
    if (id === 54) {
      b = draw(btn('50', 'dial', 'Drag or use arrow keys'))
      const turn = (v) => {
        n = clamp(Math.round(v), 0, 100)
        b.textContent = n
        b.style.setProperty('--deg', n * 2.7 - 135 + 'deg')
      }
      turn(50)
      drag(
        b,
        (_, dy) => turn(x - dy),
        () => {},
        () => (x = n),
      )
      b.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          turn(n + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1))
        }
      }
      return
    }
    b = draw(
      stack(
        tile('Search', 'Show search') +
          '<input class="field" aria-label="Search" hidden placeholder="Find a project"><span>Pull down to search</span>',
      ),
    )
    b.onclick = () => {
      $('input').hidden = !$('input').hidden
      $('input').focus()
    }
    $('input').oninput = (e) =>
      ($('span').textContent =
        ['Design', 'Launch', 'Build']
          .filter((v) => v.toLowerCase().includes(e.target.value.toLowerCase()))
          .join(' · ') || 'No matches')
    drag(
      $('span'),
      (_, dy) => ($('span').style.translate = '0 ' + clamp(dy, 0, 37) + 'px'),
      (_, dy) => {
        $('span').style.translate = ''
        if (dy > 30 && $('input').hidden) b.click()
      },
    )
  }
  function forms() {
    const field = (label, type = 'text', attrs = '') =>
      '<input aria-label="' +
      label +
      '" placeholder="' +
      label +
      '" class="field" type="' +
      type +
      '" ' +
      attrs +
      '>'
    if (id === 57) {
      draw(
        '<label class="float">' + field('Email address', 'email') + '<span>Email address</span></label>',
      )
      return
    }
    if (id === 58) {
      draw(field('Click to focus'))
      return
    }
    if (id === 66 || id === 125) {
      draw(
        '<label class="check">' +
          field('Complete', 'checkbox') +
          '<span>' +
          i('Check', 17) +
          '</span><b>' +
          (id === 66 ? 'Remember me' : 'Send proposal') +
          '</b></label>',
      )
      $('input').onchange = (e) => {
        if (id === 125) {
          $('label').classList.toggle('strike', e.target.checked)
          if (e.target.checked) say('Completed', 2900, () => $('input').click())
        }
      }
      return
    }
    if (id === 67) {
      draw(
        row(
          ['Small', 'Large']
            .map(
              (v, k) =>
                '<label class="radio"><input name="size" type="radio" ' +
                (k ? '' : 'checked') +
                '>' +
                v +
                '</label>',
            )
            .join(''),
        ),
      )
      return
    }
    if (id === 68) {
      draw(
        row(
          tile('Minus', 'Decrease') +
            field('Quantity', 'number', 'min="0" max="99" value="3"') +
            tile('Plus', 'Increase'),
        ),
      )
      x = $('input')
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            x.value = clamp(+x.value + (k ? 1 : -1), 0, 99)
            anim(
              x,
              [{ translate: '0 ' + (k ? 12 : -12) + 'px', opacity: 0.2 }, { translate: '0 0' }],
              220,
            )
          }),
      )
      x.onchange = () => (x.value = clamp(+x.value, 0, 99))
      return
    }
    if (id === 70) {
      draw(
        '<div class="otp">' +
          repeat(
            6,
            (k) =>
              '<input aria-label="Digit ' +
              (k + 1) +
              '" inputmode="numeric" autocomplete="one-time-code" class="field">',
          ) +
          '</div>',
      )
      const list = all('input')
      list.forEach((v, k) => {
        v.onfocus = () => v.select()
        v.oninput = () => {
          const digits = v.value.replace(/\D/g, '')
          v.value = ''
          ;[...digits].slice(0, 6 - k).forEach((num, j) => (list[k + j].value = num))
          list[Math.min(k + digits.length, 5)].focus()
          if (list.every((a) => a.value)) say('Code complete')
        }
        v.onkeydown = (e) => {
          if (e.key === 'Backspace' && !v.value && k) {
            e.preventDefault()
            list[k - 1].value = ''
            list[k - 1].focus()
          }
        }
      })
      return
    }
    if (id === 71) {
      draw(stack('Choose a date' + field('Date', 'date')))
      return
    }
    if (id === 72) {
      const names = ['Rose', 'Violet', 'Mint', 'Gold']
      draw(
        stack(
          row(
            ['var(--a)', '#716bf9', '#16bb85', '#ffb11b']
              .map(
                (c, k) =>
                  '<button style="background:' +
                  c +
                  '" class="swatch" aria-label="' +
                  names[k] +
                  '" ' +
                  (k === 3 ? 'disabled title="Sold out"' : '') +
                  '></button>',
              )
              .join(''),
          ) + '<output></output>',
        ),
      )
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            all('button').forEach((a) => press(a, a === v))
            $('output').value = names[k]
            pop(v)
          }),
      )
      $('button').click()
      return
    }
    if (id === 74) {
      n = +read('step') || 0
      const values = ['', '', '']
      draw(
        stack(
          '<progress max="3"></progress>' +
            field('Sample value') +
            row(btn('Back', 'quiet') + btn('Next', 'quiet')),
        ),
      )
      const update = () => {
        save('step', n)
        $('input').placeholder = ['Project', 'Style', 'Color'][n]
        $('input').value = values[n]
        $('progress').value = n + 1
        $('button').disabled = !n
        all('button')[1].textContent = n === 2 ? 'Finish' : 'Next'
      }
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            values[n] = $('input').value
            n += k ? 1 : -1
            if (n === 3) {
              say('Finished')
              n = 0
            }
            update()
          }),
      )
      update()
      return
    }
    if (id === 64 || id === 65) {
      let tags = id === 65 ? ['Art', 'Design', 'Code'] : []
      draw(
        stack(
          '<div class="tags"></div>' +
            (id === 64 ? field('Add a tag, then Enter') : btn('Reset tags', 'quiet')),
        ),
      )
      function refresh() {
        $('.tags').replaceChildren()
        tags.forEach((tag, k) => {
          const v = document.createElement('button')
          v.textContent = tag + ' ×'
          $('.tags').append(v)
          v.onclick = async () => {
            anim(v, [{ scale: 1 }, { scale: 0 }], 130)
            await sleep(130)
            tags = tags.filter((a) => a !== tag)
            refresh()
            ;(all('.tags button')[k] || $('input') || $('.quiet'))?.focus()
          }
        })
      }
      refresh()
      if (id === 65)
        $('.quiet').onclick = () => {
          tags = ['Art', 'Design', 'Code']
          refresh()
        }
      else {
        const add = (s) => {
          tags = [
            ...new Set([
              ...tags,
              ...s
                .split(/[\n,]+/)
                .map((a) => a.trim())
                .filter(Boolean),
            ]),
          ]
          refresh()
          $('input').value = ''
        }
        $('input').onkeydown = (e) => {
          if (['Enter', ','].includes(e.key)) {
            e.preventDefault()
            add(e.target.value)
          }
        }
        $('input').onpaste = (e) => {
          e.preventDefault()
          add(e.clipboardData.getData('text'))
        }
      }
      return
    }
    const label = {
      59: 'Your email',
      60: 'Sample password',
      61: 'Try a sample password',
      62: 'Write a message',
      63: 'Search cities',
      69: 'Type to search',
      73: 'Phone number',
    }[id]
    draw(
      stack(
        row(
          field(
            label,
            { 59: 'email', 60: 'password', 61: 'password', 73: 'tel' }[id] || 'text',
            'autocomplete="off"',
          ) + (id === 61 ? tile('Eye', 'Show password') : id === 69 ? tile('X', 'Clear') : ''),
        ) + '<output aria-live="polite"></output>',
      ),
    )
    b = $('button')
    x = $('input')
    y = $('output')
    if (id === 59)
      x.onblur = () => {
        y.value = x.value && x.validity.valid ? '✓ Looks good' : 'Enter a valid email address'
        if (!x.validity.valid) shake(x)
      }
    if (id === 60)
      x.oninput = () => {
        const k = Number(x.value.length >= 8) + Number(x.value.length >= 12) + Number(/\d/.test(x.value))
        y.innerHTML =
          '<progress value="' +
          k +
          '" max="3"></progress><br>' +
          ['Weak', 'Fair', 'Good', 'Strong'][k] +
          ' · ' +
          (x.value.length >= 12 ? '✓' : '○') +
          ' 12+ letters · ' +
          (/\d/.test(x.value) ? '✓' : '○') +
          ' number'
      }
    if (id === 61)
      b.onclick = () => {
        const r = x.selectionStart
        on = !on
        x.type = on ? 'text' : 'password'
        b.innerHTML = i(on ? 'EyeOff' : 'Eye')
        b.ariaLabel = (on ? 'Hide' : 'Show') + ' password'
        x.focus()
        x.setSelectionRange(r, r)
      }
    if (id === 62) {
      x.oninput = () => {
        const len = [...new Intl.Segmenter().segment(x.value)].length
        y.value = len > 40 ? 'Remove ' + (len - 40) + ' characters' : len + ' / 40'
        y.style.color = len >= 36 ? '#e74c3c' : ''
      }
      x.oninput()
    }
    if (id === 63) {
      const select = (v) => {
        x.value = v.textContent
        y.innerHTML = ''
      }
      x.oninput = () => {
        clearTimeout(t)
        t = setTimeout(() => {
          const q = x.value.toLowerCase()
          y.innerHTML = ''
          n = -1
          if (!q) return
          const cities = [
            'Amsterdam',
            'Athens',
            'Barcelona',
            'Dakar',
            'Delhi',
            'London',
            'Los Angeles',
            'Madrid',
            'New York',
            'Paris',
            'San Francisco',
            'Tokyo',
          ]
            .filter((v) => v.toLowerCase().includes(q))
            .slice(0, 3)
          for (const city of cities) {
            const j = city.toLowerCase().indexOf(q)
            const v = document.createElement('button')
            v.innerHTML =
              city.slice(0, j) + '<b>' + city.slice(j, j + q.length) + '</b>' + city.slice(j + q.length)
            v.onclick = () => select(v)
            y.append(v)
          }
          if (!cities.length) y.textContent = 'No results'
        }, 175)
      }
      x.onkeydown = (e) => {
        const opts = all('output button')
        if (!opts.length) return
        if (e.key === 'Enter' && opts[n]) select(opts[n])
        if (e.key === 'Escape') y.innerHTML = ''
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          n = (n + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length
          opts.forEach((v, k) => press(v, k === n))
        }
      }
    }
    if (id === 69) {
      b.hidden = true
      x.oninput = () => (b.hidden = !x.value)
      b.onclick = () => {
        x.value = ''
        b.hidden = true
        x.focus()
      }
    }
    if (id === 73)
      x.oninput = () => {
        const count = x.value.slice(0, x.selectionStart).replace(/\s/g, '').length
        x.value = x.value.replace(/[^+\d]/g, '').replace(/(\d{3})(?=\d)/g, '$1 ')
        const pos = count + Math.floor((count - 1) / 3)
        x.setSelectionRange(pos, pos)
      }
  }
  function loading() {
    const meter = '<div class="meter"><b></b></div>'
    const dots = repeat(3, (k) => '<b style="--k:' + k + '"></b>')
    const ring = '<div class="progressRing"><span>0%</span></div>'
    if (id === 75) {
      const skeleton = '<div class="skeleton"><b></b><b></b><b></b></div>'
      b = draw(stack('<div class="skeletonBox">' + skeleton + '</div>' + btn('Load preview', 'quiet')))
      b.onclick = async () => {
        b.disabled = true
        $('.skeletonBox').innerHTML = skeleton
        await sleep(1350)
        $('.skeletonBox').innerHTML = row(i('User', 33) + 'Alex · Designer')
        b.disabled = false
        b.textContent = 'Replay'
      }
      return
    }
    if ([77, 79, 83, 92, 126].includes(id)) {
      const circle = [79, 126].includes(id)
      const start =
        id === 126 ? 'Reach goal' : id === 83 ? 'Upload' : id === 92 ? 'Start export' : 'Start'
      b = draw(stack((circle ? ring : meter) + btn(start, 'quiet')))
      const update = () => {
        const p = n + '%'
        if (circle) {
          $('.progressRing').style.setProperty('--p', p)
          $('span').textContent = p
        } else {
          $('.meter b').style.width = p
          b.innerHTML =
            n >= 100
              ? i('Check') + (id === 92 ? 'View result' : 'Complete · Retry')
              : n
                ? p + ' · Cancel'
                : start
        }
      }
      b.onclick = () => {
        if (t) {
          clearInterval(t)
          t = null
          n = 0
          update()
          return
        }
        if (id === 92 && n === 100) {
          n = 0
          say('Export ready')
          update()
          return
        }
        n = 0
        t = setInterval(() => {
          n += 2
          update()
          if (n >= 100) {
            clearInterval(t)
            t = null
            pop(b)
            if (circle) b.textContent = 'Replay'
          }
        }, 42)
      }
      if (circle) {
        n = 65
        update()
      }
      return
    }
    if (id === 82 || id === 143) {
      draw(
        stack(
          '<div class="waveform">' +
            repeat(17, (k) => '<b style="height:' + (10 + Math.abs(Math.sin(k * 2)) * 25) + 'px"></b>') +
            '</div>' +
            btn(i('Mic') + ' Listen', 'quiet') +
            (id === 143
              ? '<input class="field" placeholder="Editable caption" aria-label="Editable caption">'
              : ''),
        ),
      )
      b = $('button')
      let stream, ctx, frame, captionTimer
      const stop = () => {
        on = false
        clearInterval(captionTimer)
        cancelAnimationFrame(frame)
        stream?.getTracks().forEach((v) => v.stop())
        ctx?.close()
        ctx = null
        b.innerHTML = i('Mic') + ' Listen'
        b.style.boxShadow = ''
      }
      b.onclick = async () => {
        if (on) return stop()
        try {
          b.disabled = true
          stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          ctx = new AudioContext()
          const a = ctx.createAnalyser()
          a.fftSize = 128
          ctx.createMediaStreamSource(stream).connect(a)
          const bins = new Uint8Array(a.frequencyBinCount)
          on = true
          b.textContent = 'Stop listening'
          if (id === 143) {
            const caption = $('input')
            caption.value = ''
            caption.placeholder = 'Sample captions'
            const sample = ['This', 'is', 'an', 'editable', 'sample', 'caption.']
            caption.oninput = () => clearInterval(captionTimer)
            captionTimer = setInterval(() => {
              if (!sample.length) {
                clearInterval(captionTimer)
                return
              }
              caption.value += sample.shift() + ' '
            }, 400)
          }
          const loop = () => {
            if (!on) return
            a.getByteFrequencyData(bins)
            all('.waveform b').forEach((v, k) => (v.style.height = 6 + bins[k] / 5 + 'px'))
            if (id === 143) b.style.boxShadow = '0 0 0 ' + bins[2] / 18 + 'px var(--light)'
            frame = requestAnimationFrame(loop)
          }
          loop()
        } catch {
          stop()
          say('Microphone unavailable')
        } finally {
          b.disabled = false
        }
      }
      new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting && on) stop()
      }).observe(d)
      window.addEventListener('pagehide', stop)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && on) stop()
      })
      return
    }
    if (id === 87) {
      b = draw(stack('<div class="battery"><div></div></div>' + btn('75% · Change level', 'quiet')))
      b.onclick = () => {
        n = (n + 1) % 4
        const level = [75, 40, 10, 100][n]
        $('.battery div').style.width = level + '%'
        b.textContent = level + '% · ' + (level === 10 ? 'Low' : 'Change level')
      }
      return
    }
    if (id === 88) {
      run('Show toast', () => say('✓ Changes saved', 3000))
      return
    }
    if (id === 89) {
      b = draw(
        stack(
          row(btn(i('Info') + ' System update ' + i('ChevronDown'), 'mini') + tile('X', 'Dismiss')) +
            '<span hidden>New tools are available.</span>' +
            btn('Show banner', 'quiet'),
        ),
      )
      const dismiss = (val) => {
        save('banner', val ? '1' : '0')
        $('.row').hidden = val
        $('span').hidden = true
        $('.quiet').hidden = !val
      }
      dismiss(read('banner') === '1')
      b.onclick = () => {
        $('span').hidden = !$('span').hidden
        anim($('span'), [{ opacity: 0 }, { opacity: 1 }])
      }
      all('button')[1].onclick = () => dismiss(true)
      $('.quiet').onclick = () => dismiss(false)
      return
    }
    if (id === 90 || id === 91) {
      n = id === 90 ? 3 : 1
      draw(
        stack(
          '<div class="bell">' +
            i(id === 90 ? 'Bell' : 'Mail', 39) +
            '<b>' +
            (id === 90 ? n : '') +
            '</b></div>' +
            row(
              id === 90
                ? tile('Minus', 'Decrease') + tile('Plus', 'Increase')
                : btn('Mark read', 'quiet'),
            ),
        ),
      )
      all('button').forEach(
        (v, k) =>
          (v.onclick = () => {
            if (id === 90) {
              n = Math.max(0, n + (k ? 1 : -1))
              $('b').textContent = n > 99 ? '99+' : n
            } else {
              n = 1 - n
              v.textContent = n ? 'Mark read' : 'Mark unread'
            }
            $('b').hidden = !n
            if (n) pop($('b'))
          }),
      )
      return
    }
    if (id === 86) {
      run(
        '<span class="live"></span>Live',
        (b) => {
          b.innerHTML = (on = !on) ? 'Go live' : '<span class="live"></span>Live'
        },
        'seg liveButton',
      )
      return
    }
    if (id === 80) {
      run(
        i('Heart') + ' Favorite',
        async (b) => {
          b.disabled = true
          press(b, true)
          pop(b)
          await sleep(950)
          if (n++ % 2 === 0) {
            press(b, false)
            say('Sync failed · Try again')
            b.innerHTML = i('RotateCw') + ' Retry'
          } else {
            b.innerHTML = i('Heart') + ' Saved'
            say('Saved')
          }
          b.disabled = false
        },
        'mini wide',
      )
      return
    }
    if (id === 85) {
      run(i('WifiOff') + ' Go offline', (b) => {
        on = !on
        b.innerHTML = on ? 'Reconnect' : i('WifiOff') + ' Go offline'
        say(on ? 'Offline · 1 edit queued' : 'Back online · Synced', on ? 30000 : 2200)
      })
      return
    }
    const initial = { 76: 'Load', 78: 'Run task', 81: 'Send message', 84: 'Save draft' }[id]
    b = draw(stack('<div class="loadingVisual"></div>' + btn(initial, 'quiet')))
    x = $('.loadingVisual')
    const play = async () => {
      b.disabled = true
      if (id === 76) await sleep(300)
      x.innerHTML = {
        76: '<span class="spin" role="status" aria-label="Loading"></span>',
        78: '<div class="meter running"><b></b></div>',
        81: '<div class="dots">' + dots + '</div>',
        84: row(i('Cloud') + ' Saving…'),
      }[id]
      await sleep(2000)
      x.innerHTML = id === 81 ? 'Thanks!' : id === 84 ? i('CloudCheck') + ' Saved' : i('CircleCheck', 25)
      b.disabled = false
    }
    b.onclick = play
    const startWhenVisible = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          startWhenVisible.disconnect()
          if (!b.disabled) play()
        }
      },
      { threshold: 0.45 },
    )
    startWhenVisible.observe(d)
  }
  function panels() {
    if ([93, 95, 96, 97, 98, 99, 101, 104].includes(id)) {
      const label = {
        93: i('Layers') + ' Explore cards',
        95: 'Hover here',
        96: 'Move your cursor',
        97: 'Discover',
        98: i('Info', 30),
        99: '@studiomax',
        101: image,
        104: 'View reference ' + i('ArrowUpRight'),
      }[id]
      b = draw(btn(label, 'hoverable h' + id))
      if (id === 93) b.onclick = () => say('Card selected')
      if (id === 95 || id === 96) {
        if (id === 95) d.insertAdjacentHTML('beforeend', '<span class="follow"></span>')
        d.onpointermove = (e) => {
          if (e.pointerType === 'touch') return
          const target = id === 95 ? $('.follow') : b,
            r = (id === 95 ? d : b).getBoundingClientRect()
          target.style.setProperty('--x', e.clientX - r.x + 'px')
          target.style.setProperty('--y', e.clientY - r.y + 'px')
        }
      }
      if (id === 97) b.onclick = () => say('Discover selected')
      if (id === 98 || id === 99) {
        const tip = id === 98 ? 'More information' : i('User') + ' Studio Max · Designer'
        b.ariaLabel = id === 98 ? 'Information' : 'Studio Max'
        b.insertAdjacentHTML('afterend', '<span class="tip" hidden>' + tip + '</span>')
        const show = () => {
          clearTimeout(t)
          t = setTimeout(() => ($('.tip').hidden = false), id === 98 ? 400 : 80)
        }
        const hide = () => {
          clearTimeout(t)
          $('.tip').hidden = true
        }
        b.onfocus = b.onpointerenter = show
        d.onmouseleave = b.onblur = hide
        b.onclick = () => ($('.tip').hidden = false)
        d.onkeydown = (e) => {
          if (e.key === 'Escape') hide()
        }
      }
      if (id === 101) b.onclick = () => b.classList.toggle('zoom')
      if (id === 104) {
        const a = document.createElement('a')
        a.href = 'https://www.w3.org/WAI/'
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        a.ariaLabel = 'W3C accessibility reference, opens in a new tab'
        a.className = b.className
        a.innerHTML = b.innerHTML
        b.replaceWith(a)
      }
      return
    }
    if (id === 100) {
      const r = choose(['Design files', 'Prototypes', 'Research'], null, 'tableRows')
      r.forEach((v, k) => v.insertAdjacentHTML('beforeend', '<small>' + [12, 6, 9][k] + '</small>'))
      return
    }
    if (id === 102) {
      b = draw(
        '<div class="hoverRow">' +
          i('FileText') +
          ' Draft ' +
          tile('Pencil', 'Edit') +
          tile('Share2', 'Share') +
          '</div>',
      )
      all('button').forEach((v) => (v.onclick = () => say(v.ariaLabel + ' selected')))
      return
    }
    if (id === 103) {
      b = draw(
        '<div class="panes"><span>A</span>' +
          btn(i('GripVertical'), '', 'Resize panels') +
          '<span>B</span></div>',
      )
      const resize = (val) => {
        n = clamp(val, 47, 168)
        $('span').style.width = n + 'px'
        save('split', n)
      }
      resize(+read('split') || 112)
      drag(
        b,
        (dx) => resize(x + dx),
        () => {},
        () => (x = n),
      )
      b.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) resize(n + (e.key === 'ArrowLeft' ? -5 : 5))
      }
      return
    }
    if (id === 105) {
      draw(stack('<div class="thumb">' + image + '<output>0:00</output></div>' + range(0, 59)))
      x = $('input')
      const scrub = (v) => {
        $('.thumb').style.translate = (v - 30) * 3 + 'px'
        $('img').style.filter = 'hue-rotate(' + v * 4 + 'deg)'
        $('output').value = '0:' + String(v).padStart(2, '0')
      }
      x.onpointermove = (e) => scrub(clamp(Math.round((e.offsetX / x.clientWidth) * 59), 0, 59))
      x.oninput = () => scrub(+x.value)
      return
    }
    if (id === 106) {
      draw(
        row(
          '<div class="pins">' +
            tile('MapPin', 'Park') +
            tile('MapPin', 'Station') +
            '</div>' +
            stack(btn('Park', 'quiet') + btn('Station', 'quiet')),
        ),
      )
      all('button').forEach(
        (v, k) =>
          (v.onclick =
            v.onmouseenter =
            v.onfocus =
              () => {
                all('button').forEach((a, j) => press(a, j % 2 === k % 2))
                pop(all('button')[k % 2])
              }),
      )
      return
    }
    if (id === 107 || id === 118) {
      run(id === 107 ? 'Open modal' : 'Open drawer', () => {
        const m = popup(
          d,
          '<p>This example keeps focus inside while open. Press Escape or use the close button to return.</p>',
          id === 118 ? 'drawer' : '',
        )
        if (id === 118)
          drag(
            m.querySelector('p'),
            (dx) => (m.style.translate = Math.max(0, dx) + 'px'),
            (dx) => {
              if (dx > 70) m.close()
              else m.style.translate = ''
            },
          )
      })
      return
    }
    if (id === 108 || id === 112) {
      run(
        image,
        () => {
          const m = popup(
            d,
            '<figure>' +
              image +
              '<figcaption>Sunset</figcaption></figure>' +
              (id === 112
                ? row(tile('ChevronLeft', 'Previous image') + tile('ChevronRight', 'Next image'))
                : '<p>Evening light in the mountains.</p>' + btn('Back', 'quiet')),
            'lightbox',
          )
          const img = m.querySelector('img'),
            r = $('img').getBoundingClientRect(),
            s = img.getBoundingClientRect()
          const frames = [
            {
              transform:
                'translate(' +
                (r.x + r.width / 2 - s.x - s.width / 2) +
                'px,' +
                (r.y + r.height / 2 - s.y - s.height / 2) +
                'px) scale(' +
                r.width / s.width +
                ')',
            },
            { transform: 'none' },
          ]
          anim(img, frames)
          if (id === 108)
            m.querySelector('.quiet').onclick = async () => {
              anim(img, frames.reverse(), 280)
              await sleep(260)
              m.close()
            }
          else {
            const show = (k) => {
              n = (n + k + 3) % 3
              img.style.filter = 'hue-rotate(' + n * 92 + 'deg)'
              m.querySelector('figcaption').textContent = ['Sunset', 'Valley', 'Twilight'][n]
              pop(img)
            }
            m.querySelectorAll('figure+.row button').forEach(
              (v, k) => (v.onclick = () => show(k ? 1 : -1)),
            )
            m.onkeydown = (e) => {
              if (e.key === 'ArrowLeft') show(-1)
              if (e.key === 'ArrowRight') show(1)
            }
            drag(
              img,
              (dx) => (img.style.translate = dx + 'px'),
              (dx) => {
                img.style.translate = ''
                if (Math.abs(dx) > 45) show(dx > 0 ? -1 : 1)
              },
            )
          }
        },
        'thumbnail',
      )
      return
    }
    if (id === 109 || id === 111) {
      const more = id === 111
      b = draw(
        '<div class="accordion">' +
          btn((more ? 'Show more' : 'What is motion?') + i('ChevronDown'), '') +
          '<div><p>Motion connects two states and helps explain what changed.</p></div></div>',
      )
      const reveal = (v) => {
        on = v
        b.ariaExpanded = String(v)
        if (more) {
          b.firstChild.nodeValue = v ? 'Show less' : 'Show more'
          save('more', Number(v))
        }
      }
      reveal(more && read('more') === '1')
      b.onclick = () => reveal(!on)
      return
    }
    if (id === 110) {
      b = run(
        i('Zap') + ' Flip me',
        (b) => {
          on = !on
          b.classList.toggle('flipped', on)
          clearTimeout(t)
          t = setTimeout(() => (b.innerHTML = on ? 'The other side' : i('Zap') + ' Flip me'), 155)
        },
        'flip',
      )
      return
    }
    if (id === 115) {
      b = draw(
        stack(i('Inbox', 42) + '<span>Your inbox is empty.</span>' + btn('Add a message', 'quiet')),
      )
      b.onclick = () => {
        on = !on
        $('svg').outerHTML = i(on ? 'Mail' : 'Inbox', 42)
        $('span').textContent = on ? '1 new message' : 'Your inbox is empty.'
        b.textContent = on ? 'Clear inbox' : 'Add a message'
      }
      return
    }
    if (id === 116) {
      b = draw(
        stack(
          '<div class="face"><b></b><b></b></div><b>404 · Page missing</b>' +
            row(
              '<input type="search" class="field" placeholder="Search library">' + tile('House', 'Home'),
            ),
        ),
      )
      d.onpointermove = (e) => {
        const r = d.getBoundingClientRect()
        all('.face b').forEach(
          (v) =>
            (v.style.translate =
              clamp((e.clientX - r.x - r.width / 2) / 16, -6, 6) +
              'px ' +
              clamp((e.clientY - r.y - r.height / 2) / 15, -4, 4) +
              'px'),
        )
      }
      b.onclick = () => (location.href = home.href)
      $('input').onkeydown = (e) => {
        if (e.key === 'Enter') location.href = home.href + '#q=' + encodeURIComponent(e.target.value)
      }
      return
    }
    if (id === 117) {
      const buttons = choose([i('House'), i('Search'), i('User')], (_, k) => {
        n = k
        step()
      })
      buttons.forEach((v, j) => (v.ariaLabel = ['Home', 'Search', 'Profile'][j]))
      d.firstChild.insertAdjacentHTML(
        'afterend',
        '<div class="tour">' + btn('Start tour', 'quiet') + btn('Skip', 'quiet') + '</div>',
      )
      const step = () => {
        buttons.forEach((v, j) => v.classList.toggle('touring', j === n))
        $('.tour button').textContent =
          ['1 Home · Next', '2 Search · Next', '3 Profile · Finish'][n] || 'Start tour'
        on = n < 3
        all('.tour button')[1].hidden = !on
      }
      n = 3
      step()
      $('.tour button').onclick = () => {
        n = (n + 1) % 4
        step()
      }
      all('.tour button')[1].onclick = () => {
        n = 3
        step()
      }
      return
    }
    if (id === 119) {
      b = run(i('Command') + ' Command menu', () => {
        const m = popup(
          d,
          '<input autofocus placeholder="Find an action" aria-label="Filter actions"><div class="commands"></div>',
        )
        const f = m.querySelector('input'),
          list = m.querySelector('.commands')
        const actions = ['New file', 'Copy link', 'Share', 'Export']
        const options = [...new Set([read('recent'), ...actions].filter((v) => actions.includes(v)))]
        f.oninput = () => {
          n = 0
          list.innerHTML =
            options
              .filter((v) => v.toLowerCase().includes(f.value.toLowerCase()))
              .map((v) => btn(v, ''))
              .join('') || 'No matching actions'
          list.querySelectorAll('button').forEach((v, k) => {
            press(v, k === 0)
            v.onclick = () => {
              save('recent', v.textContent)
              m.close()
              say(v.textContent + ' selected')
            }
          })
        }
        f.oninput()
        f.focus()
        f.onkeydown = (e) => {
          const opts = [...list.children]
          if (!opts.length) return
          if (e.key === 'Enter') opts[n].click()
          if (e.key.startsWith('Arrow')) {
            e.preventDefault()
            n = (n + (['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1) + opts.length) % opts.length
            opts.forEach((v, k) => press(v, n === k))
          }
        }
      })
      document.addEventListener('keydown', (e) => {
        if (
          (e.ctrlKey || e.metaKey) &&
          e.key.toLowerCase() === 'k' &&
          d.getBoundingClientRect().bottom > 0 &&
          d.getBoundingClientRect().top < innerHeight &&
          !document.querySelector('dialog[open]')
        ) {
          e.preventDefault()
          b.click()
        }
      })
      return
    }
    b = draw(
      row(
        '<div class="morphGrid">' + repeat(4, () => '<b></b>') + '</div>' + tile('List', 'Toggle layout'),
      ),
    )
    x = $('.morphGrid')
    x.classList.toggle('vertical', read('layout') === '1')
    b.onclick = () => {
      on = x.classList.toggle('vertical')
      save('layout', Number(on))
      b.innerHTML = i(on ? 'LayoutGrid' : 'List')
    }
  }
  function delight() {
    if (id === 121) {
      run(i('Sparkles') + ' Celebrate', () => burst(d, 45))
      return
    }
    if (id === 122 || id === 124 || id === 131) {
      const gift = id === 131,
        level = id === 124
      const date = new Date().toLocaleDateString()
      const label = gift ? 'Open gift' : level ? 'Reveal badge' : 'Meet goal'
      b = draw(
        stack(
          '<div class="award">' +
            i(gift ? 'Gift' : level ? 'Award' : 'Flame', 62) +
            '</div>' +
            btn(label, 'quiet'),
        ),
      )
      const unlock = () => {
        $('.award').classList.add('won')
        $('.award').innerHTML = i(level ? 'Trophy' : gift ? 'Star' : 'Flame', 62)
        b.textContent = gift ? 'Claimed · +25 XP' : level ? 'Level 5 · Replay' : '1 day streak · Replay'
        if (gift) b.disabled = true
      }
      if (gift && read('gift') === date) unlock()
      b.onclick = () => {
        if (gift) save('gift', date)
        unlock()
        burst(d, 14)
        pop($('.award'))
      }
      return
    }
    if (id === 123) {
      b = draw(stack('<b class="total">0 XP</b>' + btn('+10 XP')))
      b.onclick = () => {
        const v = document.createElement('span')
        v.className = 'xp'
        v.textContent = '+10'
        d.append(v)
        setTimeout(() => {
          v.remove()
          $('.total').textContent = (n += 10) + ' XP'
          pop($('.total'))
        }, 490)
      }
      return
    }
    if (id === 125) {
      forms()
      return
    }
    if (id === 127) {
      b = run(
        `<img src="${home}logo.svg" width="53" alt="MicroMax"><span>Tap 7 times</span>`,
        (b) => {
          pop(b)
          n = (n + 1) % 7
          $('span').textContent = n ? 7 - n + ' more' : 'Surprise!'
          if (!n) burst(d)
        },
        'stack',
      )
      return
    }
    if (id === 128) {
      draw(
        stack(
          i('Meh', 51) +
            '<input class="field" type="email" placeholder="Try an email address" aria-label="Sample email">',
        ),
      )
      $('input').oninput = (e) => {
        $('svg').outerHTML = i(!e.target.value ? 'Meh' : e.target.validity.valid ? 'Smile' : 'Frown', 51)
        pop($('svg'))
      }
      return
    }
    if (id === 129) {
      b = run(
        'Pull up ' + i('ArrowUp'),
        (b) => {
          b.innerHTML = 'You found a star! ' + i('Star')
          burst(d, 10)
          setTimeout(() => (b.innerHTML = 'Pull up ' + i('ArrowUp')), 1700)
        },
        'solid',
      )
      drag(
        b,
        (_, dy) => (b.style.translate = '0 ' + clamp(dy, -60, 0) + 'px'),
        (_, dy) => {
          b.style.translate = ''
          if (dy < -40) b.click()
        },
      )
      return
    }
    if (id === 130) {
      run('Combo ×1', (b) => {
        n++
        b.textContent = 'Combo ×' + (n + 1)
        shake(b, Math.min(14, n * 2))
        clearTimeout(t)
        t = setTimeout(() => {
          n = 0
          b.textContent = 'Combo ×1'
        }, 1500)
      })
      return
    }
    if (id === 132) {
      run('Read last post', (b) => {
        on = !on
        b.textContent = on ? '✓ You’re all caught up' : 'Read last post'
        b.classList.toggle('stamp', on)
        pop(b)
      })
      return
    }
    if (id === 133 || id === 136) {
      const labels = id === 133 ? ['S', 'M', 'L'] : ['Success', 'Warning', 'Error']
      choose(labels, (v, k) => {
        navigator.vibrate?.(
          id === 133
            ? 12
            : [
                [20, 50, 20],
                [40, 30, 30],
                [65, 45, 65],
              ][k],
        )
        pop(v)
        say(id === 133 ? 'Selected ' + labels[k] : labels[k])
      })
      return
    }
    if (id === 135) {
      run(i('Trash2') + ' Delete', (b) => {
        navigator.vibrate?.(70)
        shake(b)
        say('Deleted', 3000, () => say('Restored'))
      })
      return
    }
    const labels = {
      137: ['A', 'S', 'D'],
      138: ['Notify me'],
      139: ['Snap in place'],
      140: ['Trash'],
      141: ['Capture'],
      142: ['Start timer'],
      144: ['← Left', 'Right →'],
    }[id]
    const symbol = {
      138: 'Bell',
      139: 'Lock',
      140: 'Trash2',
      141: 'Camera',
      142: 'AlarmClock',
      144: 'Headphones',
    }[id]
    draw(
      stack(
        (symbol ? i(symbol, 32) : '') +
          row(labels.map((v) => btn(v)).join('')) +
          row(
            btn(i('VolumeX', 16) + ' Enable sound', 'quiet') +
              (id === 141 ? '<label><input type="checkbox" checked> Flash</label>' : ''),
          ),
      ),
    )
    let sound = false
    $('.quiet').onclick = async () => {
      sound = !sound
      $('.quiet').innerHTML = i(sound ? 'Volume2' : 'VolumeX', 16) + (sound ? ' Mute' : ' Enable sound')
      if (sound) await soundReady()
    }
    const alert = () => {
      if (sound) cue(142)
      pop($('svg'))
      $('.row').innerHTML = btn('Snooze') + btn('Stop')
      $('.row button').onclick = () => {
        say('Snoozed for 3s')
        start(3000)
      }
      all('.row button')[1].onclick = () => {
        clearTimeout(t)
        delight()
      }
    }
    const start = (ms) => {
      $('.row').innerHTML = btn('Stop')
      $('.row button').onclick = () => {
        clearTimeout(t)
        delight()
      }
      t = setTimeout(alert, ms)
    }
    all('.solid').forEach(
      (v, k) =>
        (v.onclick = () => {
          if (id === 142) {
            say('Timer set', 800)
            start(1200)
            return
          }
          if (id === 139 && on) {
            on = false
            v.textContent = 'Snap in place'
            $('svg').style.translate = ''
            return
          }
          if (sound) cue(id, k)
          if (id === 137) {
            pop(v)
            return
          }
          if (id === 138) {
            shake($('svg'))
            say('New notification')
          }
          if (id === 139) {
            on = true
            v.textContent = 'Reset'
            $('svg').style.translate = '0 11px'
            pop($('svg'))
          }
          if (id === 140) {
            anim(v, [{ translate: '0 0' }, { translate: '0 -48px', scale: '.15', opacity: 0 }])
            setTimeout(() => {
              v.style.visibility = 'hidden'
              say('Trashed', 2900, () => (v.style.visibility = ''))
              setTimeout(() => (v.style.visibility = ''), 3000)
            }, 315)
          }
          if (id === 141) {
            if ($('input').checked) anim(d, [{ background: '#fff' }, { background: 'transparent' }])
            say('Snapshot simulated')
          }
          if (id === 144) {
            anim(
              $('svg'),
              [{ translate: '0' }, { translate: (k ? 65 : -65) + 'px' }, { translate: '0' }],
              520,
            )
            pop(v)
          }
        }),
    )
  }
  function data() {
    if ([145, 146, 147, 149].includes(id)) {
      const bars = id === 146
      const points = [15, 45, 28, 52, 30, 63, 77]
      draw(
        stack(
          '<div class="chart"></div>' +
            row(btn(id === 149 ? 'Next point' : 'Replay', 'quiet') + btn('Values', 'quiet')),
        ),
      )
      x = $('.chart')
      const render = () => {
        const coords = points.map((v, k) => [9 + k * 32, 90 - v])
        x.innerHTML = bars
          ? points
              .map((v, j) => '<b style="height:' + v + '%;animation-delay:' + j * 50 + 'ms"></b>')
              .join('')
          : '<svg width="210" height="96" viewBox="0 0 210 96"><polyline points="' +
            coords.join(' ') +
            '" stroke="var(--a)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" />' +
            coords
              .map(([cx, cy]) => '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="var(--a)"/>')
              .join('') +
            '</svg>'
        if (id === 147) {
          x.insertAdjacentHTML('beforeend', '<output></output>')
          const move = (k) => {
            const out = $('output')
            out.style.left = coords[k][0] + 'px'
            out.value = 'Jul ' + (k + 1) + ' · ' + points[k]
          }
          x.tabIndex = 0
          x.style.touchAction = 'none'
          x.onpointermove = (e) =>
            move(clamp(Math.round((e.clientX - x.getBoundingClientRect().x - 9) / 32), 0, 6))
          x.onkeydown = (e) => {
            if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              n = clamp(n + (e.key === 'ArrowLeft' ? -1 : 1), 0, 6)
              move(n)
            }
          }
          move(3)
        }
      }
      render()
      $('button').onclick = () => {
        if (id === 149) {
          points.shift()
          points.push(Math.round(12 + Math.random() * 68))
          say(points.at(-1) >= points.at(-2) ? '↑ Up' : '↓ Down', 900)
        }
        render()
      }
      all('button')[1].onclick = () =>
        popup(
          d,
          '<table><tr><th>Day</th><th>Value</th></tr>' +
            points.map((v, k) => '<tr><td>Jul ' + (k + 1) + '</td><td>' + v + '</td></tr>').join('') +
            '</table>',
        )
      return
    }
    if (id === 148) {
      b = draw(stack('<b class="total">$1,240.00</b>' + btn('Update', 'quiet')))
      n = 1240
      b.onclick = () => {
        n += 134.55
        const str = n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
        $('.total').ariaLabel = str
        $('.total').innerHTML = [...str]
          .map(
            (v, k) =>
              '<span aria-hidden="true" style="animation-delay:' + k * 30 + 'ms">' + v + '</span>',
          )
          .join('')
      }
      return
    }
    if (id === 150) {
      b = draw(
        stack(
          btn('↑ New posts', 'mini wide') +
            '<div class="scroll">' +
            repeat(7, (k) => '<div class="sample">Post ' + (7 - k) + '</div>') +
            '</div>',
        ),
      )
      b.onclick = () => {
        $('.scroll').insertAdjacentHTML('afterbegin', '<div class="sample">Post ' + (8 + n++) + '</div>')
        $('.scroll').scrollTo({ top: 0, behavior: 'smooth' })
        b.hidden = true
        setTimeout(() => (b.hidden = false), 2200)
      }
      return
    }
    if (id === 151 || id === 152) {
      const seek = id === 151
      b = draw(
        row(
          tile(seek ? 'Play' : 'Volume2', seek ? 'Play' : 'Mute') +
            range(seek ? 32 : 60, seek ? 180 : 100, seek ? 'Playhead' : 'Volume') +
            '<output></output>',
        ),
      )
      x = $('input')
      y = $('output')
      x.oninput = () => {
        const v = +x.value
        if (!seek) b.innerHTML = i(v > 55 ? 'Volume2' : v ? 'Volume1' : 'VolumeX')
        y.value = seek ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, 0) : v + '%'
      }
      x.oninput()
      b.onclick = () => {
        if (!seek) {
          if (+x.value) {
            n = x.value
            x.value = 0
          } else x.value = n || 60
          x.oninput()
          b.ariaLabel = +x.value ? 'Mute' : 'Unmute'
          return
        }
        on = !on
        b.innerHTML = i(on ? 'Pause' : 'Play')
        b.ariaLabel = on ? 'Pause' : 'Play'
        if (on) {
          if (+x.value === 180) x.value = 0
          t = setInterval(() => {
            x.value = +x.value + 1
            x.oninput()
            if (+x.value === 180) b.click()
          }, 1000)
        } else clearInterval(t)
      }
      return
    }
    if (id === 153) {
      const speeds = ['1×', '1.5×', '2×']
      n = +read('speed') || 0
      run(
        speeds[n],
        (b) => {
          n = (n + 1) % 3
          save('speed', n)
          b.textContent = speeds[n]
          pop(b)
        },
        'solid magnet',
      )
      return
    }
    if (id === 154) {
      draw(
        '<div class="frame center">' +
          btn('Show player', 'quiet') +
          '<div class="pip">' +
          image +
          tile('Maximize', 'Expand') +
          tile('X', 'Close') +
          '</div></div>',
      )
      x = $('.pip')
      $('.quiet').onclick = () => (x.hidden = false)
      all('button')[2].onclick = () => (x.hidden = true)
      $('.mini').onclick = () => x.classList.toggle('full')
      let left, top
      drag(
        $('img'),
        (dx, dy) => {
          x.style.left = clamp(left + dx, 0, 121) + 'px'
          x.style.top = clamp(top + dy, 0, 68) + 'px'
        },
        () => {
          x.style.left = x.offsetLeft > 60 ? '121px' : '0'
          x.style.top = x.offsetTop > 34 ? '68px' : '0'
        },
        () => {
          left = x.offsetLeft
          top = x.offsetTop
        },
      )
      return
    }
    const names = ['Jo', 'Kai', 'Ana']
    b = draw(stack('<div class="avatars"></div>' + btn('Join', 'quiet')))
    function refresh() {
      const arr = on ? [...names, 'You'] : names
      $('.avatars').innerHTML =
        arr.map((v, k) => '<span style="--k:' + k + '" title="' + v + '">' + v + '</span>').join('') +
        '<b>' +
        i('MousePointer2', 15) +
        ' Kai</b>'
      b.textContent = on ? 'Leave' : 'Join'
    }
    refresh()
    b.onclick = () => {
      on = !on
      refresh()
    }
  }
}
function read(name) {
  try {
    return localStorage.getItem('demo-' + name)
  } catch {
    return null
  }
}
function save(name, value) {
  try {
    localStorage.setItem('demo-' + name, value)
  } catch {}
}
let audio
async function soundReady() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') await audio.resume()
}
async function cue(id, k = 0) {
  await soundReady()
  if (!audio) return
  const start = audio.currentTime,
    length = { 137: 0.04, 138: 0.55, 139: 0.09, 140: 0.38, 141: 0.14, 142: 0.72, 144: 0.2 }[id]
  const wave = audio.createOscillator(),
    amp = audio.createGain(),
    pan = audio.createStereoPanner()
  const hz = { 137: 540 + k * 110, 138: 930, 139: 360, 140: 700, 141: 170, 142: 810, 144: 460 }[id]
  wave.type = [139, 141].includes(id) ? 'sawtooth' : 'sine'
  wave.frequency.setValueAtTime(hz, start)
  wave.frequency.exponentialRampToValueAtTime(
    id === 140 ? 58 : id === 141 ? 46 : id === 139 ? 90 : hz,
    start + length,
  )
  amp.gain.setValueAtTime(0, start)
  amp.gain.linearRampToValueAtTime(0.074, start + 0.005)
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length)
  pan.pan.value = id === 144 ? (k ? 1 : -1) : 0
  wave.connect(amp).connect(pan).connect(audio.destination)
  wave.start(start)
  wave.stop(start + length)
}
