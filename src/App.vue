<script setup>
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import StickyBar from './components/StickyBar.vue'
import AppUpdateBanner from './components/AppUpdateBanner.vue'
import { focusTarget } from './lib/anchor.js'

const toMain = () => focusTarget(document.getElementById('main'))
</script>

<template>
  <a class="skip" href="#main" @click="toMain">К содержимому</a>
  <SiteHeader />
  <main id="main">
    <!-- key: у каждой страницы свой заголовок и canonical, поэтому при смене адреса страница создаётся заново -->
    <router-view v-slot="{ Component, route: r }"><component :is="Component" :key="r.path" /></router-view>
  </main>
  <SiteFooter />
  <StickyBar />
  <AppUpdateBanner />
</template>
