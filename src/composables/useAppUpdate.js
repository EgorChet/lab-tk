import { onMounted, onUnmounted, ref } from 'vue'

const DISMISS_KEY = 'lt-update-dismissed'

// Раз в несколько минут и при возврате на вкладку сверяет ID сборки с version.json на сервере.
export function useAppUpdate() {
  const updateAvailable = ref(false)
  let checking = false
  let timer = 0
  let latest = ''

  async function check() {
    if (checking || updateAvailable.value) return
    checking = true
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      latest = data.build || ''
      if (!latest || latest === __APP_BUILD_ID__) return
      if (sessionStorage.getItem(DISMISS_KEY) === latest) return
      updateAvailable.value = true
    } catch {
      /* офлайн или нет version.json */
    } finally {
      checking = false
    }
  }

  const refreshApp = () => {
    sessionStorage.removeItem(DISMISS_KEY)
    window.location.reload()
  }
  const dismissUpdate = () => {
    if (latest) sessionStorage.setItem(DISMISS_KEY, latest)
    updateAvailable.value = false
  }
  const onVisible = () => document.visibilityState === 'visible' && check()

  onMounted(() => {
    // первая проверка не нужна: страница только что загружена. Дальше — при возврате на вкладку и раз в 5 минут
    document.addEventListener('visibilitychange', onVisible)
    timer = window.setInterval(check, 5 * 60 * 1000)
  })
  onUnmounted(() => {
    document.removeEventListener('visibilitychange', onVisible)
    clearInterval(timer)
  })

  return { updateAvailable, refreshApp, dismissUpdate }
}
