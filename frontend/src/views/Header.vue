<script setup>
import { ref, h, computed, onMounted } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useHead } from '@unhead/vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useIsMobile } from '../utils/composables'
import {
  DarkModeFilled, LightModeFilled, MenuFilled,
  AdminPanelSettingsFilled, MonitorHeartFilled,
  KeyboardArrowDownOutlined, OpenInNewOutlined
} from '@vicons/material'
import { Envelope, GithubAlt, Language, User } from '@vicons/fa'
import { useGlobalState } from '../store'
import { api } from '../api'
import { getRouterPathWithLang, hashPassword } from '../utils'
import { DEFAULT_LOCALE, isSupportedLocale, replaceLocaleInFullPath } from '../i18n/utils'
import { getLocaleLabel, SUPPORTED_LOCALES } from '../i18n/locale-registry'
import Turnstile from '../components/Turnstile.vue'
import { NButton, NIcon } from 'naive-ui'
const message = useMessage()
const notification = useNotification()
const {
  toggleDark, isDark, isTelegram, showAdminPage, showUserSystem,
  showAuth, auth, userJwt, loading, openSettings, preferredLocale, userSettings
} = useGlobalState()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const showMobileMenu = ref(false)
const menuValue = computed(() => {
  if (route.path.includes("user")) return "user";
  if (route.path.includes("admin")) return "admin";
  return "mailbox";
})
const { t } = useScopedI18n('views.Header')
// The public menu keeps only the language selector and, when logged in, Logout.
// The language list in the mobile drawer is rendered inline (an n-menu),
// not as a teleported n-dropdown: a dropdown opened inside the drawer was
// hidden behind the drawer while it was open and only became visible when
// the drawer closed, leaving a language list lingering on the page.
// Inline items live inside the drawer, so they show while it is open and
// disappear with it, and the drawer contents are unmounted on close.
const isLoggedIn = computed(() => Boolean(userSettings.value?.user_id || auth.value || userJwt.value))
const menuOptions = computed(() => {
  if (!isLoggedIn.value) return []
  return [{ label: 'Logout', key: 'logout' }]
})
const handleLogout = async () => {
  {
    showMobileMenu.value = false
    try { await api.logout() } catch (e) { console.error(e) }
    localStorage.removeItem('jwt'); auth.value = ''; router.push(getRouterPathWithLang('/user/login'))
    return
  }
  showMobileMenu.value = false
}
const localeOptions = computed(() => SUPPORTED_LOCALES.map(loc => ({
  label: getLocaleLabel(loc),
  key: loc,
  disabled: preferredLocale.value === loc
})))
const currentLocaleLabel = computed(() => getLocaleLabel(preferredLocale.value || DEFAULT_LOCALE))
const handleLocaleSelect = (key) => {
  if (!isSupportedLocale(key)) return
  const next = replaceLocaleInFullPath(route.fullPath, key)
  router.replace(next)
}
const handleMobileLocaleSelect = (key) => {
  handleLocaleSelect(key)
  showMobileMenu.value = false
}
const handleLocaleOption = (key, option) => {
  if (option.disabled) return
  handleLocaleSelect(key)
}
const localeDropdownOptions = localeOptions
const authModel = ref({
  email: "",
  password: ""
})
const needAuth = computed(() => {
  return showAuth.value && !auth.value
})
const showAuthModal = ref(false)
const jwt = ref("")
const turnstileRef = ref(null)
const turnstileToken = ref("")
const turnstileWidgetKey = ref(0)
const onTurnstileVerified = (token) => {
  turnstileToken.value = token
}
const onTurnstileExpired = () => {
  turnstileToken.value = ""
}
const onTurnstileError = () => {
  turnstileToken.value = ""
}
const onTurnstileUnsupported = () => {
  turnstileToken.value = ""
}
const title = computed(() => {
  return openSettings.value.title
})
useHead({
  title: () => {
    return openSettings.value.title
  },
  meta: [
    {
      name: 'description',
      content: () => openSettings.value.title,
    },
  ],
})
const openInNewTab = (url) => {
  window.open(url, '_blank', 'noopener,noreferrer')
}
const emailLogin = async () => {
  const { email, password } = authModel.value
  if (!email || !password) {
    message.error(t('emailPasswordRequired'))
    return
  }
  const res = await api.fetch(`/api/login`, {
    method: 'POST',
    body: JSON.stringify({
      email: email, password: hashPassword(password),
      cfToken: turnstileToken.value
    })
  }).catch((e) => {
    message.error(e.message || 'login fail')
    turnstileWidgetKey.value++
  })
  if (res && res.jwt) {
    auth.value = res.jwt
    localStorage.setItem('jwt', res.jwt)
    message.success(t('loginSuccess'))
    showAuthModal.value = false
    location.reload()
  }
}
const openGithub = () => {
  window.open('https://github.com/dreamhunter2333/cloudflare_temp_email', '_blank')
}
const openAdminPage = () => {
  router.push(getRouterPathWithLang('/admin'))
}
const openUserPage = () => {
  router.push(getRouterPathWithLang('/user'))
}
onMounted(async () => {
  if (showUserSystem.value) {
    try {
      await api.getUserSettings(message, notification)
    } catch (e) { console.error(e) }
  }
})
</script>
<template>
  <n-layout-header class="header" bordered>
    <div class="header-inner">
      <div class="header-left">
        
        <router-link :to="getRouterPathWithLang('/')" class="header-logo">
          <n-icon class="header-logo-icon" :component="Envelope" />
          <span class="header-logo-text">{{ title }}</span>
        </router-link>
      </div>
      <div class="header-right">
        <n-button v-if="isLoggedIn" type="primary" @click="handleLogout">Logout</n-button>
        
      </div>
    </div>
  </n-layout-header>
  
  <n-modal v-model:show="showAuthModal" preset="dialog" :title="t('login')" :show-icon="false">
    <n-form>
      <n-form-item :label="t('email')">
        <n-input v-model:value="authModel.email" />
      </n-form-item>
      <n-form-item :label="t('password')">
        <n-input type="password" v-model:value="authModel.password" show-password-on="mousedown" />
      </n-form-item>
      <n-form-item v-if="openSettings.enableTurnstile">
        <Turnstile :key="turnstileWidgetKey" ref="turnstileRef" @verified="onTurnstileVerified" @expired="onTurnstileExpired" @error="onTurnstileError" @unsupported="onTurnstileUnsupported" />
      </n-form-item>
      <n-button type="primary" block @click="emailLogin">{{ t('login') }}</n-button>
    </n-form>
  </n-modal>
</template>
<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 1000;
  background: var(--n-color);
}
.header-inner {
  max-width: 1280px;
  margin: 0 auto;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  gap: 8px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.header-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: inherit;
  min-width: 0;
}
.header-logo-icon {
  font-size: 30px;
  flex-shrink: 0;
}
.header-logo-text {
  font-size: 18px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 2px;
}
.mobile-menu-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}
.mobile-menu-language-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  padding: 4px 0 2px;
}
</style>
