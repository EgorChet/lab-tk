import { computed } from 'vue'
import { useRoute } from 'vue-router'

/** Ссылка на форму заявки: на текущей странице, а там, где формы нет («Спасибо», 404), — на странице контактов. */
export function useOrderLink() {
  const route = useRoute()
  return computed(() => (route.meta.noForm ? '/contacts/#zakaz' : { query: route.query, hash: '#zakaz' }))
}
