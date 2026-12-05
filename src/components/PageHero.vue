<script setup>
import { useRoute } from 'vue-router'
defineProps({ title: String, lead: String, crumbs: { type: Array, default: () => [] } })
</script>

<template>
  <section class="ph">
    <div class="container">
      <nav v-if="crumbs.length" class="ph__crumbs" aria-label="Хлебные крошки">
        <router-link to="/">Главная</router-link>
        <template v-for="c in crumbs" :key="c.to"><span aria-hidden="true">/</span><router-link :to="c.to">{{ c.name }}</router-link></template>
      </nav>
      <h1>{{ title }}</h1>
      <p v-if="lead" class="ph__lead">{{ lead }}</p>
    </div>
  </section>
</template>
