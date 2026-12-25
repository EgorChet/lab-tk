<script setup>
import PageHero from '../components/PageHero.vue'
import CtaBand from '../components/CtaBand.vue'
import Prose from '../components/Prose.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage } from '../lib/content.js'
import { img, site } from '../data/site.js'
const page = getPage('licenzii-akkreditaciya')
// разделы страницы — по заголовкам, а не по номерам блоков
const part = (name) => {
  const i = page.blocks.findIndex((b) => b.t === 'h2' && b.text === name)
  const n = page.blocks.findIndex((b, k) => k > i && b.t === 'h2')
  return page.blocks.slice(i + 1, n < 0 ? undefined : n)
}
const head = part('Лицензии')
const area = part('Область аккредитации')
const rest = part('Разделы аккредитации')
useSeo({ title: page.title, description: page.desc, path: '/licenzii-akkreditaciya', image: 'license-pathogen.webp', crumbs: [{ name: 'Лицензии и аккредитация', path: '/licenzii-akkreditaciya' }] })
</script>
<template>
  <PageHero title="Лицензии и аккредитация" :lead="`${site.accreditation}. ${site.registry}.`" :crumbs="[{ name: 'Лицензии и аккредитация', to: '/licenzii-akkreditaciya' }]" />
  <section class="sec">
    <div class="container lic">
      <div><h2>Лицензии</h2><Prose :blocks="head" /></div>
      <a :href="img('license-pathogen.webp')" target="_blank" rel="noopener" class="lic__doc"><img :src="img('license-pathogen.webp')" alt="Лицензия на деятельность, связанную с использованием возбудителей инфекционных заболеваний" width="1000" height="1413" loading="lazy" /></a>
    </div>
  </section>
  <section class="sec sec--soft">
    <div class="container">
      <h2>Область аккредитации</h2>
      <Prose :blocks="area" />
    </div>
  </section>
  <section class="sec">
    <div class="container narrow">
      <h2>Разделы аккредитации</h2>
      <Prose :blocks="rest" />
    </div>
  </section>
  <CtaBand source="page:licenses" />
</template>
