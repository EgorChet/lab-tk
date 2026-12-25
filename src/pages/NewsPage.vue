<script setup>
import PageHero from '../components/PageHero.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage, plain } from '../lib/content.js'
const page = getPage('news')
const cut = (t) => (t.length > 220 ? t.slice(0, 220).replace(/[\s,.;:–—-]+\S*$/, '') + '…' : t)
const items = ['beware-scammers', 'news1', 'news2', 'news3'].map((slug) => {
  const p = getPage(slug)
  const first = p.blocks.find((b) => b.t === 'p')
  return { slug, title: p.h1, text: cut(plain(first?.html || '')) }
})
useSeo({ title: 'Новости', description: page.desc, path: '/news', crumbs: [{ name: 'Новости', path: '/news' }] })
</script>
<template>
  <PageHero title="Новости" :crumbs="[{ name: 'Новости', to: '/news' }]" />
  <section class="sec">
    <div class="container ngrid ngrid--2">
      <router-link v-for="n in items" :key="n.slug" :to="`/${n.slug}`" class="ncard"><h3>{{ n.title }}</h3><p>{{ n.text }}</p><span class="scard__more">Читать →</span></router-link>
    </div>
  </section>
  <CtaBand source="page:news" />
</template>
