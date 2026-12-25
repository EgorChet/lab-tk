<script setup>
import { useRouter } from 'vue-router'
import RegList from './RegList.vue'
import { plain } from '../lib/content.js'
import { useOrderLink } from '../composables/useOrderLink.js'
defineProps({ blocks: { type: Array, required: true } })
const router = useRouter()
const order = useOrderLink()
const base = import.meta.env.BASE_URL
// относительные ссылки из архивного контента → с учётом base; внешние — в новой вкладке
const fix = (h) => h.replace(/href="\/(?!\/)/g, `href="${base}`).replace(/<a href="http/g, '<a target="_blank" rel="noopener" href="http')
// короткая строка с двоеточием («Метро:», «Раздел №1:») — подпись к тексту под ней
const isLabel = (h) => { const t = plain(h); return t.length < 40 && t.endsWith(':') && !/^\d/.test(t) }
function onClick(e) {
  const a = e.target.closest?.('a')
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
  const href = a.getAttribute('href') || ''
  if (href.startsWith(base) && !a.target) { e.preventDefault(); router.push('/' + href.slice(base.length)) }
}
</script>

<template>
  <div class="prose" @click="onClick">
    <template v-for="(b, i) in blocks" :key="i">
      <h2 v-if="b.t === 'h2'" :id="b.id">{{ b.text }}</h2>
      <h3 v-else-if="b.t === 'h3'">{{ b.text }}</h3>
      <p v-else-if="b.t === 'p'" :class="{ prose__label: isLabel(b.html) }" v-html="fix(b.html)" />
      <ul v-else-if="b.t === 'ul'"><li v-for="(it, j) in b.items" :key="j" v-html="fix(it)" /></ul>
      <ol v-else-if="b.t === 'ol'"><li v-for="(it, j) in b.items" :key="j" v-html="fix(it)" /></ol>
      <RegList v-else-if="b.t === 'regs'" :items="b.items" />
      <details v-else-if="b.t === 'more'" class="codes"><summary>{{ b.title }}</summary><p v-html="fix(b.html)" /></details>
      <dl v-else-if="b.t === 'dl'" class="prose__dl">
        <div v-for="r in b.items" :key="r.name"><dt>{{ r.name }}</dt><dd v-for="(it, j) in r.items" :key="j" v-html="fix(it)" /></div>
      </dl>
      <p v-else-if="b.t === 'cta'" class="prose__cta"><router-link class="btn js-primary-cta" :to="order">Узнать стоимость</router-link></p>
    </template>
  </div>
</template>
