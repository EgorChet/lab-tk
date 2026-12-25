<script setup>
// Технические регламенты: номер и название (на старом сайте — аккордеон из одной строки)
defineProps({ items: { type: Array, required: true } })
</script>
<template>
  <dl class="regs"><div v-for="r in items" :key="r.name" class="reg"><dt>{{ r.name }}</dt><dd v-html="r.html" /></div></dl>
</template>
