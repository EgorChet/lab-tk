import { ref, shallowRef } from 'vue'

/** Тексты услуг для поиска: грузятся, когда поиск понадобился, и остаются до закрытия вкладки. */
export const texts = shallowRef(null)
export const failed = ref(false) // нет связи — ищем по названиям и подписям, при следующем вводе пробуем снова
let loading = null
export function loadTexts() {
  if (texts.value) return
  loading ||= import('../data/search.json').then(
    (m) => { texts.value = m.default; failed.value = false },
    () => { failed.value = true; loading = null },
  )
}
