// Поиск услуги по словам клиента: «молоко» находит и «молочной», и «молока» — сравниваем начало слов.
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е')
const words = (s) => norm(s).replace(/[а-я]+о-(?=\s)/g, ' ').split(/[^a-zа-я0-9]+/).filter(Boolean)
const STOP = new Set(['на', 'из', 'по', 'от', 'до', 'не', 'для', 'или', 'под', 'при', 'где', 'как', 'что', 'мне', 'нам', 'это'])
// слова, которые подходят к любой услуге: если рядом есть продукт или показатель, ищем по нему («анализ зерна» → «зерна»)
const COMMON = /^(провер|анализ|испыт|исслед|качеств|безопасн|контрол|лаборатор|протокол|деклар|сертиф|регистрац|экспертиз|тест|продукц|продукт|услуг|заказ|сдать|сдел|нуж|надо|хоч|цен[аыу]?$|стои|скольк|срочн|москв)/
/** Значимые слова запроса: без предлогов, одиночных букв и общих слов, иначе «а» или «анализ» находят почти всё. */
export const queryWords = (s) => {
  const all = words(s).filter((w) => w.length > 1 && !STOP.has(w))
  const own = all.filter((w) => !COMMON.test(w))
  return own.length ? own : all
}

const stem = (w) => (w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2)))
const stems = (w) => [...new Set([stem(w), ...(w.length === 4 ? [w.slice(0, 3)] : [])])]
// короткие слова — строже, только падежные окончания: «вода» — это «воды», но не «водоснабжение», «сыр» — не «сырьё»
const ENDING = /^(а|я|у|ю|ы|и|е|о|ь|ой|ей|ом|ем|ов|ев|ам|ям|ах|ях|ами|ями)?$/
// разные слова с одинаковым началом: «специи» — не «специалисты» и не «специфика»
const LOOKALIKE = /^(специ(ал|ф)|консерва?нт|аналог|химич)/
// совпадают буквы, но не смысл: документ «МУК 4.2…» — не мука, «юридические лица» — не лица, «лечебно-столовые» — не столовая
const NOISE = /МУК\s*[\d.–-]+|юридическ\S+ лиц\S*|лечебно-столов\S*/g
const ADJ = /(ый|ий|ой|ая|яя|ое|ее|ые|ие|ого|его|ых|их)$/
// то же слово в составе другого
const FORMS = { сок: 'соков', сока: 'соков', соки: 'соков', яйцо: 'яйцепродукт', яйца: 'яйцепродукт', яиц: 'яйцепродукт', мука: 'мукомольн', муки: 'мукомольн' }
const like = (x, w, s) => x.startsWith(s) && (w.length > 4 || ENDING.test(x.slice(s.length))) && (!LOOKALIKE.test(x) || LOOKALIKE.test(w))
const has = (list, w) => stems(w).some((s) => list.some((x) => like(x, w, s))) || (FORMS[w] && list.some((x) => x.startsWith(FORMS[w])))

/** texts — src/data/search.json: { slug: [строки описания] }; пока файл не загружен, ищем по названиям и подписям */
export function buildIndex(services, texts = {}) {
  return services.map((s) => ({ s, name: words(s.name), text: words(s.text), body: (texts[s.slug] || []).map((t) => ({ t, w: words(t.replace(NOISE, ' ')) })) }))
}

const short = (t, q) => {
  if (t.length <= 110) return t
  const forms = q.flatMap((w) => [FORMS[w], ...stems(w)]).filter(Boolean)
  const at = Math.max(0, norm(t).search(new RegExp(`(^|[^а-яa-z0-9])(${forms.join('|')})`)))
  const from = at < 60 ? 0 : t.lastIndexOf(' ', at - 40) + 1
  return (from ? '…' : '') + t.slice(from, from + 110).replace(/\s+\S*$/, '') + '…'
}

const match = (index, q) =>
  index
    .map((x, i) => {
      if (q.every((w) => has(x.name, w))) return { service: x.s, note: '', rank: 0, i }
      if (q.every((w) => has([...x.name, ...x.text], w))) return { service: x.s, note: '', rank: 1, i }
      const hit = x.body.find((l) => q.every((w) => has(l.w, w)))
      return hit ? { service: x.s, note: short(hit.t, q), rank: 2, i } : null
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank || a.i - b.i)

/** → { list: [{ service, note }], partial }: сначала совпадения в названии, затем в подписи и в описании услуги.
 *  partial — слово, по которому нашлось, если всего запроса целиком нет ни в одной услуге («корм для собак» → «корм»). */
export function findServices(index, query) {
  const q = queryWords(query)
  if (!q.length) return { list: index.map((x) => ({ service: x.s, note: '' })), partial: '' }
  const list = match(index, q)
  if (list.length || q.length === 1) return { list, partial: '' }
  // целиком не нашлось — берём слово, которое точнее называет продукт: не прилагательное и самое редкое
  const best = q.map((w) => ({ w, list: match(index, [w]) })).filter((x) => x.list.length).sort((a, b) => ADJ.test(a.w) - ADJ.test(b.w) || a.list.length - b.list.length)[0]
  return best ? { list: best.list, partial: best.w } : { list: [], partial: '' }
}
