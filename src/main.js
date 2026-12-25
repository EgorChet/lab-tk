import { h } from 'vue'
import { ViteSSG } from 'vite-ssg'
import { initAnalytics } from './lib/analytics.js'
import { goToAnchor, focusTarget } from './lib/anchor.js'
import App from './App.vue'
import './styles/tokens.css'
import './styles/main.css'
import './styles/ds.css'

// страницы со своей вёрсткой сами подключают свой текст
const custom = {
  about: () => import('./pages/AboutPage.vue'),
  services: () => import('./pages/ServicesPage.vue'),
  contacts: () => import('./pages/ContactsPage.vue'),
  'licenzii-akkreditaciya': () => import('./pages/LicensesPage.vue'),
  news: () => import('./pages/NewsPage.vue'),
}
// остальные — общий шаблон DocPage; текст грузится вместе с ним и только для открытой страницы
const texts = import.meta.glob(['./data/pages/*.json', '!./data/pages/{home,about,services,contacts,licenzii-akkreditaciya,news}.json'], { import: 'default' })
const docPage = (load) => async () => {
  const [{ default: Doc }, page] = await Promise.all([import('./pages/DocPage.vue'), load()])
  return { render: () => h(Doc, { page }) }
}

// Адреса — со слэшем на конце, как в canonical и на GitHub Pages: без него сервер отвечает лишним редиректом.
const routes = [
  { path: '/', component: () => import('./pages/HomePage.vue') },
  ...Object.entries(custom).map(([slug, component]) => ({ path: `/${slug}/`, component })),
  ...Object.entries(texts).map(([file, load]) => ({ path: `/${file.match(/([^/]+)\.json$/)[1]}/`, component: docPage(load) })),
  { path: '/thanks/', component: () => import('./pages/ThanksPage.vue'), meta: { noindex: true, noForm: true } },
  { path: '/:pathMatch(.*)*', component: () => import('./pages/NotFoundPage.vue'), meta: { noForm: true } },
]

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
      if (saved) { // «Назад»: рисуем все секции сразу, иначе их высота ещё не известна и страница встаёт не туда
        document.documentElement.classList.add('render-all')
        return saved
      }
      if (to.path === from.path && !to.hash) return false // смена фильтра в адресе не прокручивает страницу
      if (to.hash) { goToAnchor(to.hash); return false }
      return { top: 0 }
    },
  },
  ({ app, router, isClient }) => {
    app.directive('reveal', reveal)
    if (!isClient) return
    initAnalytics(router)
    // новая страница: фокус — в начало содержимого, чтобы Tab и скринридер не оставались в меню
    router.afterEach((to, from, failure) => {
      if (failure || !from.matched.length || to.path === from.path || to.hash) return
      requestAnimationFrame(() => focusTarget(document.getElementById('main')))
    })
  },
)
