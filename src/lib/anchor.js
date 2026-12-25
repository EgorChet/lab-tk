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

/** Клавиатура и скринридер продолжают с того места, куда перешли, а не с нажатой ссылки. */
export function focusTarget(el) {
  if (!el) return
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
