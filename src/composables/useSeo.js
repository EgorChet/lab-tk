import { useHead } from '@unhead/vue'
import { SITE_URL, site } from '../data/site.js'

const abs = (path) => `${SITE_URL}${path === '/' ? '/' : path.replace(/\/?$/, '/')}`

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    '@id': `${SITE_URL}/#org`,
    name: site.name,
    legalName: site.legalName,
    description: site.description,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/img/logo.webp`,
    image: `${SITE_URL}/img/og-cover.webp`,
    telephone: site.phone.href,
    email: site.email,
    address: { '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.locality, addressRegion: site.address.region, postalCode: site.address.postalCode, addressCountry: site.address.country },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '18:00' }],
  }
}


const clampTitle = (t, bare) => {
  if (t.length <= 65) return t
  const b = bare || t
  if (b.length <= 65) return b
  return b.slice(0, 62).replace(/\s+\S*$/, '') + '…'
}
const clampDesc = (d, name) => {
  d = (d || '').trim()
  if (d.length > 160) return d.slice(0, 157).replace(/\s+\S*$/, '').replace(/[\s.,;:–—-]+$/, '') + '…'
  if (d.length < 50 && name) return `${d.replace(/[.\s]+$/, '')}. ${name}.`
  return d
}

export function useSeo({ title, description, path = '/', image = 'og-cover.webp', noindex = false, crumbs = [], ld = [], type = 'website' }) {
  const isHome = path === '/'
  const fullTitle0 = isHome || title.includes(site.name) ? title : `${title} — ${site.name}`
  const fullTitle = clampTitle(fullTitle0, title)
  const url = abs(path)
  const og = image.startsWith('http') ? image : `${SITE_URL}/img/${image}`
  const graph = [organizationLd(), ...ld]
  if (crumbs.length) {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [{ name: 'Главная', path: '/' }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
    })
  }
  useHead({
    title: fullTitle,
    htmlAttrs: { lang: 'ru' },
    meta: [
      { name: 'description', content: clampDesc(description, site.name) },
      { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' },
      { property: 'og:type', content: type },
      { property: 'og:locale', content: 'ru_RU' },
      { property: 'og:site_name', content: site.name },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: clampDesc(description, site.name) },
      { property: 'og:url', content: url },
      { property: 'og:image', content: og },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    link: [{ rel: 'canonical', href: url }],
    script: graph.map((g) => ({ type: 'application/ld+json', innerHTML: JSON.stringify(g) })),
  })
}
