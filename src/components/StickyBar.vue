<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { site } from '../data/site.js'
import { useOrderLink } from '../composables/useOrderLink.js'

// Мобильная панель «Позвонить / Оставить заявку». Уходит, когда на экране уже есть кнопка заявки, форма или подвал.
const route = useRoute()
const order = useOrderLink()
const hidden = ref(true)
const HIDE_NEAR = 'main .js-primary-cta, main .cta, .ft'
const visible = new Set()
let io = null, timer = 0
function observe() {
  io?.disconnect()
  visible.clear()
  if (typeof IntersectionObserver === 'undefined') return
  io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)
    hidden.value = visible.size > 0
  })
  document.querySelectorAll(HIDE_NEAR).forEach((el) => io.observe(el))
}
const later = () => { clearTimeout(timer); timer = setTimeout(observe, 350) }
watch(() => route.path, () => { hidden.value = true; later() })
onMounted(later)
onBeforeUnmount(() => { clearTimeout(timer); io?.disconnect() })
</script>

<template>
  <div class="sticky-bar" :class="{ 'is-hidden': hidden || route.meta.noForm }">
    <a class="btn btn--ghost" :href="`tel:${site.phone.href}`">Позвонить</a>
    <router-link class="btn" :to="order">Оставить заявку</router-link>
  </div>
</template>
