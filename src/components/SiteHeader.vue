<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { site, services, extraServices, img } from '../data/site.js'
import { useOrderLink } from '../composables/useOrderLink.js'

const route = useRoute()
const order = useOrderLink()
const open = ref(false)
const burger = ref(null)
const dropOff = ref(false) // Escape прячет выпадающий список услуг, пока фокус или курсор не вернутся
watch(() => route.fullPath, () => (open.value = false))
// пока меню открыто, страница под ним не листается и недоступна с клавиатуры
watch(open, (v) => {
  if (typeof document === 'undefined') return
  document.documentElement.style.overflow = v ? 'hidden' : '' // только у html: с overflow на body шапка перестаёт быть липкой и меню уезжает за экран
  document.querySelectorAll('.skip, #main, .ft, .sticky-bar').forEach((el) => { el.inert = v })
}, { flush: 'sync' })
async function close(focus) {
  if (!open.value) return
  open.value = false
  if (focus) { await nextTick(); burger.value?.focus() }
}
const onKey = (e) => { if (e.key === 'Escape') close(true) }
let wide
const onWide = (e) => { if (e.matches) close() }
onMounted(() => {
  document.addEventListener('keydown', onKey)
  wide = window.matchMedia('(min-width: 1040px)')
  wide.addEventListener('change', onWide)
})
onBeforeUnmount(() => { document.removeEventListener('keydown', onKey); wide?.removeEventListener('change', onWide) })
const nav = [
  { to: '/about/', label: 'О компании' },
  { to: '/licenzii-akkreditaciya/', label: 'Лицензии и аккредитация' },
  { to: '/news/', label: 'Новости' },
  { to: '/contacts/', label: 'Контакты' },
]
</script>

<template>
  <header class="hd" :class="{ 'is-open': open }">
    <div class="container hd__in">
      <router-link to="/" class="hd__logo" aria-label="Тест Качества — на главную"><img :src="img('logo.webp')" alt="Тест Качества — независимый испытательный центр" width="154" height="59" /></router-link>
      <nav class="hd__nav" aria-label="Основное меню">
        <div class="hd__drop" :class="{ 'is-off': dropOff }" @keydown.esc="dropOff = true" @mouseenter="dropOff = false" @focusin="dropOff = $event.target.classList.contains('hd__link') ? false : dropOff" @click="dropOff = true">
          <router-link to="/services/" class="hd__link">Услуги <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" /></svg></router-link>
          <div class="hd__menu">
            <router-link v-for="s in services" :key="s.slug" :to="`/${s.slug}/`">{{ s.name }}</router-link>
            <router-link v-for="s in extraServices" :key="s.slug" :to="`/${s.slug}/`">{{ s.name }}</router-link>
          </div>
        </div>
        <router-link v-for="n in nav" :key="n.to" :to="n.to" class="hd__link">{{ n.label }}</router-link>
      </nav>
      <div class="hd__cta">
        <a class="hd__phone" :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
        <router-link class="btn btn--sm js-primary-cta" :to="order">Заказать исследование</router-link>
      </div>
      <button ref="burger" class="hd__burger" type="button" :aria-expanded="open" aria-controls="menu" :aria-label="open ? 'Закрыть меню' : 'Меню'" @click="open = !open"><i /><i /><i /></button>
    </div>
    <nav v-show="open" id="menu" class="hd__panel" aria-label="Меню сайта" @click="$event.target.closest('a') && close()">
      <router-link to="/services/" class="hd__p-h">Услуги</router-link>
      <router-link v-for="s in services" :key="s.slug" :to="`/${s.slug}/`" class="hd__p-s">{{ s.name }}</router-link>
      <router-link v-for="s in extraServices" :key="s.slug" :to="`/${s.slug}/`" class="hd__p-s">{{ s.name }}</router-link>
      <router-link v-for="n in nav" :key="n.to" :to="n.to" class="hd__p-h">{{ n.label }}</router-link>
      <div class="hd__p-act">
        <a class="hd__phone hd__phone--m" :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
        <router-link class="btn" :to="order">Заказать исследование</router-link>
      </div>
    </nav>
  </header>
</template>
