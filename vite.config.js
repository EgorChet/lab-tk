import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs'

process.env.APP_BUILD_ID ||= process.env.GITHUB_SHA?.slice(0, 12) || String(Date.now())
const buildId = process.env.APP_BUILD_ID

// Адреса страниц сохраняем такими же, как на старом сайте (/<slug>/) — чтобы не потерять позиции в поиске при переезде.
const routes = ['/', '/thanks/', '/404', ...readdirSync('src/data/pages').map((f) => f.replace(/\.json$/, '')).filter((s) => s !== 'home').map((s) => `/${s}/`)]

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  define: { __APP_BUILD_ID__: JSON.stringify(buildId) },
  plugins: [
    vue(),
    {
      name: 'app-build-version',
      closeBundle() {
        mkdirSync('dist', { recursive: true })
        writeFileSync('dist/version.json', JSON.stringify({ build: buildId }) + '\n')
      },
    },
  ],
  ssgOptions: { script: 'async', formatting: 'minify', dirStyle: 'nested', crittersOptions: false, includedRoutes: () => routes },
})
