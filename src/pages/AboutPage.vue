<script setup>
import PageHero from '../components/PageHero.vue'
import Prose from '../components/Prose.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage } from '../lib/content.js'
import { img, facts, why } from '../data/site.js'
const page = getPage('about')
useSeo({ title: page.title, description: page.desc, path: '/about', crumbs: [{ name: 'О компании', path: '/about' }] })
const fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, ' ')
</script>
<template>
  <PageHero title="О компании" :lead="page.desc" :crumbs="[{ name: 'О компании', to: '/about' }]" />
  <section class="sec">
    <div class="container about">
      <Prose :blocks="page.blocks" />
      <img :src="img('about.webp')" alt="Специалист испытательного центра «Тест Качества»" width="800" height="900" loading="lazy" />
    </div>
  </section>
  <section class="sec sec--soft">
    <div class="container">
      <div class="facts"><div v-for="f in facts" :key="f.label" class="fact"><small>{{ f.pre }}</small><b>{{ f.plain ? f.value : fmt(f.value) }}{{ f.suffix }}</b><span>{{ f.label }}</span></div></div>
      <h2 class="h2c">Почему выбирают нас</h2>
      <ul class="why"><li v-for="w in why" :key="w">{{ w }}</li></ul>
    </div>
  </section>
  <CtaBand source="page:about" />
</template>
