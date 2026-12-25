<script setup>
import { computed } from 'vue'
import PageHero from '../components/PageHero.vue'
import Prose from '../components/Prose.vue'
import PageToc from '../components/PageToc.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { getPage, clean, plain } from '../lib/content.js'
import { services, extraServices, img } from '../data/site.js'

const props = defineProps({ slug: { type: String, required: true } })
const page = computed(() => getPage(props.slug))
const svc = computed(() => [...services, ...extraServices].find((s) => s.slug === props.slug))
const isNews = computed(() => /^news\d|^beware-scammers$/.test(props.slug))
const blocks = computed(() => clean(page.value.blocks))
const crumbs = computed(() => (isNews.value ? [{ name: 'Новости', to: '/news' }] : svc.value ? [{ name: 'Услуги', to: '/services' }] : []))
const lead = computed(() => (isNews.value || page.value.ownDesc ? '' : page.value.desc))
// оглавление — только там, где страница действительно длинная
const toc = computed(() => { const h = blocks.value.filter((b) => b.t === 'h2'); return h.length >= 4 ? h : [] })
const others = computed(() => services.filter((s) => s.slug !== props.slug).slice(0, 4))

useSeo({
  title: page.value.title,
  description: page.value.desc || plain(blocks.value.find((b) => b.t === 'p')?.html || ''),
  path: `/${props.slug}`,
  image: svc.value?.img || 'og-cover.webp',
  crumbs: [...crumbs.value.map((c) => ({ name: c.name, path: c.to })), { name: page.value.h1, path: `/${props.slug}` }],
  type: isNews.value ? 'article' : 'website',
  ld: svc.value ? [{ '@context': 'https://schema.org', '@type': 'Service', name: page.value.h1, provider: { '@id': `${import.meta.env.VITE_SITE_URL || 'https://lab-tk.ru'}/#org` }, areaServed: 'RU', audience: { '@type': 'BusinessAudience', name: 'Юридические лица и ИП' } }] : [],
})
</script>

<template>
  <PageHero :title="page.h1" :lead="lead" :crumbs="crumbs" />
  <section class="sec">
    <div class="container doc">
      <PageToc v-if="toc.length" :items="toc" />
      <article><Prose :blocks="blocks" /></article>
      <aside v-if="svc || toc.length" class="doc__side">
        <img v-if="svc?.img" :src="img(svc.img)" :alt="svc.name" width="600" height="400" loading="lazy" />
        <div class="doc__stick">
          <PageToc v-if="toc.length" side :items="toc" />
          <template v-if="svc">
            <h3>Другие услуги</h3>
            <router-link v-for="s in others" :key="s.slug" :to="`/${s.slug}`">{{ s.name }}</router-link>
            <router-link to="/services">Все услуги →</router-link>
          </template>
        </div>
      </aside>
    </div>
  </section>
  <CtaBand :service="svc?.name || ''" :source="`page:${slug}`" />
</template>
