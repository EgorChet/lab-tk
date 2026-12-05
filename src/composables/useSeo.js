import { useHead } from '@unhead/vue'
import { SITE_URL, site } from '../data/site.js'

const abs = (path) => `${SITE_URL}${path === '/' ? '/' : path.replace(/\/?$/, '/')}`

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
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
    openingHours: 'Mo-Fr 10:00-18:00',
  }
}

export function useSeo({ title, description, path = '/', image = 'og-cover.webp', noindex = false, crumbs = [], ld = [], type = 'website' }) {
  const isHome = path === '/'
  const fullTitle = isHome ? title : `${title} — ${site.name}`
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
      { name: 'description', content: description },
      { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' },
      { property: 'og:type', content: type },
      { property: 'og:locale', content: 'ru_RU' },
      { property: 'og:site_name', content: site.name },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: og },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    link: [{ rel: 'canonical', href: url }],
    script: graph.map((g) => ({ type: 'application/ld+json', innerHTML: JSON.stringify(g) })),
  })
}
