// Превращает source/pages/*.md (контент, собранный из архива старого сайта) в src/data/pages.json.
// Текст не переписывается: только разбор на блоки (заголовки, абзацы, списки, ссылки) и отсев служебного (хлебные крошки, формы, повторяющийся блок «Сотрудничество»).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIR = 'source/pages'
const decode = (s) => s.replace(/&amp;#(\d+);/g, '&#$1;').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&hellip;/g, '…').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/\s+/g, ' ').trim()
const rel = (u) => u.replace(/^https?:\/\/lab-tk\.ru/, '') || '/'
const front = (t, k) => { const m = t.match(new RegExp(`^- ${k}: (.*)$`, 'm')); const v = m && m[1].trim(); return v && !v.startsWith('[MISSING') ? v : '' }

// «текст (url)» → { text, href }; ссылка внутри абзаца — на последние слова перед скобкой
const LINK = /\s*\((https?:\/\/[^)\s]+|\/[^)\s]*|#[^)\s]*)\)/g
function inline(s) {
  s = decode(s)
  const links = []
  let m
  while ((m = LINK.exec(s))) links.push({ at: m.index, len: m[0].length, href: rel(m[1]) })
  if (!links.length) return { html: esc(s) }
  let out = '', pos = 0
  for (const l of links) {
    const before = s.slice(pos, l.at)
    const isEnd = l.at + l.len >= s.length
    if (isEnd && pos === 0) { out += `<a href="${l.href}">${esc(before)}</a>`; pos = l.at + l.len; continue }
    const words = before.split(' ')
    const n = Math.min(2, words.length)
    out += esc(words.slice(0, -n).join(' ') + (words.length > n ? ' ' : '')) + `<a href="${l.href}">${esc(words.slice(-n).join(' '))}</a>`
    pos = l.at + l.len
  }
  out += esc(s.slice(pos))
  return { html: out }
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const DROP_H2 = /^(Сотрудничество с нами|Заказать исследование|Почему выбирают нас\?|Наши партнеры)$/
const out = {}
const out_date = {}
for (const f of readdirSync(DIR).filter((f) => f.endsWith('.md'))) {
  const slug = f.replace(/\.md$/, '')
  const t = readFileSync(join(DIR, f), 'utf8')
  const a = t.indexOf('## Visible text'), b = t.indexOf('\n## Forms')
  const lines = t.slice(t.indexOf('\n', a), b < 0 ? undefined : b).split('\n').map((l) => l.replace(/\s+$/, ''))
  const blocks = []
  let skip = false, h1 = '', list = null, seenH1 = false
  const flush = () => { if (list && list.length) blocks.push({ t: 'ul', items: list }); list = null }
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i]
    if (!L.trim() || /^(-|###|--&gt;|-->|\*)$/.test(L.trim())) continue
    let m
    if ((m = L.match(/^# (.+)/))) { if (!seenH1) { h1 = decode(m[1]); seenH1 = true } ; continue }
    if (!seenH1) continue
    if ((m = L.match(/^## (.*)/))) { flush(); const h = decode(m[1]); skip = DROP_H2.test(h); if (!skip && h) blocks.push({ t: 'h2', text: h }); continue }
    if (skip) continue
    if ((m = L.match(/^### (.*)/))) { flush(); const h = decode(m[1]); if (h) blocks.push({ t: 'h3', text: h }); continue }
    if (/^- (Главная|Услуги|Новости|О компании|Контакты)?\s*(\(https?:\/\/lab-tk\.ru\/?\))?\s*$/.test(L) || /^- [^\n]{0,60}$/.test(L) && /^- (Главная|Услуги)/.test(L)) continue // хлебные крошки
    if (/^- Главная /.test(L)) continue
    if ((m = L.match(/^- (.*)$/))) {
      let txt = m[1].trim()
      if (!txt) { let j = i + 1; while (j < lines.length && !lines[j].trim()) j++; txt = lines[j] ? lines[j].trim() : ''; i = j }
      txt = txt.replace(/^•\s*/, '')
      if (!txt) continue
      ;(list ||= []).push(inline(txt).html)
      continue
    }
    flush()
    if (/^\(https?:\/\/[^)]+\.(doc|docx|pdf)\)$/i.test(L.trim())) continue // ссылка на бланк заявки — в общем блоке
    if (/^(Заявка на проведение испытаний|Заказать исследование|Имя|Телефон|Email|Сообщение|Оставить заявку|Даю согласие)/.test(L.trim())) continue
    if (/^(0|более|с|г\.|работаем|надежно и эффективно|апробированных методик|исследований проведено|аккредитация на|%|пищевой продукции)$/.test(L.trim())) continue // счётчики (значения — в src/data/site.js)
    const p = inline(L.trim()).html.replace(/<a href="#elementor[^"]*">([^<]*)<\/a>/g, '$1')
    if (p && !/^(<a[^>]*><\/a>)$/.test(p)) blocks.push({ t: 'p', html: p })
  }
  flush()
  // хлебные крошки (список в начале страницы) — не контент
  if (blocks[0] && blocks[0].t === 'ul' && (blocks[0].items.length <= 2 || blocks[0].items.some((x) => x === h1 || /href="\/news\/"/.test(x)))) {
    const crumb = blocks.shift()
    const d = crumb.items.map((x) => x.match(/Posted on (\d\d\.\d\d\.\d{4})/)).find(Boolean)
    if (d) out_date[slug] = d[1]
  }
  out[slug] = {
    slug, h1, title: front(t, 'title').replace(/\s*-\s*ИЦ ООО «Тест Качества»$/, '').replace(/\s*-\s*[^-]*$/, (s) => (/Тест Качества/.test(s) ? '' : s)) || h1,
    desc: front(t, 'meta_description') || '', date: out_date[slug] || '', blocks,
  }
}
// страницы, появившиеся на живом сайте после архивной копии (мошенники, политика конфиденциальности)
import { existsSync } from 'node:fs'
if (existsSync('scripts/extra-pages.json')) Object.assign(out, JSON.parse(readFileSync('scripts/extra-pages.json', 'utf8')))
writeFileSync('src/data/pages.json', JSON.stringify(out, null, 1))
console.log('pages:', Object.keys(out).length, 'blocks:', Object.values(out).reduce((n, p) => n + p.blocks.length, 0))
