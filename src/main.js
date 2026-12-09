import './style.css'

const WHATSAPP_NUMBER = '254723679455'
const ROUTE_ORDER = {
  'index.html': 0,
  'stock.html': 1,
  'irrigation.html': 2,
  'services.html': 3,
  'about.html': 4,
  'contact.html': 5,
}

const pageCache = new Map()
let revealObserver = null
let activeNavId = 0

document.documentElement.classList.add('js')

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function normalizeRoute(pathname) {
  if (pathname.endsWith('/')) return 'index.html'
  const file = pathname.split('/').pop() || 'index.html'
  return file.endsWith('.html') ? file : `${file}.html`
}

/** Sticky header shadow on scroll and accessible mobile menu toggle. */
function initHeader() {
  const header = document.querySelector('.site-header')
  const navToggle = document.querySelector('.nav-toggle')
  const nav = document.getElementById('site-nav')
  if (!header) return () => {}

  const setScrolled = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8)
  }

  const setMenuOpen = (open) => {
    header.classList.toggle('is-open', open)
    navToggle?.setAttribute('aria-expanded', String(open))
  }

  setScrolled()
  window.addEventListener('scroll', setScrolled, { passive: true })

  navToggle?.addEventListener('click', () => {
    setMenuOpen(!header.classList.contains('is-open'))
  })

  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false))
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenuOpen(false)
  })

  document.addEventListener('click', (event) => {
    if (header.classList.contains('is-open') && !header.contains(event.target)) {
      setMenuOpen(false)
    }
  })

  return () => setMenuOpen(false)
}

/** Reveal `.reveal` elements once as they enter the viewport. */
function initReveal() {
  revealObserver?.disconnect()
  revealObserver = null

  const items = document.querySelectorAll('.reveal')
  if (!items.length) return

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-in'))
    return
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        revealObserver?.unobserve(entry.target)
      })
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )

  items.forEach((item) => revealObserver.observe(item))
}

/** Build a pre-filled WhatsApp quote link from the contact form. */
function initQuoteForm() {
  const form = document.getElementById('quote-form')
  if (!form) return

  const status = document.getElementById('quote-status')

  const setStatus = (message, isError = false) => {
    if (!status) return
    status.classList.toggle('is-error', isError)
    status.textContent = message
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const formData = new FormData(form)
    const name = String(formData.get('name') ?? '').trim()
    const phone = String(formData.get('phone') ?? '').trim()
    const interest = String(formData.get('interest') ?? '').trim()
    const message = String(formData.get('message') ?? '').trim()

    if (!name || !message) {
      setStatus('Please add your name and a few details.', true)
      const missingField = !name
        ? form.elements.namedItem('name')
        : form.elements.namedItem('message')
      if (missingField instanceof HTMLElement) missingField.focus()
      return
    }

    const lines = [
      `Hello Fixit, my name is ${name}.`,
      interest ? `I'm interested in: ${interest}.` : '',
      phone ? `My phone number is ${phone}.` : '',
      message,
    ].filter(Boolean)

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
    const popup = window.open(url, '_blank', 'noopener,noreferrer')
    if (!popup) {
      window.location.assign(url)
    }

    setStatus('Opening WhatsApp with your message ready to send.')
  })
}

/** Keep the footer copyright year current. */
function initFooterYear() {
  const year = document.getElementById('year')
  if (year) year.textContent = String(new Date().getFullYear())
}

function getInternalPageUrl(link) {
  if (!link || link.target === '_blank' || link.hasAttribute('download')) return null
  const href = link.getAttribute('href')
  if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) {
    return null
  }

  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin) return null
  if (!url.pathname.endsWith('/') && !url.pathname.endsWith('.html')) return null
  return url
}

function fetchPageHtml(urlString) {
  if (!pageCache.has(urlString)) {
    const request = fetch(urlString, { headers: { Accept: 'text/html' } }).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.text()
    })
    pageCache.set(urlString, request)
    request.catch(() => pageCache.delete(urlString))
  }
  return pageCache.get(urlString)
}

function updateActiveNavLinks(pathname) {
  const activeRoute = normalizeRoute(pathname)
  document.querySelectorAll('.site-nav a, .footer__nav a').forEach((link) => {
    const linkRoute = normalizeRoute(new URL(link.href, window.location.href).pathname)
    if (linkRoute === activeRoute) {
      link.setAttribute('aria-current', 'page')
    } else {
      link.removeAttribute('aria-current')
    }
  })
}

function getNavigationDirection(fromPath, toPath) {
  const fromIdx = ROUTE_ORDER[normalizeRoute(fromPath)] ?? 0
  const toIdx = ROUTE_ORDER[normalizeRoute(toPath)] ?? 0
  return toIdx < fromIdx ? 'back' : 'forward'
}

/** Smoothly flip `<main>` between pages while keeping the header steady. */
function initPageTransitions(closeMenu) {
  let currentPath = window.location.pathname

  const waitForLeave = (main, dir) => {
    if (prefersReducedMotion()) return Promise.resolve()
    return new Promise((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }
      main.dataset.navDir = dir
      main.classList.remove('is-page-entering')
      main.classList.add('is-page-leaving')
      main.addEventListener('animationend', done, { once: true })
      window.setTimeout(done, 200)
    })
  }

  const navigateTo = async (url, { push = true } = {}) => {
    const main = document.getElementById('main')
    if (!main) {
      window.location.assign(url.href)
      return
    }

    const navId = ++activeNavId
    const dir = getNavigationDirection(currentPath, url.pathname)
    const cleanUrl = `${url.origin}${url.pathname}`

    closeMenu()

    try {
      const [html] = await Promise.all([fetchPageHtml(cleanUrl), waitForLeave(main, dir)])
      if (navId !== activeNavId) return

      const doc = new DOMParser().parseFromString(html, 'text/html')
      const nextMain = doc.getElementById('main')
      if (!nextMain) {
        window.location.assign(url.href)
        return
      }

      document.title = doc.title
      const nextDesc = doc.querySelector('meta[name="description"]')?.getAttribute('content')
      if (nextDesc) {
        document.querySelector('meta[name="description"]')?.setAttribute('content', nextDesc)
      }

      const nextHeaderWa = doc.querySelector('.header__actions a[href*="wa.me"]')
      const currentHeaderWa = document.querySelector('.header__actions a[href*="wa.me"]')
      if (nextHeaderWa && currentHeaderWa) {
        currentHeaderWa.setAttribute('href', nextHeaderWa.getAttribute('href') ?? '')
      }

      main.innerHTML = nextMain.innerHTML
      main.tabIndex = -1
      currentPath = url.pathname

      if (push) {
        history.pushState(null, '', url.href)
      }

      updateActiveNavLinks(url.pathname)

      if (url.hash) {
        const target = document.getElementById(url.hash.slice(1))
        if (target) {
          target.scrollIntoView({ behavior: 'auto' })
        } else {
          window.scrollTo(0, 0)
        }
      } else {
        window.scrollTo(0, 0)
      }

      initReveal()
      initQuoteForm()

      if (!prefersReducedMotion()) {
        main.dataset.navDir = dir
        main.classList.remove('is-page-leaving')
        void main.offsetWidth
        main.classList.add('is-page-entering')
        main.addEventListener(
          'animationend',
          () => main.classList.remove('is-page-entering'),
          { once: true },
        )
      } else {
        main.classList.remove('is-page-leaving', 'is-page-entering')
      }
    } catch {
      if (navId === activeNavId) {
        window.location.assign(url.href)
      }
    }
  }

  document.addEventListener('pointerenter', (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const url = getInternalPageUrl(target.closest('a'))
    if (url && normalizeRoute(url.pathname) !== normalizeRoute(currentPath)) {
      fetchPageHtml(`${url.origin}${url.pathname}`).catch(() => {})
    }
  }, true)

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    const target = event.target
    if (!(target instanceof Element)) return
    const url = getInternalPageUrl(target.closest('a'))
    if (!url) return

    if (normalizeRoute(url.pathname) === normalizeRoute(currentPath)) {
      closeMenu()
      if (!url.hash) {
        event.preventDefault()
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      }
      return
    }

    event.preventDefault()
    navigateTo(url, { push: true })
  })

  window.addEventListener('popstate', () => {
    const nextUrl = new URL(window.location.href)
    if (normalizeRoute(nextUrl.pathname) === normalizeRoute(currentPath)) return
    navigateTo(nextUrl, { push: false })
  })
}

const closeMenu = initHeader()
initReveal()
initQuoteForm()
initFooterYear()
initPageTransitions(closeMenu)
