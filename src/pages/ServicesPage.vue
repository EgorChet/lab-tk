<script setup>
import PageHero from '../components/PageHero.vue'
import ServiceGrid from '../components/ServiceGrid.vue'
import Prose from '../components/Prose.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage, clean } from '../lib/content.js'
const page = getPage('services')
// текст после карточек: блок «Что мы делаем?» и далее
const i = page.blocks.findIndex((b) => b.t === 'h2')
const rest = clean(page.blocks.slice(i))
useSeo({ title: 'Услуги испытательного центра', description: page.desc, path: '/services', crumbs: [{ name: 'Услуги', path: '/services' }] })
</script>
<template>
  <PageHero title="Услуги" :lead="page.desc" :crumbs="[{ name: 'Услуги', to: '/services' }]" />
  <section class="sec"><div class="container"><ServiceGrid /></div></section>
  <section class="sec sec--soft"><div class="container narrow"><Prose :blocks="rest" /></div></section>
  <CtaBand source="page:services" />
</template>
