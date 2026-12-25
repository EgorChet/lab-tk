<script setup>
import ServiceGrid from '../components/ServiceGrid.vue'
import Steps from '../components/Steps.vue'
import CtaBand from '../components/CtaBand.vue'
import { useSeo } from '../composables/useSeo.js'
import page from '../data/pages/home.json'
import newsList from '../data/news.json'
import { site, img, facts, why, partners, services, extraServices } from '../data/site.js'

const i = page.blocks.findIndex((b) => b.t === 'h2' && b.text === 'О компании')
const aboutP = page.blocks.slice(i + 1).filter((b) => b.t === 'p').slice(0, 2)
const news = newsList.slice(0, 3)
const fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, ' ')
const trust = [site.accreditation, site.registry, 'Лицензия на работу с возбудителями инфекций III–IV групп'] // подтверждения — на странице лицензий

useSeo({
  title: page.h1,
  description: site.description,
  path: '/',
  ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', url: (import.meta.env.VITE_SITE_URL || 'https://lab-tk.ru') + '/', name: site.name, inLanguage: 'ru' }],
})
</script>

<template>
  <section class="hero">
    <div class="container hero__in">
      <div class="hero__t">
        <p class="eyebrow">Независимый испытательный центр · Москва</p>
        <h1>Лабораторные испытания продукции для декларирования, сертификации и регистрации</h1>
        <p class="hero__lead">Пищевая продукция, БАД, зерно, корма, косметика, ГМО, сроки годности и производственный контроль. Аккредитованы Росаккредитацией, включены в реестр лабораторий Таможенного союза.</p>
        <div class="hero__cta">
          <router-link class="btn js-primary-cta" :to="{ hash: '#zakaz' }">Заказать исследование</router-link>
          <a class="btn btn--ghost" :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
        </div>
      </div>
      <img class="hero__img" :src="img('labman-m.webp')" :srcset="`${img('labman-m.webp')} 420w, ${img('labman.webp')} 640w`" sizes="(max-width:899px) 380px, 480px" alt="Специалист испытательного центра «Тест Качества»" width="640" height="668" fetchpriority="high" />
    </div>
    <div class="container"><ul class="trust"><li v-for="t in trust" :key="t"><router-link to="/licenzii-akkreditaciya/">{{ t }}</router-link></li><li>Только юрлица и ИП</li></ul></div>
  </section>

  <section class="warn"><div class="container"><b>Остерегайтесь мошенников!</b> Наш единственный официальный адрес: {{ site.addressLine.replace('111672, ', '') }}. Других филиалов и представителей нет. <router-link to="/beware-scammers/">Подробнее о мошенниках</router-link></div></section>

  <section class="sec">
    <div class="container">
      <h2 class="h2c">Направления нашей работы</h2>
      <ServiceGrid :items="[...services, ...extraServices]" />
    </div>
  </section>

  <section class="sec sec--soft">
    <div class="container">
      <h2 class="h2c">Как проходят испытания</h2>
      <Steps />
      <div class="facts"><div v-for="f in facts" :key="f.label" class="fact" v-reveal><small>{{ f.pre }}</small><b>{{ f.plain ? f.value : fmt(f.value) }}{{ f.suffix }}</b><span>{{ f.label }}</span></div></div>
    </div>
  </section>

  <section class="sec">
    <div class="container about">
      <div>
        <h2>О компании</h2>
        <p v-for="(p, k) in aboutP" :key="k" v-html="p.html" />
        <router-link class="btn btn--ghost" to="/about/">Подробнее о центре</router-link>
      </div>
      <ul class="why why--col"><li v-for="w in why" :key="w">{{ w }}</li></ul>
    </div>
  </section>

  <section class="sec sec--soft">
    <div class="container">
      <h2 class="h2c">Нам доверяют</h2>
      <div class="partners"><img v-for="[id, name] in partners" :key="id" :src="img(`partner-${id}.webp`)" :alt="name" width="300" height="200" loading="lazy" /></div>
    </div>
  </section>

  <section class="sec">
    <div class="container">
      <div class="row-h"><h2>Новости</h2><router-link to="/news/">Все новости →</router-link></div>
      <div class="ngrid"><router-link v-for="n in news" :key="n.slug" :to="`/${n.slug}/`" class="ncard"><h3>{{ n.title }}</h3><span class="scard__more">Читать →</span></router-link></div>
    </div>
  </section>

  <CtaBand source="home" />
</template>
