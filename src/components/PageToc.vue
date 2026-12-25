<script setup>
// Оглавление длинной страницы: на телефоне — раскрывающийся список, на широком экране — колонка рядом с текстом.
defineProps({ items: { type: Array, required: true }, side: { type: Boolean, default: false } })
const pick = (e) => e.currentTarget.closest('details')?.removeAttribute('open')
</script>

<template>
  <nav v-if="side" class="toc toc--side" aria-label="Содержание страницы">
    <b>На этой странице</b>
    <router-link v-for="t in items" :key="t.id" :to="{ hash: `#${t.id}` }">{{ t.text }}</router-link>
  </nav>
  <details v-else class="toc toc--top">
    <summary>На этой странице</summary>
    <nav aria-label="Содержание страницы">
      <router-link v-for="t in items" :key="t.id" :to="{ hash: `#${t.id}` }" @click="pick">{{ t.text }}</router-link>
    </nav>
  </details>
</template>
