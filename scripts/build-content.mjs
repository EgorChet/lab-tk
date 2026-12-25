// Превращает source/pages/*.md (контент, собранный из архива старого сайта) в src/data/:
//   pages/<slug>.json — текст одной страницы (браузер загружает только нужный),
//   news.json — список новостей: заголовок и начало текста,
//   search.json — строки для поиска услуги, подгружаются при первом запросе.
// Текст не переписывается: только разбор на блоки (заголовки, абзацы, списки, ссылки) и отсев служебного (хлебные крошки, формы, повторяющийся блок «Сотрудничество»).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIR = 'source/pages'
const decode = (s) => s.replace(/&amp;#(\d+);/g, '&#$1;').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&hellip;/g, '…').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/\s+/g, ' ').trim()
// только пробелы вокруг знаков и мягкие переносы из старой вёрстки — слова не меняются
const tidy = (s) => fixTypos(s.replace(/\u00ad/g, '').replace(/([^\s–—-]) +([.,;:])(?=\s|$|[А-ЯЁ])/g, '$1$2').replace(/\( +/g, '('))
// явные опечатки старого сайта; смысл и формулировки не трогаем
const TYPOS = [
  ['продукции общепива', 'продукции общепита'],
  ['III-IY', 'III–IV'], // латинская Y вместо V
  ['В2, ВЗ, В4', 'В2, В3, В4'], // буква З вместо цифры 3
  ['В6,С', 'В6, С'],
  ['№6:Технический', '№6: Технический'],
  ['Технический Регламента о', 'Технический Регламент о'],
  ['парфюмерно-косметическую продукции', 'парфюмерно-косметическую продукцию'],
  ['ИЦ «Тест Качества проводит', 'ИЦ «Тест Качества» проводит'],
  ['по разработке и осуществлении программ', 'по разработке и осуществлению программ'],
  ['генно-инженерно-модифированных', 'генно-инженерно-модифицированных'],
  ['фруктов, овощей грибов', 'фруктов, овощей, грибов'],
  ['ISO /IEC', 'ISO/IEC'],
  ['пищевых продуктов и оценка санитарно', 'пищевых продуктов и оценки санитарно'],
  ['Методы и оборудования для', 'Методы и оборудование для'],
  ['«Тест Качества» испытания продукции общепита устанавливается', '«Тест Качества» по испытанию продукции общепита устанавливается'],
]
const fixTypos = (s) => TYPOS.reduce((t, [bad, good]) => t.replaceAll(bad, good), s)
// сайт Евразийской экономической комиссии переехал: старые адреса отвечают ошибкой, страницы те же (проверено 25.12.2026)
const EEC = 'https://eec.eaeunion.org/comission/department'
const moved = (u) => u
  .replace(/^http:\/\/www\.eurasiancommission\.org\/ru\/act\/texnreg\/deptexreg\/tr\/Pages\/(\w+)\.aspx$/, `${EEC}/deptexreg/tr/$1.php`)
  .replace(/^http:\/\/www\.eurasiancommission\.org\/ru\/act\/trade\/catr\/ett\/Pages\/default\.aspx$/, `${EEC}/catr/ett/`)
const rel = (u) => moved(u).replace(/^https?:\/\/lab-tk\.ru/, '') || '/'
const front = (t, k) => { const m = t.match(new RegExp(`^- ${k}: (.*)$`, 'm')); const v = m && m[1].trim(); return v && !v.startsWith('[MISSING') ? v : '' }

// «текст (url)» → { text, href }; ссылка внутри абзаца — на последние слова перед скобкой
const LINK = /\s*\((https?:\/\/[^)\s]+|\/[^)\s]*|#[^)\s]*)\)/g
function inline(s) {
  s = tidy(decode(s))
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
    const n = Math.min(words.at(-3) === 'ТР' ? 3 : 2, words.length)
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

// ---- Структура, потерянная при архивации: списки, регламенты из старых аккордеонов, пункты «1. 2. 3.» и «— …».
const text = (b) => (b?.t === 'p' ? b.html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() : null)
const ORDER = /^Заказать испытание/
const collapse = (b) => b?.t === 'p' && b.html.match(/^<a href="#collapse-[^"]*">(.*)<\/a>$/)?.[1]
const POLICY_ROWS = ['Персональные данные', 'Правовые основания', 'Виды обработки персональных данных']
function structure(src) {
  const res = []
  let i = 0
  const pairs = (isMark) => { // «текст», «служебная строка», «текст», «служебная строка»… → пункты
    const items = []
    let j = i
    while (text(src[j]) && !isMark(text(src[j])) && text(src[j + 1]) && isMark(text(src[j + 1]))) { items.push(src[j].html.trim()); j += 2 }
    return items.length > 1 ? { items, next: j } : null
  }
  const run = (ok) => { let j = i; while (j < src.length && text(src[j]) !== null && ok(text(src[j]), j)) j++; return j }
  while (i < src.length) {
    const b = src[i]
    let r
    if (b.t !== 'p') { res.push(b); i++; continue }
    if ((r = pairs((x) => ORDER.test(x)))) { res.push({ t: 'ul', items: r.items }); i = r.next; continue }
    if ((r = pairs((x) => /^\d\d$/.test(x)))) { res.push({ t: 'ol', items: r.items }); i = r.next; continue }
    if (collapse(b)) { // старый аккордеон: ссылка-заголовок + текст
      const regs = [], laws = [], codes = []
      while (collapse(src[i]) && src[i + 1]?.t === 'p' && !collapse(src[i + 1])) {
        const name = collapse(src[i]), body = src[i + 1].html
        if (/^[\d ,]+$/.test(text(src[i + 1]).slice(0, 60))) codes.push({ t: 'more', title: name, html: body })
        else if (body.startsWith(name)) laws.push(body)
        else regs.push({ name, html: body })
        i += 2
      }
      if (collapse(src[i])) { res.push({ t: 'p', html: collapse(src[i]) }); i++ }
      if (regs.length) res.push({ t: 'regs', items: regs })
      if (laws.length) res.push({ t: 'ul', items: laws })
      res.push(...codes)
      continue
    }
    if (b.html.includes('\t') || /^Цель обработки\s/.test(text(b))) { // таблица «цель — данные — основания» из политики
      const rows = [{ name: 'Цель обработки', items: [b.html.replace(/^Цель обработки\s+/, '')] }]
      for (i++; src[i]?.t === 'p'; i++) POLICY_ROWS.includes(text(src[i])) ? rows.push({ name: text(src[i]), items: [] }) : rows.at(-1).items.push(src[i].html)
      res.push({ t: 'dl', items: rows })
      continue
    }
    let j = run((x) => /^— /.test(x))
    if (j - i > 1) { res.push({ t: 'ul', items: src.slice(i, j).map((x) => x.html.replace(/^— /, '')) }); i = j; continue }
    j = run((x) => /;$/.test(x))
    if (j - i > 1) { if (text(src[j]) && /[.]$/.test(text(src[j])) && text(src[j]).length < 160) j++; res.push({ t: 'ul', items: src.slice(i, j).map((x) => x.html) }); i = j; continue }
    if (/^1\. /.test(text(b))) { // нумерованные шаги; пояснения между ними — вложенным списком
      const items = []
      let k = i, n = 1
      for (;;) {
        const it = { html: src[k].html.replace(/^\d+\. /, ''), sub: [] }
        let q = k + 1
        while (q < k + 4 && text(src[q]) && !text(src[q]).startsWith(`${n + 1}. `)) it.sub.push(src[q++].html)
        const more = text(src[q])?.startsWith(`${n + 1}. `)
        if (!more) it.sub = []
        items.push(it.html + (it.sub.length ? `<ul>${it.sub.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''))
        if (!more) { k++; break }
        k = q; n++
      }
      if (items.length > 1) { res.push({ t: 'ol', items }); i = k; continue }
    }
    res.push(b)
    i++
  }
  return res.map(numbered)
}
// «1. … 2. … 3. …» в маркированном списке — это нумерованный список (иначе и точка, и цифра)
const numbered = (b) => (b.t === 'ul' && b.items.length > 1 && b.items.every((x, n) => x.startsWith(`${n + 1}. `)) ? { t: 'ol', items: b.items.map((x) => x.replace(/^\d+\. /, '')) } : b)
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
function finish(p) {
  const used = {}
  const blocks = structure(p.blocks)
  for (const b of blocks) if (b.t === 'h2') { // якоря для оглавления
    let id = [...b.text.toLowerCase()].map((c) => TR[c] ?? (/[a-z0-9]/.test(c) ? c : '-')).join('').replace(/-+/g, '-').slice(0, 48).replace(/^-|-$/g, '')
    if (/^\d/.test(id)) id = 'p-' + id
    used[id] = (used[id] || 0) + 1
    b.id = used[id] > 1 ? `${id}-${used[id]}` : id
  }
  // под разделом «Стоимость …» — кнопка к форме (на старом сайте там была форма)
  const c = blocks.findIndex((b) => b.t === 'h2' && /^Стоимость/.test(b.text))
  if (c >= 0) { let e = c + 1; while (e < blocks.length && blocks[e].t !== 'h2') e++; blocks.splice(e, 0, { t: 'cta' }) }
  p.blocks = blocks
}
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
    if ((m = L.match(/^## (.*)/))) { flush(); const h = fixTypos(decode(m[1])); skip = DROP_H2.test(h); if (!skip && h) blocks.push({ t: 'h2', text: h }); continue }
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
    slug, h1, title: front(t, 'title').replace(/^ИЦ ООО «Тест Качества»\s*-\s*/, '').replace(/\s*-\s*ИЦ ООО «Тест Качества»$/, '').replace(/\s*-\s*[^-]*$/, (s) => (/Тест Качества/.test(s) ? '' : s)) || h1,
    desc: fixTypos(front(t, 'meta_description') || ''), date: out_date[slug] || '', blocks,
  }
}
// страницы, появившиеся на живом сайте после архивной копии (мошенники, политика конфиденциальности)
if (existsSync('scripts/extra-pages.json')) Object.assign(out, JSON.parse(readFileSync('scripts/extra-pages.json', 'utf8')))
for (const p of Object.values(out)) finish(p)
// одинаковое описание у нескольких страниц: остаётся у раздела, остальным — первый абзац их собственного текста
const byDesc = Object.groupBy(Object.values(out), (p) => p.desc)
for (const g of Object.values(byDesc)) if (g.length > 1 && g[0].desc) {
  g.sort((a, b) => a.slug.length - b.slug.length || a.slug.localeCompare(b.slug))
  for (const p of g.slice(1)) { const own = p.blocks.map(text).find((x) => x && x.length > 40); if (own) { p.desc = own; p.ownDesc = true } }
}
// ---- Файлы для сайта
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const cut = (t) => (t.length > 220 ? t.slice(0, 220).replace(/[\s,.;:–—-]+\S*$/, '') + '…' : t)
const write = (file, data) => writeFileSync(`src/data/${file}`, JSON.stringify(data, null, 1) + '\n')
rmSync('src/data/pages', { recursive: true, force: true })
mkdirSync('src/data/pages', { recursive: true })
for (const [slug, p] of Object.entries(out)) write(`pages/${slug}.json`, p)

write('news.json', ['beware-scammers', 'news1', 'news2', 'news3'].map((slug) => ({ slug, title: out[slug].h1, text: cut(plain(out[slug].blocks.find((b) => b.t === 'p')?.html || '')) })))

// Поиск: строки из описания услуги. Общие абзацы («стоимость индивидуально», «оставьте заявку») об услуге не говорят.
const lineOf = (html) => plain(html.replace(/<\/?(ul|li)>/g, ' '))
const lines = (b) => (b.t === 'h2' || b.t === 'h3' ? [b.text] : b.html ? [plain(b.html)] : (b.items || []).map((it) => lineOf(typeof it === 'string' ? it : `${it.name || ''} ${it.html || ''}`)))
const useful = (t) => t.length > 2 && !/^Стоимость|^Оставьте заявку/.test(t)
// товары из «Области аккредитации»: раздел → услуги, в описании которых сам список не повторён
const SECTIONS = { 'ispitaniya-produkcii': ['Раздел №1', 'Раздел №2'], 'issledovanie-pischevih-produktov': ['Раздел №1'], 'ekspertiza-kormov-kombikormov-kormovih-dobavok': ['Раздел №3'] }
const area = out['licenzii-akkreditaciya'].blocks
const accredited = (slug) => (SECTIONS[slug] || []).flatMap((name) => area[area.findIndex((x) => x.t === 'p' && x.html.startsWith(name)) + 1]?.items || []).map((t) => plain(t).replace(/;$/, ''))
// общий перечень показателей со страницы «Услуги» («Как мы работаем?») — к «Испытаниям продукции»
const sv = out.services.blocks
const indicators = sv.slice(sv.findIndex((b) => b.t === 'h2' && /работаем/.test(b.text))).find((b) => b.t === 'ul').items.map((t) => plain(t).replace(/;$/, ''))
const SERVICES = [...readFileSync('src/data/site.js', 'utf8').matchAll(/\{ slug: '([^']+)', name:/g)].map((m) => m[1])
write('search.json', Object.fromEntries(SERVICES.map((slug) => [slug, out[slug].blocks.flatMap(lines).concat(accredited(slug), slug === 'ispitaniya-produkcii' ? indicators : []).filter(useful)])))
console.log('pages:', Object.keys(out).length, 'blocks:', Object.values(out).reduce((n, p) => n + p.blocks.length, 0), 'services in search:', SERVICES.length)
