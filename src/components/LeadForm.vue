<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { site } from '../data/site.js'
import { goal, attribution, attributionLine } from '../lib/analytics.js'

const props = defineProps({ source: { type: String, default: 'site' }, service: { type: String, default: '' } })
const router = useRouter()
const name = ref('')
const phone = ref('')
const email = ref('')
const message = ref('')
const agree = ref(false)
const hp = ref('')
const state = ref('idle')
const okContact = computed(() => phone.value.replace(/\D/g, '').length >= 10 || /.+@.+\..+/.test(email.value))

async function submit() {
  if (hp.value) return
  if (!agree.value || !okContact.value) { state.value = 'error'; return }
  state.value = 'sending'
  const payload = { name: name.value, phone: phone.value, email: email.value, message: message.value, service: props.service, source: props.source, page: location.href, attribution: attribution() }
  if (site.formEndpoint) {
    try {
      const res = await fetch(site.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) throw new Error(String(res.status))
    } catch { state.value = 'error'; return }
  } else {
    const body = encodeURIComponent([`Заявка с сайта (${props.source})`, props.service && `Услуга: ${props.service}`, name.value, phone.value, email.value, message.value, attributionLine() && `\n${attributionLine()}`].filter(Boolean).join('\n'))
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(props.service ? `Заявка: ${props.service}` : 'Заявка с сайта')}&body=${body}`
  }
  goal('lead_form', { source: props.source })
  router.push('/thanks')
}
</script>

<template>
  <form class="lead" novalidate @submit.prevent="submit">
    <div class="lead__grid">
      <label><span>Имя</span><input v-model="name" type="text" autocomplete="name" placeholder="Введите имя" /></label>
      <label><span>Телефон *</span><input v-model="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__" /></label>
      <label class="lead__wide"><span>Email</span><input v-model="email" type="email" autocomplete="email" placeholder="name@company.ru" /></label>
    </div>
    <label><span>Сообщение</span><textarea v-model="message" rows="3" placeholder="Что нужно исследовать, какая продукция" /></label>
    <label class="lead__consent"><input v-model="agree" type="checkbox" required /><span>Даю согласие на обработку персональных данных в соответствии с <router-link to="/privacy-policy">политикой конфиденциальности</router-link></span></label>
    <input v-model="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
    <button class="btn js-primary-cta" type="submit" :disabled="state === 'sending'">Оставить заявку</button>
    <p v-if="state === 'error'" class="lead__err" role="alert">Укажите телефон или email и подтвердите согласие.</p>
  </form>
</template>
