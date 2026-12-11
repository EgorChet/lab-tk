<script setup>
import { useAppUpdate } from '../composables/useAppUpdate.js'
const { updateAvailable, refreshApp, dismissUpdate } = useAppUpdate()
</script>

<template>
  <Transition name="upd">
    <div v-if="updateAvailable" class="update-banner" role="status">
      <span>Доступна новая версия сайта</span>
      <div>
        <button type="button" class="btn btn--sm" @click="refreshApp">Обновить</button>
        <button type="button" class="btn btn--ghost btn--sm" @click="dismissUpdate">Не сейчас</button>
      </div>
    </div>
  </Transition>
</template>

<style>
.update-banner { position: fixed; z-index: 120; left: 50%; transform: translateX(-50%); bottom: 16px; width: min(560px, calc(100% - 24px)); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 14px 12px 18px; border-radius: 18px; background: #fff; color: var(--navy, #1b3a6b); border: 1px solid var(--blue, #0077B6); box-shadow: 0 16px 50px -10px rgba(16, 40, 80, 0.35); font-size: 0.9rem; font-weight: 600; }
.update-banner div { display: flex; gap: 8px; }
.upd-enter-active, .upd-leave-active { transition: opacity 0.35s, transform 0.45s ease; }
.upd-enter-from, .upd-leave-to { opacity: 0; transform: translate(-50%, 20px); }
</style>
