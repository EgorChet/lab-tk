<script setup>
import PageHero from '../components/PageHero.vue'
import CtaBand from '../components/CtaBand.vue'
import Prose from '../components/Prose.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage } from '../lib/content.js'
import { site } from '../data/site.js'
const page = getPage('contacts')
const i = page.blocks.findIndex((b) => b.t === 'h3')
const how = page.blocks.slice(i)
useSeo({ title: page.title, description: page.desc, path: '/contacts', crumbs: [{ name: 'Контакты', path: '/contacts' }] })
</script>
<template>
  <PageHero title="Контакты" :crumbs="[{ name: 'Контакты', to: '/contacts' }]" />
  <section class="sec">
    <div class="container cgrid">
      <div class="ccard">
        <h2>{{ site.legalName }}</h2>
        <dl>
          <dt>Адрес</dt><dd><a :href="site.mapUrl" target="_blank" rel="noopener">{{ site.addressLine }}</a><br />Центральный вход БЦ Косино</dd>
          <dt>Телефон</dt><dd><a :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a></dd>
          <dt>Email</dt><dd><a :href="`mailto:${site.email}`">{{ site.email }}</a></dd>
          <dt>Время работы</dt><dd>{{ site.hours }}</dd>
          <dt>Приём образцов</dt><dd>{{ site.samplesHours }}</dd>
        </dl>
      </div>
      <div class="ccard"><Prose :blocks="how" /></div>
    </div>
  </section>
  <CtaBand source="page:contacts" />
</template>
