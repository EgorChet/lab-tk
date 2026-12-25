<script>
import { reactive } from 'vue'
// введённое не пропадает при возврате со страницы «Спасибо»; живёт только в памяти вкладки
const draft = reactive({ name: '', phone: '', email: '', message: '' })
</script>

<script setup>
import { ref, computed, toRefs } from 'vue'
import { useRouter } from 'vue-router'
import { site, services, extraServices } from '../data/site.js'
import { goal, attribution, attributionLine } from '../lib/analytics.js'
import { lastLead, validPhone, validEmail, prettyPhone, focusInvalid } from '../lib/lead.js'

const props = defineProps({ source: { type: String, default: 'site' }, service: { type: String, default: '' } })
const router = useRouter()
const form = ref(null)
const service = ref(props.service)
const { name, phone, email, message } = toRefs(draft)
const agree = ref(false)
const hp = ref('')
const state = ref('idle')
const tried = ref(false)
const options = [...services, ...extraServices].map((s) => s.name)
// достаточно телефона или почты
const err = computed(() => {
  if (!tried.value) return {}
  const p = phone.value.trim(), m = email.value.trim()
  return {
    phone: p ? (validPhone(p) ? '' : 'Проверьте номер — нужно не меньше 10 цифр') : m ? '' : 'Укажите телефон или почту',
    email: !m || validEmail(m) ? '' : 'Проверьте адрес почты',
    agree: agree.value ? '' : 'Нужно согласие на обработку данных',
  }
})

async function submit() {
  if (hp.value) return
  tried.value = true
  if (err.value.phone || err.value.email || err.value.agree) { state.value = 'idle'; return focusInvalid(form.value) }
  state.value = 'sending'
  const payload = { name: name.value, phone: phone.value, email: email.value, message: message.value, service: service.value, source: props.source, page: location.href, attribution: attribution() }
  if (site.formEndpoint) {
    try {
      const res = await fetch(site.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) throw new Error(String(res.status))
    } catch { state.value = 'error'; return }
  } else {
    const row = (k, v) => v && `${k}: ${v}`
    const text = [`Заявка с сайта (${props.source})`, row('Услуга', service.value), row('Имя', name.value), row('Телефон', phone.value), row('Email', email.value), row('Сообщение', message.value), attributionLine() && `\n${attributionLine()}`].filter(Boolean).join('\n')
    const href = `mailto:${site.email}?subject=${encodeURIComponent(service.value ? `Заявка: ${service.value}` : 'Заявка с сайта')}&body=${encodeURIComponent(text)}`
    lastLead.value = { text, href }
    window.location.href = href
  }
  goal('lead_form', { source: props.source })
  router.push('/thanks')
}
</script>

<template>
  <form ref="form" class="lead" novalidate @submit.prevent="submit">
    <label><span>Услуга</span>
      <select v-model="service">
        <option value="">Помогите выбрать</option>
        <option v-for="o in options" :key="o" :value="o">{{ o }}</option>
      </select>
    </label>
    <div class="lead__grid">
      <label><span>Имя</span><input v-model="name" type="text" autocomplete="name" placeholder="Введите имя" /></label>
      <label><span>Телефон</span><input v-model="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__" :aria-invalid="!!err.phone" @blur="phone = prettyPhone(phone)" /><em v-if="err.phone" class="field-err">{{ err.phone }}</em></label>
      <label class="lead__wide"><span>Email</span><input v-model="email" type="email" autocomplete="email" inputmode="email" placeholder="name@company.ru" :aria-invalid="!!err.email" /><em v-if="err.email" class="field-err">{{ err.email }}</em></label>
    </div>
    <p class="lead__hint">Достаточно телефона или почты.</p>
    <label><span>Сообщение</span><textarea v-model="message" rows="3" placeholder="Какая продукция и для чего нужен протокол" /></label>
    <label class="lead__consent"><input v-model="agree" type="checkbox" required :aria-invalid="!!err.agree" /><span>Даю согласие на обработку персональных данных в соответствии с <router-link to="/privacy-policy">политикой конфиденциальности</router-link><em v-if="err.agree" class="field-err">{{ err.agree }}</em></span></label>
    <input v-model="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
    <button class="btn js-primary-cta" type="submit" :disabled="state === 'sending'">Оставить заявку</button>
    <p v-if="state === 'error'" class="lead__err" role="alert">Не получилось отправить. Попробуйте ещё раз или позвоните: <a :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a></p>
  </form>
</template>
