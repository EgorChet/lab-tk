// Контраст пар «текст / фон» из токенов (WCAG 2.2 AA). Браузер не нужен: node scripts/contrast.mjs
// Дополняет ds-audit.mjs: тот проверяет то, что реально нарисовано, этот — сами значения в tokens.css.
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
const token = (name) => {
  const v = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1]
  if (!v) throw new Error(`нет токена --${name} со значением #rrggbb`)
  return v
}
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

// [цвет, фоны, минимум]: 4.5 — текст, 3 — рамки полей, фокус и значки
const pairs = [
  ['c-text', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-text-muted', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-text-subtle', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-heading', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-brand-ink', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-danger', ['c-bg', 'c-bg-alt'], 4.5],
  ['c-on-brand', ['c-brand-strong', 'c-brand-strong-hover'], 4.5],
  ['c-inv-text', ['c-inv-bg', 'c-inv-bg-alt'], 4.5],
  ['c-inv-muted', ['c-inv-bg', 'c-inv-bg-alt'], 4.5],
  ['c-focus', ['c-bg', 'c-bg-alt', 'c-inv-bg', 'c-inv-bg-alt'], 3],
  ['c-field', ['c-bg'], 3],
]
let bad = 0
for (const [fg, bgs, min] of pairs) for (const bg of bgs) {
  const r = ratio(token(fg), token(bg))
  if (r < min) bad++
  console.log(`${r < min ? 'МАЛО' : 'ok  '} ${r.toFixed(2)} (нужно ${min})  --${fg} на --${bg}`)
}
console.log(bad ? `Не проходят: ${bad}` : 'Все пары проходят')
process.exit(bad ? 1 : 0)
