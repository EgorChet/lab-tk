import { ViteSSG } from 'vite-ssg'
import { initAnalytics } from './lib/analytics.js'
import { goToAnchor } from './lib/anchor.js'
import App from './App.vue'
import pages from './data/pages.json'
import './styles/tokens.css'
import './styles/main.css'
import './styles/ds.css'

const custom = {
  about: () => import('./pages/AboutPage.vue'),
  services: () => import('./pages/ServicesPage.vue'),
  contacts: () => import('./pages/ContactsPage.vue'),
  'licenzii-akkreditaciya': () => import('./pages/LicensesPage.vue'),
  news: () => import('./pages/NewsPage.vue'),
}
const Doc = () => import('./pages/DocPage.vue')

const routes = [{ path: '/', component: () => import('./pages/HomePage.vue') }]
for (const slug of Object.keys(pages)) {
  if (slug === 'home') continue
  routes.push(custom[slug] ? { path: `/${slug}`, component: custom[slug] } : { path: `/${slug}`, component: Doc, props: { slug } })
}
routes.push({ path: '/thanks', component: () => import('./pages/ThanksPage.vue'), meta: { noindex: true, noForm: true } })
routes.push({ path: '/:pathMatch(.*)*', component: () => import('./pages/NotFoundPage.vue'), meta: { noForm: true } })

const reveal = {
  mounted(el, binding) {
    if (typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight * 0.92) return
    el.classList.add('reveal-pending')
    if (binding.value) el.style.setProperty('--reveal-delay', `${binding.value}ms`)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
  },
  getSSRProps: () => ({}),
}

export const createApp = ViteSSG(
  App,
  {
    routes,
    base: import.meta.env.BASE_URL,
    scrollBehavior(to, from, saved) {
      if (saved) return saved
      if (to.path === from.path && !to.hash) return false // смена фильтра в адресе не прокручивает страницу
      if (to.hash) { goToAnchor(to.hash); return false }
      return { top: 0 }
    },
  },
  ({ app, router, isClient }) => {
    app.directive('reveal', reveal)
    if (isClient) initAnalytics(router)
  },
)
