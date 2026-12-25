import { plain } from './content.js'

// Поиск услуги по словам клиента: «молоко» находит и «молочной», и «молока» — сравниваем начало слов.
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е')
const words = (s) => norm(s).replace(/[а-я]+о-(?=\s)/g, ' ').split(/[^a-zа-я0-9]+/).filter(Boolean)
const stem = (w) => (w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2)))
const stems = (w) => [...new Set([stem(w), ...(w.length === 4 ? [w.slice(0, 3)] : [])])]
// короткие слова — строже: «вода» — это «воды», но не «водоснабжение», «кофе» — не «кофеин»
const has = (list, w) => stems(w).some((s) => list.some((x) => x.startsWith(s) && (w.length > 4 || x.length <= w.length + (w.length < 4 ? 2 : 1))))

const lines = (b) => (b.t === 'h2' || b.t === 'h3' ? [b.text] : b.html ? [plain(b.html)] : (b.items || []).flatMap((it) => (typeof it === 'string' ? [plain(it)] : [plain(it.html || '')])))
// общие абзацы («стоимость индивидуально», «оставьте заявку») и длинные рассуждения ничего не говорят об услуге
const useful = (t) => t.length > 2 && !/^Стоимость|^Оставьте заявку/.test(t)

// товары из «Области аккредитации»: раздел → услуги, в описании которых сам список не повторён
const SECTIONS = { 'ispitaniya-produkcii': ['Раздел №1', 'Раздел №2'], 'issledovanie-pischevih-produktov': ['Раздел №1'], 'ekspertiza-kormov-kombikormov-kormovih-dobavok': ['Раздел №3'] }
function accredited(slug, getPage) {
  const b = getPage('licenzii-akkreditaciya').blocks
  return (SECTIONS[slug] || []).flatMap((name) => b[b.findIndex((x) => x.t === 'p' && x.html.startsWith(name)) + 1]?.items || []).map((t) => plain(t).replace(/;$/, ''))
}

export function buildIndex(services, getPage) {
  return services.map((s) => {
    const body = (getPage(s.slug)?.blocks || []).flatMap(lines).concat(accredited(s.slug, getPage)).filter(useful)
    return { s, name: words(s.name), text: words(s.text), body: body.map((t) => ({ t, w: words(t) })) }
  })
}

const short = (t, q) => {
  if (t.length <= 110) return t
  const at = Math.max(0, norm(t).indexOf(stems(q[0]).at(-1)))
  const from = at < 60 ? 0 : t.lastIndexOf(' ', at - 40) + 1
  return (from ? '…' : '') + t.slice(from, from + 110).replace(/\s+\S*$/, '') + '…'
}

/** → [{ service, note }]: сначала совпадения в названии, затем в подписи и в описании услуги */
export function findServices(index, query) {
  const q = words(query)
  if (!q.length) return index.map((x) => ({ service: x.s, note: '' }))
  return index
    .map((x, i) => {
      if (q.every((w) => has(x.name, w))) return { service: x.s, note: '', rank: 0, i }
      if (q.every((w) => has([...x.name, ...x.text], w))) return { service: x.s, note: '', rank: 1, i }
      const hit = x.body.find((l) => q.every((w) => has(l.w, w)))
      return hit ? { service: x.s, note: short(hit.t, q), rank: 2, i } : null
    })
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
}
