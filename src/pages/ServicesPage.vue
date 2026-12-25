<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHero from '../components/PageHero.vue'
import ServiceGrid from '../components/ServiceGrid.vue'
import Prose from '../components/Prose.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage, clean } from '../lib/content.js'
import { buildIndex, findServices } from '../lib/search.js'
import { site, services, extraServices } from '../data/site.js'
const page = getPage('services')
// текст после карточек: блок «Что мы делаем?» и далее
const i = page.blocks.findIndex((b) => b.t === 'h2')
const rest = clean(page.blocks.slice(i))
useSeo({ title: 'Услуги испытательного центра', description: page.desc, path: '/services', crumbs: [{ name: 'Услуги', path: '/services' }] })

const route = useRoute()
const router = useRouter()
const all = [...services, ...extraServices]
const index = buildIndex(all, getPage)
const quick = ['Молоко', 'Мясо', 'Рыба', 'Зерно', 'Корма', 'БАД', 'Косметика', 'Сроки годности']
const q = ref('')
const input = ref(null)
const found = computed(() => findServices(index, q.value))
const notes = computed(() => Object.fromEntries(found.value.map((f) => [f.service.slug, f.note])))
const active = computed(() => q.value.trim().toLowerCase())
const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'услуга' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'услуги' : 'услуг')
const status = computed(() => (active.value ? `Найдено: ${found.value.length} ${plural(found.value.length)}` : `Всего: ${all.length} ${plural(all.length)}`))
const form = ref(null)
// на телефоне карточки ниже экрана — подводим поиск к шапке, чтобы результат был виден сразу
async function reveal() {
  await nextTick()
  const next = form.value?.nextElementSibling
  if (next && next.getBoundingClientRect().top > window.innerHeight * 0.55) {
    form.value.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
}
function pick(w) { q.value = active.value === w.toLowerCase() ? '' : w; reveal() }
function submit() { input.value?.blur(); reveal() }
function reset() { q.value = ''; input.value?.focus() }

// запрос живёт в адресе (?q=…): ссылкой можно поделиться, «Назад» возвращает к результатам
onMounted(() => { if (typeof route.query.q === 'string') q.value = route.query.q })
let timer = 0
watch(q, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (!/^\/services\/?$/.test(route.path)) return
    const { q: _, ...other } = route.query
    router.replace({ path: route.path, query: v.trim() ? { ...other, q: v.trim() } : other })
  }, 250)
})
</script>
<template>
  <PageHero title="Услуги" :lead="page.desc" :crumbs="[{ name: 'Услуги', to: '/services' }]" />
  <section class="sec sec--find">
    <div class="container">
      <h2 class="sr">Список услуг</h2>
      <form ref="form" class="find" role="search" @submit.prevent="submit">
        <label class="find__l" for="find-q">Что нужно проверить?</label>
        <div class="find__f">
          <input id="find-q" ref="input" v-model="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Продукт или показатель" @keydown.esc.prevent="q = ''" />
          <button v-if="q" type="button" class="find__x" aria-label="Очистить поиск" @click="reset"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button>
        </div>
        <div class="find__chips" role="group" aria-label="Частые запросы">
          <button v-for="w in quick" :key="w" type="button" class="chip" :aria-pressed="active === w.toLowerCase()" @click="pick(w)">{{ w }}</button>
        </div>
        <p class="find__n" role="status">{{ status }}</p>
      </form>
      <ServiceGrid v-if="found.length" :items="found.map((f) => f.service)" :notes="notes" />
      <div v-else class="find__empty">
        <h3>По запросу «{{ q.trim() }}» ничего не нашлось</h3>
        <p>Попробуйте другое слово или спросите нас: подскажем, какие испытания нужны вашей продукции.</p>
        <div class="find__act">
          <button type="button" class="btn" @click="reset">Показать все услуги</button>
          <a class="btn btn--ghost" :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
        </div>
      </div>
    </div>
  </section>
  <section class="sec sec--soft"><div class="container narrow"><Prose :blocks="rest" /></div></section>
  <CtaBand source="page:services" />
</template>
