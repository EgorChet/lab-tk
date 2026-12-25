// Слой аналитики. Яндекс Метрика подключается ТОЛЬКО если задан VITE_YM_ID —
// без него ничего не загружается и не отправляется (в dev цели пишутся в консоль).
// Названия целей перечислены в README (раздел «Цели Метрики»).
const YM_ID = Number(import.meta.env.VITE_YM_ID) || 0

export const goal = (name, params) => {
  if (typeof window === 'undefined') return
  if (YM_ID && typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name, { ...params, ...(() => { const a = attribution(); return a.utm_campaign ? { utm_campaign: a.utm_campaign } : {} })() })
  else if (import.meta.env.DEV) console.info('[goal]', name, params || '')
}

export const track = goal

function loadMetrika() {
  window.ym =
    window.ym ||
    function () {
      ;(window.ym.a = window.ym.a || []).push(arguments)
    }
  window.ym.l = Date.now()
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://mc.yandex.ru/metrika/tag.js'
  document.head.appendChild(s)
  window.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false, defer: true })
}

// Клики по контактам → цели (работает на любых ссылках сайта).
const CLICK_GOALS = [
  [/^tel:/i, 'phone_click'],
  [/wa\.me|whatsapp\.com/i, 'whatsapp_click'],
  [/t\.me\//i, 'telegram_click'],
  [/vk\.com/i, 'vk_click'],
  [/^mailto:/i, 'email_click'],
  [/yandex\.ru\/maps/i, 'maps_click'],
]

// ---- Источник визита: utm_* / yclid / реферер. Хранится только в sessionStorage вкладки,
// попадает в заявку (чтобы менеджер видел «Директ / кампания / ключ») и в параметры целей.
const ATTR_KEY = 'attr_v1'
const CLICK_IDS = ['yclid', 'ymclid', 'gclid']
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']

function detectOrganic(ref) {
  if (!ref) return { source: 'direct', medium: 'none' }
  let host = ''
  try { host = new URL(ref).hostname.replace(/^www\./, '') } catch { return { source: 'direct', medium: 'none' } }
  if (host === location.hostname.replace(/^www\./, '')) return null
  if (/(^|\.)(ya|yandex)\./.test(host)) return { source: 'yandex', medium: 'organic' }
  if (/google\./.test(host)) return { source: 'google', medium: 'organic' }
  if (/bing\.com|duckduckgo|mail\.ru|rambler/.test(host)) return { source: host, medium: 'organic' }
  if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot|alice|yandex\.ru\/alice/.test(host)) return { source: host, medium: 'ai' }
  return { source: host, medium: 'referral' }
}

export function captureAttribution() {
  if (typeof window === 'undefined') return
  try {
    const q = new URLSearchParams(location.search)
    const tagged = UTM.some((k) => q.get(k)) || CLICK_IDS.some((k) => q.get(k))
    if (tagged) {
      const a = { landing: location.pathname }
      for (const k of [...UTM, ...CLICK_IDS]) if (q.get(k)) a[k] = q.get(k).slice(0, 120)
      if (!a.utm_source && a.yclid) { a.utm_source = 'yandex'; a.utm_medium = a.utm_medium || 'cpc' } // автометка Директа
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(a))
    } else if (!sessionStorage.getItem(ATTR_KEY)) {
      const o = detectOrganic(document.referrer)
      if (o) sessionStorage.setItem(ATTR_KEY, JSON.stringify({ landing: location.pathname, utm_source: o.source, utm_medium: o.medium }))
    }
  } catch { /* storage недоступен — не критично */ }
}

export function attribution() {
  try { return JSON.parse(sessionStorage.getItem(ATTR_KEY) || '{}') } catch { return {} }
}

/** Источник визита словами — для менеджера, который читает заявку. Прямой заход не подписываем: сообщать нечего. */
export function attributionLine() {
  const a = attribution()
  if (!a.utm_source || a.utm_source === 'direct') return ''
  const name = { yandex: 'Яндекс', google: 'Google' }[a.utm_source] || a.utm_source
  const how = { organic: `поиск ${name}`, referral: `сайт ${name}`, ai: `ИИ-помощник ${name}`, cpc: `реклама, ${name}` }[a.utm_medium] || [name, a.utm_medium].filter(Boolean).join(', ')
  return [how, a.utm_campaign && `кампания «${a.utm_campaign}»`, a.utm_content && `объявление «${a.utm_content}»`, a.utm_term && `запрос «${a.utm_term}»`].filter(Boolean).join(', ')
}

export function initAnalytics(router) {
  captureAttribution()
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest?.('a[href]')
      if (!a) return
      const href = a.getAttribute('href') || ''
      for (const [re, name] of CLICK_GOALS) if (re.test(href)) return goal(name, { href })
    },
    { capture: true },
  )
  if (!YM_ID) return
  const start = () => {
    loadMetrika()
    // вся навигация — SPA, поэтому каждый переход после первой загрузки отправляем как просмотр
    router.afterEach((to, from) => {
      if (!from.matched.length || from.fullPath === to.fullPath) return // первый заход уже учтён начальным hit
      // даём странице обновить title, потом шлём просмотр
      setTimeout(() => typeof window.ym === 'function' && window.ym(YM_ID, 'hit', location.origin + to.fullPath, { title: document.title }), 200)
    })
    window.ym(YM_ID, 'hit', location.href)
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
