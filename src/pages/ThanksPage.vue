<script setup>
import PageHero from '../components/PageHero.vue'
import { useSeo } from '../composables/useSeo.js'
import { site } from '../data/site.js'
useSeo({ title: 'Заявка отправлена', description: 'Спасибо, мы свяжемся с вами.', path: '/thanks', noindex: true })
</script>
<template>
  <PageHero title="Спасибо, заявка принята" :lead="`Мы свяжемся с вами в рабочее время (${site.hours}). Если вопрос срочный — позвоните: ${site.phone.label}.`" />
  <section class="sec"><div class="container"><router-link class="btn" to="/">На главную</router-link></div></section>
</template>
