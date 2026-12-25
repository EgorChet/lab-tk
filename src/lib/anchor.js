/** Переход к якорю. Секции ниже экрана рисуются лениво (content-visibility) и меняют высоту по пути,
 *  поэтому плавная прокрутка промахивается: прыгаем сразу и подправляем, пока положение не устоится. */
let run = 0
export function goToAnchor(hash) {
  const id = ++run
  const stop = () => { run++ }
  const t0 = performance.now()
  let calm = 0
  let focused = false
  // пользователь начал листать сам — не мешаем
  for (const ev of ['wheel', 'touchstart', 'keydown']) window.addEventListener(ev, stop, { once: true, passive: true })
  const step = () => {
    if (id !== run) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (el) {
      const before = window.scrollY
      el.scrollIntoView({ block: 'start', behavior: 'instant' })
      calm = Math.abs(window.scrollY - before) < 1 ? calm + 1 : 0
      if (!focused) { focused = true; focusTarget(el) }
    }
    if (calm < 6 && performance.now() - t0 < 1500) requestAnimationFrame(step)
  }
  step()
}

/** Клавиатура и скринридер продолжают с того места, куда перешли, а не с нажатой ссылки.
 *  tabindex только на время перехода: если оставить его на <main>, нажатие на обычный текст переводит
 *  фокус на весь блок, и следующий Tab бросает в начало страницы. */
export function focusTarget(el) {
  if (!el) return
  if (!el.hasAttribute('tabindex')) {
    el.setAttribute('tabindex', '-1')
    const off = (e) => {
      if (e.type === 'blur' && document.activeElement === el) return // ушли в другое окно, фокус ещё здесь
      el.removeEventListener('blur', off)
      document.removeEventListener('pointerdown', off, true)
      el.removeAttribute('tabindex')
    }
    el.addEventListener('blur', off)
    document.addEventListener('pointerdown', off, true)
  }
  el.focus({ preventScroll: true })
}
