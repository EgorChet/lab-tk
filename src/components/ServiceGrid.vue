<script setup>
import { services, img } from '../data/site.js'
// note: { slug: 'строка из описания, где нашёлся запрос' } — показывается вместо подписи карточки
defineProps({ items: { type: Array, default: () => services }, notes: { type: Object, default: () => ({}) } })
</script>
<template>
  <div class="sgrid">
    <router-link v-for="(s, i) in items" :key="s.slug" :to="`/${s.slug}/`" class="scard" v-reveal="(i % 3) * 60">
      <img :src="img(s.img)" :srcset="`${img(s.img.replace('.webp', '-400.webp'))} 400w, ${img(s.img)} ${s.imgW || 600}w`" sizes="(max-width:599px) 112px, (max-width:1211px) 46vw, 382px" :alt="s.name" width="600" height="400" loading="lazy" />
      <div class="scard__b"><h3>{{ s.name }}</h3><p>{{ notes[s.slug] || s.text }}</p><span class="scard__more">Подробнее →</span></div>
    </router-link>
  </div>
</template>
