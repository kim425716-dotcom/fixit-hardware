import './style.css'

document.documentElement.classList.add('js')

// Sticky header: shadow once the page scrolls, and a mobile menu toggle.
const header = document.querySelector('.site-header')
const navToggle = document.querySelector('.nav-toggle')
const nav = document.getElementById('site-nav')

const setHeaderState = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 8)
}

setHeaderState()
window.addEventListener('scroll', setHeaderState, { passive: true })

const closeMenu = () => {
  header?.classList.remove('is-open')
  navToggle?.setAttribute('aria-expanded', 'false')
}

navToggle?.addEventListener('click', () => {
  const open = header?.classList.toggle('is-open')
  navToggle.setAttribute('aria-expanded', String(Boolean(open)))
})

nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu))

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu()
})

// Gentle reveal as sections come into view.
const revealItems = document.querySelectorAll('.reveal')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealItems.forEach((item) => item.classList.add('is-in'))
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      })
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )

  revealItems.forEach((item) => observer.observe(item))
}

// Quote form: build a WhatsApp message on this device and open the chat.
const quoteForm = document.getElementById('quote-form')
const quoteStatus = document.getElementById('quote-status')
const whatsappNumber = '254723679455'

quoteForm?.addEventListener('submit', (event) => {
  event.preventDefault()

  const formData = new FormData(quoteForm)
  const name = String(formData.get('name') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const interest = String(formData.get('interest') ?? '').trim()
  const message = String(formData.get('message') ?? '').trim()

  if (!name || !message) {
    quoteStatus.textContent = 'Please add your name and a few details.'
    quoteStatus.style.color = '#ad171e'
    return
  }

  const lines = [
    `Hello Fixit, my name is ${name}.`,
    interest ? `I'm interested in: ${interest}.` : '',
    phone ? `My phone number is ${phone}.` : '',
    message,
  ].filter(Boolean)

  const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`
  window.open(url, '_blank', 'noopener')

  quoteStatus.style.color = ''
  quoteStatus.textContent = 'Opening WhatsApp with your message ready to send.'
})

// Footer year.
const year = document.getElementById('year')
if (year) year.textContent = String(new Date().getFullYear())
