<script setup>
import PageHero from '../components/PageHero.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import page from '../data/pages/news.json'
import items from '../data/news.json'
useSeo({ title: 'Новости', description: page.desc, path: '/news', crumbs: [{ name: 'Новости', path: '/news' }] })
</script>
<template>
  <PageHero title="Новости" :crumbs="[{ name: 'Новости', to: '/news/' }]" />
  <section class="sec">
    <h2 class="sr">Список новостей</h2>
    <div class="container ngrid ngrid--2">
      <router-link v-for="n in items" :key="n.slug" :to="`/${n.slug}/`" class="ncard"><h3>{{ n.title }}</h3><p>{{ n.text }}</p><span class="scard__more">Читать →</span></router-link>
    </div>
  </section>
  <CtaBand source="page:news" />
</template>
