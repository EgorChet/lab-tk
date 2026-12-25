<script setup>
import PageHero from '../components/PageHero.vue'
import { useSeo } from '../composables/useSeo.js'
useSeo({ title: 'Страница не найдена', description: 'Такой страницы нет.', path: '/404', noindex: true })
</script>
<template>
  <PageHero title="Страница не найдена" lead="Возможно, адрес изменился. Начните с главной или выберите услугу." />
  <section class="sec"><div class="container hero__cta"><router-link class="btn" to="/">На главную</router-link><router-link class="btn btn--ghost" to="/services/">Все услуги</router-link></div></section>
</template>
