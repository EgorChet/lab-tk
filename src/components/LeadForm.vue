<script setup>
import { ref, computed, toRefs, watch } from 'vue'
import { useRouter } from 'vue-router'
import { site, services, extraServices } from '../data/site.js'
import { goal, attribution, attributionLine } from '../lib/analytics.js'
import { draft } from '../lib/draft.js'
import { lastLead, validPhone, shortMobile, validEmail, prettyPhone, focusInvalid } from '../lib/lead.js'

const props = defineProps({ source: { type: String, default: 'site' }, service: { type: String, default: '' } })
const router = useRouter()
const form = ref(null)
// вернулись на ту же страницу — выбор посетителя на месте; на странице услуги подставляем её название
const service = ref(draft.from === props.source ? draft.service : props.service || draft.service)
watch(service, (v) => { draft.service = v; draft.from = props.source })
const { name, phone, email, message } = toRefs(draft)
const agree = ref(false)
const hp = ref('')
const state = ref('idle')
const tried = ref(false)
const hint = 'lead-hint'
const online = !!site.formEndpoint
const noscript = `<p class="lead__hint">Форме нужен JavaScript. Напишите нам на <a href="mailto:${site.email}">${site.email}</a> или позвоните: <a href="tel:${site.phone.href}">${site.phone.label}</a>.</p>`
const options = [...services, ...extraServices].map((s) => s.name)
// достаточно телефона или почты
const err = computed(() => {
  if (!tried.value) return {}
  const p = phone.value.trim(), m = email.value.trim()
  return {
    phone: p ? (validPhone(p) ? '' : shortMobile(p) ? 'Проверьте номер: не хватает одной цифры' : 'Проверьте номер: нужно от 10 до 15 цифр') : m ? '' : 'Укажите телефон или почту',
    email: !m || validEmail(m) ? '' : 'Проверьте адрес почты',
    agree: agree.value ? '' : 'Нужно согласие на обработку данных',
  }
})

// в письме — название страницы человеческими словами, без технических меток
const pageName = () => (props.source === 'home' ? 'Главная' : document.querySelector('h1')?.textContent.trim() || '')

// фокус сам прокручивает не всегда: поле под липкой шапкой браузер считает видимым
async function showInvalid() {
  await focusInvalid(form.value)
  const el = document.activeElement
  if (!form.value?.contains(el)) return
  const r = el.getBoundingClientRect()
  const head = document.querySelector('header')?.getBoundingClientRect().bottom || 0
  if (r.top < head + 32 || r.bottom > window.innerHeight - 32) el.scrollIntoView({ block: 'center' })
}

async function submit() {
  if (hp.value) return
  tried.value = true
  if (err.value.phone || err.value.email || err.value.agree) { state.value = 'idle'; return showInvalid() }
  state.value = 'sending'
  const payload = { name: name.value, phone: phone.value, email: email.value, message: message.value, service: service.value, source: props.source, page: location.href, attribution: attribution() }
  if (online) {
    try {
      const res = await fetch(site.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) throw new Error(String(res.status))
    } catch { state.value = 'error'; return }
  } else {
    const row = (k, v) => (v ? `${k}: ${v}` : null)
    const text = [`Заявка с сайта «${site.name}»`, '', row('Услуга', service.value), row('Имя', name.value), row('Телефон', phone.value), row('Email', email.value), row('Сообщение', message.value), '', row('Страница', pageName() === service.value ? '' : pageName()), row('Откуда пришли', attributionLine())].filter((x) => x !== null).join('\n').trim()
    const href = `mailto:${site.email}?subject=${encodeURIComponent(service.value ? `Заявка: ${service.value}` : 'Заявка с сайта')}&body=${encodeURIComponent(text)}`
    lastLead.value = { text, href }
    window.location.href = href
  }
  goal('lead_form', { source: props.source })
  router.push('/thanks/')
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
      <label><span>Телефон</span><input v-model="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__" :aria-describedby="hint" :aria-invalid="!!err.phone" @blur="phone = prettyPhone(phone)" /><em v-if="err.phone" class="field-err">{{ err.phone }}</em></label>
      <label class="lead__wide"><span>Email</span><input v-model="email" type="email" autocomplete="email" inputmode="email" placeholder="name@company.ru" :aria-describedby="hint" :aria-invalid="!!err.email" /><em v-if="err.email" class="field-err">{{ err.email }}</em></label>
    </div>
    <p :id="hint" class="lead__hint">Достаточно телефона или почты.</p>
    <label><span>Сообщение</span><textarea v-model="message" rows="3" placeholder="Какая продукция и для чего нужен протокол" /></label>
    <label class="lead__consent"><input v-model="agree" type="checkbox" required :aria-invalid="!!err.agree" /><span>Даю согласие на обработку персональных данных в соответствии с <router-link to="/privacy-policy/">политикой конфиденциальности</router-link><em v-if="err.agree" class="field-err">{{ err.agree }}</em></span></label>
    <input v-model="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
    <button class="btn js-primary-cta" type="submit" :disabled="state === 'sending'">Оставить заявку</button>
    <p v-if="!online" class="lead__hint">Откроется готовое письмо в вашей почте: останется нажать «Отправить».</p>
    <noscript v-html="noscript" />
    <p v-if="state === 'error'" class="lead__err" role="alert">Не получилось отправить. Попробуйте ещё раз или позвоните: <a :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a></p>
  </form>
</template>
