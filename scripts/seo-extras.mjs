// Запускается из postbuild.mjs после sitemap/robots.
//  1) на боевом домене: явно разрешает ИИ-краулеры в robots.txt и кладёт llms.txt (из scripts/llms.txt)
//  2) если заданы YANDEX_VERIFICATION / GOOGLE_VERIFICATION / BING_VERIFICATION — вставляет метатеги подтверждения в каждую страницу
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DEFAULT_SITE = 'https://lab-tk.ru'
const SITE = (process.env.VITE_SITE_URL || DEFAULT_SITE).replace(/\/$/, '')
const host = new URL(SITE).hostname.replace(/^www\./, '')
const PROD = host === new URL(DEFAULT_SITE).hostname
const dist = 'dist'

if (PROD) {
  const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'YandexAdditional', 'YandexAdditionalBot']
  const robots = join(dist, 'robots.txt')
  let r = readFileSync(robots, 'utf8')
  if (!r.includes('GPTBot')) {
    const dis = r.split('\n').filter((l) => l.startsWith('Disallow:')).join('\n')
    const block = AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /\n${dis}\n`).join('\n')
    r = r.replace(/\n(Sitemap:)/, `\n# ИИ-поиск и ассистенты: разрешены явно\n${block}\n$1`)
    writeFileSync(robots, r)
  }
  const tpl = join('scripts', 'llms.txt')
  if (existsSync(tpl)) writeFileSync(join(dist, 'llms.txt'), readFileSync(tpl, 'utf8').replaceAll('{{SITE}}', SITE))
}

const metas = [
  ['yandex-verification', process.env.YANDEX_VERIFICATION],
  ['google-site-verification', process.env.GOOGLE_VERIFICATION],
  ['msvalidate.01', process.env.BING_VERIFICATION],
].filter(([, v]) => v)
if (metas.length) {
  const tags = metas.map(([n, v]) => `<meta name="${n}" content="${String(v).replace(/"/g, '')}">`).join('')
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) { if (f !== 'assets' && f !== 'img' && f !== 'video') walk(p) }
      else if (f.endsWith('.html')) {
        const h = readFileSync(p, 'utf8')
        if (!h.includes(metas[0][0])) writeFileSync(p, h.replace('<head>', `<head>${tags}`))
      }
    }
  }
  walk(dist)
  console.log('verification meta:', metas.map(([n]) => n).join(', '))
}
console.log(`seo-extras: ${PROD ? 'AI bots allowed + llms.txt' : 'staging, skipped'}`)
