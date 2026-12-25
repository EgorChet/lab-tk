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

// Секции ниже экрана рисуются лениво — это ускоряет первую загрузку, но их высота до отрисовки приблизительная.
// С первым действием посетителя рисуем всё, чтобы прокрутка не прыгала, а «Назад» возвращал точно туда же.
const renderAll = () => document.documentElement.classList.add('render-all')

export const createApp = ViteSSG(
  App,
  {
    routes,
    base: import.meta.env.BASE_URL,
    scrollBehavior(to, from, saved) {
      if (saved) { renderAll(); return { ...saved, behavior: 'instant' } }
      if (!from.matched.length && !to.hash) return false // первая загрузка: посетитель мог уже начать листать
      // та же страница: ссылка (логотип, «Услуги») ведёт наверх, а запись фильтра в адрес ничего не двигает
      if (to.path === from.path && !to.hash) return to.fullPath !== from.fullPath && window.history.state?.replaced ? false : { top: 0 }
      if (to.hash) { goToAnchor(to.hash); return false }
      return { top: 0, behavior: 'instant' } // без плавной прокрутки: новая страница не должна «проезжать» снизу вверх
    },
  },
  ({ app, router, isClient }) => {
    app.directive('reveal', reveal)
    if (!isClient) return
    initAnalytics(router)
    for (const ev of ['scroll', 'pointerdown', 'touchstart', 'keydown']) window.addEventListener(ev, renderAll, { once: true, passive: true })
    // новая страница: фокус — в начало содержимого, чтобы Tab и скринридер не оставались в меню
    router.afterEach((to, from, failure) => {
      if (failure || !from.matched.length || to.path === from.path || to.hash) return
      requestAnimationFrame(() => focusTarget(document.getElementById('main')))
    })
  },
  { hydration: true }, // оживляем готовую разметку, а не рисуем страницу второй раз
)
