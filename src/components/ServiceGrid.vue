<script setup>
import { services, img } from '../data/site.js'
defineProps({ limit: { type: Number, default: 0 } })
</script>
<template>
  <div class="sgrid">
    <router-link v-for="(s, i) in limit ? services.slice(0, limit) : services" :key="s.slug" :to="`/${s.slug}`" class="scard" v-reveal="(i % 3) * 60">
      <img :src="img(s.img)" :alt="s.name" width="600" height="400" loading="lazy" />
      <div class="scard__b"><h3>{{ s.name }}</h3><p>{{ s.text }}</p><span class="scard__more">Подробнее →</span></div>
    </router-link>
  </div>
</template>
