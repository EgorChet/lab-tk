<script setup>
import { useRouter } from 'vue-router'
defineProps({ blocks: { type: Array, required: true } })
const router = useRouter()
const base = import.meta.env.BASE_URL
// относительные ссылки из архивного контента → с учётом base
const fix = (h) => h.replace(/href="\/(?!\/)/g, `href="${base}`)
function onClick(e) {
  const a = e.target.closest?.('a')
  if (!a) return
  const href = a.getAttribute('href') || ''
  if (href.startsWith(base) && !a.target) { e.preventDefault(); router.push('/' + href.slice(base.length)) }
}
</script>

<template>
  <div class="prose" @click="onClick">
    <template v-for="(b, i) in blocks" :key="i">
      <h2 v-if="b.t === 'h2'">{{ b.text }}</h2>
      <h3 v-else-if="b.t === 'h3'">{{ b.text }}</h3>
      <p v-else-if="b.t === 'p'" v-html="fix(b.html)" />
      <ul v-else-if="b.t === 'ul'"><li v-for="(it, j) in b.items" :key="j" v-html="fix(it)" /></ul>
    </template>
  </div>
</template>
