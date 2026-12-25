import { ref, nextTick } from 'vue'

/** Подготовленная заявка для страницы «Спасибо»: { text, href, channel }.
 *  Живёт только в памяти вкладки — персональные данные нигде не сохраняются. */
export const lastLead = ref(null)

const digits = (v) => String(v || '').replace(/\D/g, '')
/** Не хватает одной цифры: 10 цифр, а начало уже +7, отдельная 7 или 8 («8 495…», «8(495)…») либо 79/89 подряд. */
export const shortPhone = (v) => {
  const s = String(v || '').trim(), d = digits(s)
  return d.length === 10 && (/^\+\s*7/.test(s) || /^[78][\s(-]/.test(s) || /^[78]9/.test(d))
}
export const shortMobile = shortPhone // прежнее имя, его импортируют формы
export const validPhone = (v) => { const n = digits(v).length; return n >= 10 && n <= 15 && !shortPhone(v) }
export const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim())

/** Российские номера приводим к виду +7 (900) 123-45-67, остальные не трогаем. */
export function prettyPhone(v) {
  // неполный номер и зарубежный с кодом не на 7 оставляем как ввели
  if (shortPhone(v) || /^\s*\+\s*[^7\s]/.test(String(v || ''))) return v
  let d = digits(v)
  if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1)
  else if (!(d.length === 10 && !String(v).trim().startsWith('+'))) return v
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`
}

/** После неудачной отправки переводит фокус на первое поле с ошибкой. */
export async function focusInvalid(form) {
  await nextTick()
  form?.querySelector('[aria-invalid="true"]')?.focus()
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
