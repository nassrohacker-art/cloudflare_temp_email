<script setup>
import { computed } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useGlobalState } from '../store'
import DOMPurify from 'dompurify'
const { openSettings } = useGlobalState()
const { t } = useScopedI18n('views.Footer')
// The site is now called Monsters, not Dream Hunter. The worker may still
// return the old copyright value, so map it here as well as in the store.
const copyrightName = computed(() => openSettings.value.copyright === 'Dream Hunter' ? 'Monsters' : openSettings.value.copyright)
</script>
<template>
  <div>
    <n-divider class="footer-divider" />
    <div style="text-align: center; padding: 20px">
      <n-space justify="center">
        <n-text depth="3">
          {{ t('copyright') }} © 2023-{{ new Date().getFullYear() }}
        </n-text>
        <n-text depth="3">
          <div v-html="DOMPurify.sanitize(copyrightName)"></div>
        </n-text>
      </n-space>
    </div>
  </div>
</template>
<style scoped>
.footer-divider {
  margin: 0;
  padding: 0 var(--x-padding);
}
</style>
