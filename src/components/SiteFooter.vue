<script setup>
import { site, services, img } from '../data/site.js'
</script>

<template>
  <footer class="ft">
    <div class="container ft__grid">
      <div>
        <img class="ft__logo" :src="img('logo.webp')" alt="Тест Качества" width="154" height="59" loading="lazy" />
        <p class="ft__t">{{ site.legalName }}<br />{{ site.tagline }}</p>
        <p class="ft__t">{{ site.accreditation }}<br />{{ site.registry }}</p>
      </div>
      <div>
        <h3>Услуги</h3>
        <router-link v-for="s in services.slice(0, 6)" :key="s.slug" :to="`/${s.slug}/`">{{ s.name }}</router-link>
        <router-link to="/services/">Все услуги →</router-link>
      </div>
      <div>
        <h3>Центр</h3>
        <router-link to="/about/">О компании</router-link>
        <router-link to="/licenzii-akkreditaciya/">Лицензии и аккредитация</router-link>
        <router-link to="/otbor-obrazcov-prob-produkcii/">Отбор проб</router-link>
        <router-link to="/news/">Новости</router-link>
        <router-link to="/contacts/">Контакты</router-link>
      </div>
      <div>
        <h3>Контакты</h3>
        <a :href="`tel:${site.phone.href}`">{{ site.phone.label }}</a>
        <a :href="`mailto:${site.email}`">{{ site.email }}</a>
        <a :href="site.mapUrl" target="_blank" rel="noopener">{{ site.addressLine }}</a>
        <span class="ft__t">{{ site.hours }}<br />Приём образцов: {{ site.samplesHours }}</span>
      </div>
    </div>
    <div class="container ft__bot">© {{ new Date().getFullYear() }} {{ site.legalName }}. Работаем только с юридическими лицами и ИП. <router-link to="/privacy-policy/">Политика конфиденциальности</router-link></div>
  </footer>
</template>
