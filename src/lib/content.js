import pages from '../data/pages.json'

export const getPage = (slug) => pages[slug]
// Шум от конвертации старой вёрстки: маркеры «##», «01», повторяющиеся призывы.
const noise = (b) => b.t === 'p' && (/^(##|\d{2})$/.test(b.html.trim()) || /^(Заказать (испытание|исследование)|Получить консультацию|Оставить заявку)/.test(b.html.trim()))
export const clean = (blocks) => blocks.filter((b) => !noise(b))
export const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
