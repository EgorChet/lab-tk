import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readFileSync } from 'node:fs'

const pages = JSON.parse(readFileSync('src/data/pages.json', 'utf8'))
// Адреса страниц сохраняем такими же, как на старом сайте (/<slug>/) — чтобы не потерять позиции в поиске при переезде.
const routes = ['/', '/thanks', '/404', ...Object.keys(pages).filter((s) => s !== 'home').map((s) => `/${s}`)]

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [vue()],
  ssgOptions: { script: 'async', formatting: 'minify', dirStyle: 'nested', crittersOptions: false, includedRoutes: () => routes },
})
