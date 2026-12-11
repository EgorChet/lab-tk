<script setup>
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import AppUpdateBanner from './components/AppUpdateBanner.vue'
</script>

<template>
  <a class="skip" href="#main">К содержимому</a>
  <SiteHeader />
  <main id="main"><router-view /></main>
  <SiteFooter />
  <AppUpdateBanner />
</template>
