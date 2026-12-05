<script setup>
import PageHero from '../components/PageHero.vue'
import CtaBand from '../components/CtaBand.vue'
import Prose from '../components/Prose.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage, plain } from '../lib/content.js'
import { img, site } from '../data/site.js'
const page = getPage('licenzii-akkreditaciya')
const b = page.blocks
const head = b.slice(1, 3)
const intro = b[4]
const regs = []
for (let i = 5; i < 23; i += 2) regs.push({ code: plain(b[i].html), text: b[i + 1].html })
const codes = b[24].html
const rest = b.slice(29)
const links = b.slice(27, 29)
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
      <p class="lead" v-html="intro.html" />
      <div class="regs"><div v-for="r in regs" :key="r.code" class="reg"><b>{{ r.code }}</b><span>{{ r.text }}</span></div></div>
      <details class="codes"><summary>Коды ТН ВЭД ЕАЭС</summary><p>{{ plain(codes) }}</p></details>
    </div>
  </section>
  <section class="sec">
    <div class="container narrow">
      <h2>Разделы аккредитации</h2>
      <p class="reglinks"><template v-for="(l, i) in links" :key="i"><span v-html="l.html" /> </template></p>
      <Prose :blocks="rest" />
    </div>
  </section>
  <CtaBand source="page:licenses" />
</template>
