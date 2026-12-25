<script setup>
import { computed } from 'vue'
import PageHero from '../components/PageHero.vue'
import Prose from '../components/Prose.vue'
import PageToc from '../components/PageToc.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import { clean, plain } from '../lib/content.js'
import { services, extraServices, img } from '../data/site.js'

const props = defineProps({ page: { type: Object, required: true } })
const { slug } = props.page
const svc = computed(() => [...services, ...extraServices].find((s) => s.slug === slug))
const isNews = computed(() => /^news\d|^beware-scammers$/.test(slug))
const blocks = computed(() => clean(props.page.blocks))
const crumbs = computed(() => (isNews.value ? [{ name: 'Новости', to: '/news/' }] : svc.value ? [{ name: 'Услуги', to: '/services/' }] : []))
const lead = computed(() => (isNews.value || props.page.ownDesc ? '' : props.page.desc))
// оглавление — только там, где страница действительно длинная
const toc = computed(() => { const h = blocks.value.filter((b) => b.t === 'h2'); return h.length >= 4 ? h : [] })
const others = computed(() => services.filter((s) => s.slug !== slug).slice(0, 4))

useSeo({
  title: props.page.title,
  description: props.page.desc || plain(blocks.value.find((b) => b.t === 'p')?.html || ''),
  path: `/${slug}`,
  image: svc.value?.img || 'og-cover.webp',
  crumbs: [...crumbs.value.map((c) => ({ name: c.name, path: c.to })), { name: props.page.h1, path: `/${slug}` }],
  type: isNews.value ? 'article' : 'website',
  ld: svc.value ? [{ '@context': 'https://schema.org', '@type': 'Service', name: props.page.h1, provider: { '@id': `${import.meta.env.VITE_SITE_URL || 'https://lab-tk.ru'}/#org` }, areaServed: 'RU', audience: { '@type': 'BusinessAudience', name: 'Юридические лица и ИП' } }] : [],
})
</script>

<template>
  <PageHero :title="page.h1" :lead="lead" :crumbs="crumbs" />
  <section class="sec">
    <div class="container doc">
      <PageToc v-if="toc.length" :items="toc" />
      <article><Prose :blocks="blocks" /></article>
      <aside v-if="svc || toc.length" class="doc__side">
        <img v-if="svc?.img" :src="img(svc.img)" :srcset="`${img(svc.img.replace('.webp', '-400.webp'))} 400w, ${img(svc.img)} ${svc.imgW || 600}w`" sizes="(max-width:599px) 100vw, (max-width:959px) 50vw, 300px" :alt="svc.name" width="600" height="400" loading="lazy" />
        <div class="doc__stick">
          <PageToc v-if="toc.length" side :items="toc" />
          <template v-if="svc">
            <h3>Другие услуги</h3>
            <router-link v-for="s in others" :key="s.slug" :to="`/${s.slug}/`">{{ s.name }}</router-link>
            <router-link to="/services/">Все услуги →</router-link>
          </template>
        </div>
      </aside>
    </div>
  </section>
  <CtaBand :service="svc?.name || ''" :source="`page:${slug}`" />
</template>
