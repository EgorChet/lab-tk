<script setup>
import LeadForm from './LeadForm.vue'
import { site, departments, doc } from '../data/site.js'
defineProps({ service: { type: String, default: '' }, source: { type: String, default: 'site' } })
</script>

<template>
  <section id="zakaz" class="cta">
    <div class="container cta__grid">
      <div class="cta__info">
        <h2>Заказать исследование</h2>
        <p class="cta__lead">В ИЦ ООО «Тест Качества» работают квалифицированные специалисты, имеющие высшее образование и более чем 20-летний опыт работы в данной сфере, который позволяет комплексно подходить к решению самых сложных вопросов при оценке результатов.</p>
        <h3>В состав ИЦ входят</h3>
        <ul class="cta__dep"><li v-for="d in departments" :key="d" :class="{ sub: /^Отдел/.test(d) }">{{ d }}</li></ul>
        <a class="cta__doc" :href="doc('zayavka-na-ispytaniya.doc')" download>Скачать бланк заявки на проведение испытаний</a>
        <p class="cta__contact"><a :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a> · <a :href="`mailto:${site.email}`">{{ site.email }}</a><br />{{ site.hours }}</p>
      </div>
      <div class="cta__form"><LeadForm :service="service" :source="source" /></div>
    </div>
  </section>
</template>
