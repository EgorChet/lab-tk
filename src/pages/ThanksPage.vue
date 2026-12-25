<script setup>
import { ref } from 'vue'
import PageHero from '../components/PageHero.vue'
import { useSeo } from '../composables/useSeo.js'
import { site } from '../data/site.js'
import { lastLead, copyText } from '../lib/lead.js'

// Без сервера заявку отправляет сам посетитель из почтовой программы — честно говорим об этом.
const online = !!site.formEndpoint
// страницу открыли напрямую или обновили: подготовленного письма уже нет
const empty = !online && !lastLead.value
const title = online ? 'Спасибо, заявка принята' : empty ? 'Оставить заявку' : 'Остался один шаг'
const lead = online
  ? `Мы свяжемся с вами в рабочее время (${site.hours}). Если вопрос срочный — позвоните: ${site.phone.label}.`
  : empty
    ? 'Заполните форму — мы подготовим письмо с вашей заявкой. Или позвоните нам.'
    : 'Мы подготовили письмо с вашей заявкой. Нажмите «Отправить» в почтовой программе. Если она не открылась, скопируйте текст или позвоните нам.'
useSeo({ title, description: lead, path: '/thanks', noindex: true })
const copied = ref('')
async function copy() {
  copied.value = (await copyText(lastLead.value.text)) ? 'ok' : 'fail'
}
</script>
<template>
  <PageHero :title="title" :lead="lead" />
  <section class="sec thanks">
    <div class="container">
      <div class="thanks__act">
        <template v-if="!online && lastLead">
          <a class="btn" :href="lastLead.href">Открыть письмо</a>
          <button class="btn btn--ghost" type="button" @click="copy">{{ copied === 'ok' ? 'Скопировано' : 'Скопировать текст' }}</button>
        </template>
        <router-link v-if="empty" class="btn" to="/contacts/#zakaz">Заполнить форму</router-link>
        <a class="btn btn--ghost" :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
      </div>
      <template v-if="!online && lastLead">
        <p>Адрес для заявки: <a :href="`mailto:${site.email}`">{{ site.email }}</a></p>
        <pre class="thanks__text" tabindex="0">{{ lastLead.text }}</pre>
      </template>
      <p role="status">{{ copied === 'fail' ? 'Не удалось скопировать — выделите текст вручную.' : copied === 'ok' ? 'Текст заявки скопирован.' : '' }}</p>
      <router-link to="/">На главную</router-link>
    </div>
  </section>
</template>
