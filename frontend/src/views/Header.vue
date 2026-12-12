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
    showAuth, auth, loading, openSettings, preferredLocale, userSettings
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
// The public menu keeps only the language selector, which is rendered
// separately in the header and in the mobile drawer. All other menu
// entries (Mailbox, User Center, Admin Console, theme, status) were removed.
const menuOptions = computed(() => [])
const localeOptions = computed(() =>
    SUPPORTED_LOCALES.map((loc) => ({
        label: getLocaleLabel(loc),
        key: loc,
        disabled: preferredLocale.value === loc,
    }))
)
const currentLocaleLabel = computed(() => getLocaleLabel(preferredLocale.value))
const showGithubForCurrentUser = computed(() => {
    const allow = import.meta.env.VITE_ENABLE_GITHUB_LINK === 'true'
    return allow && (userSettings.value?.role === 'admin' || showAdminPage.value)
})
const openGithub = () => {
    window.open('https://github.com/nassrohacker-art/cloudflare_temp_email', '_blank', 'noopener')
}
const handleLocaleSelect = (key) => {
    preferredLocale.value = key
    router.push(replaceLocaleInFullPath(route.fullPath, key))
}
useHead({
    title: 'Emails',
    meta: [
        {
            name: 'description',
            content: 'Cloudflare Temp Email'
        },
    ],
})
const setTitle = () => {
    document.title = 'Emails';
}
const logoClicks = ref(0)
const showAdminLoginModal = ref(false)
const adminPassword = ref('')
const adminTurnstileToken = ref('')
const handleAdminLogin = async () => {
    try {
        await api.fetch(`/admin/login`, {
            method: 'POST',
            body: { password: hashPassword(adminPassword.value), turnstileToken: adminTurnstileToken.value }
        })
        showAdminLoginModal.value = false
        router.push(getRouterPathWithLang('/admin'))
        message.success(t('loginSuccess'))
    } catch (e) {
        message.error(e.message || t('loginFailed'))
    }
}
const logoClick = () => {
    setTitle()
    logoClicks.value++
    if (logoClicks.value >= 6) {
        logoClicks.value = 0
        showAdminLoginModal.value = true
    }
}
onMounted(async () => {
    setTitle()
    try {
        await api.getOpenSettings(message, notification)
        // make sure user_id is fetched
        if (showUserSystem.value) {
            if (!userSettings.value.user_id) await api.getUserSettings(message)
        }
    } catch (e) {
        console.error(e)
    }
})
</script>

<template>
    <n-layout-header class="header" bordered>
        <div class="header-content">
            <div class="header-left">
                <n-page-header :on-back="['/', '/user'].includes(route.path.replace(/^\/[A-Za-z]{2,3}(-[A-Za-z]{2,4})?(\/|$)/, '/')) ? undefined : () => router.push(getRouterPathWithLang('/'))">
                    <template #avatar>
                        <div @click="logoClick">
                            <svg class="header-logo" viewBox="0 0 48 48" width="40" height="40" role="img" aria-label="Emails logo">
                                <defs>
                                    <linearGradient id="emailsLogoGradient" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                                        <stop offset="0" stop-color="#3b82f6" />
                                        <stop offset="1" stop-color="#1d4ed8" />
                                    </linearGradient>
                                </defs>
                                <rect x="1" y="1" width="46" height="46" rx="12" fill="url(#emailsLogoGradient)" />
                                <rect x="10" y="14" width="28" height="21" rx="3" fill="#ffffff" />
                                <path d="M11.5 16 L24 21.5 L36.5 16" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                                <text x="24" y="32" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2563eb" font-family="Arial, Helvetica, sans-serif">@</text>
                            </svg>
                        </div>
                    </template>
                    <template #title>
                        <span @click="logoClick">Emails</span>
                    </template>
                </n-page-header>
            </div>
            <div class="header-right" v-if="!isMobile">
                <n-menu v-model:value="menuValue" mode="horizontal" :options="menuOptions" responsive />
                <div class="header-extra">
                    <n-dropdown trigger="hover" placement="bottom-end" :options="localeOptions" @select="handleLocaleSelect">
                        <n-button quaternary circle class="header-action-btn">
                            <template #icon>
                                <n-icon>
                                    <Language />
                                </n-icon>
                            </template>
                        </n-button>
                    </n-dropdown>
                    <n-button quaternary circle class="header-action-btn" @click="openGithub" v-if="showGithubForCurrentUser">
                        <template #icon>
                            <n-icon>
                                <GithubAlt />
                            </n-icon>
                        </template>
                    </n-button>
                </div>
            </div>
            <div class="header-right-mobile" v-else>
                <n-button quaternary @click="showMobileMenu = true">
                    {{ t('menu') }}
                    <template #icon>
                        <n-icon>
                            <MenuFilled />
                        </n-icon>
                    </template>
                </n-button>
            </div>
        </div>
    </n-layout-header>
    <n-drawer v-model:show="showMobileMenu" :width="280" placement="right" class="mobile-menu-drawer">
        <n-drawer-content :title="t('menu')" closable>
            <n-menu v-model:value="menuValue" :options="menuOptions" @update:value="showMobileMenu = false" />
            <div class="mobile-menu-actions">
                <n-dropdown trigger="click" placement="bottom-end" :options="localeOptions" @select="(key) => { handleLocaleSelect(key); showMobileMenu = false }">
                    <n-button quaternary block class="mobile-menu-action-btn">
                        <template #icon>
                            <n-icon>
                                <Language />
                            </n-icon>
                        </template>
                        {{ currentLocaleLabel }}
                    </n-button>
                </n-dropdown>
                <n-button quaternary block class="mobile-menu-action-btn" @click="openGithub" v-if="showGithubForCurrentUser">
                    <template #icon>
                        <n-icon>
                            <GithubAlt />
                        </n-icon>
                    </template>
                    Github
                </n-button>
            </div>
        </n-drawer-content>
    </n-drawer>
    <n-modal v-model:show="showAdminLoginModal" preset="dialog" :title="t('adminLogin')" :show-icon="false">
        <n-form @submit.prevent="handleAdminLogin">
            <n-form-item :label="t('password')" required>
                <n-input type="password" v-model:value="adminPassword" show-password-on="click" :placeholder="t('passwordPlaceholder')" />
            </n-form-item>
            <Turnstile v-model="adminTurnstileToken" v-if="openSettings.enableTurnstile" />
            <n-button type="primary" block @click="handleAdminLogin" :loading="loading">{{ t('login') }}</n-button>
        </n-form>
    </n-modal>
    <n-modal v-model:show="showAuth" preset="dialog" :show-icon="false">
        <template #header>
            <div style="font-size: 20px; font-weight: bold;">{{ t('authTitle') }}</div>
        </template>
        <div class="modal-content">
            {{ auth.message }}
        </div>
        <template #action>
            <n-space justify="end">
                <n-button @click="showAuth = false">{{ t('cancel') }}</n-button>
                <n-button type="primary" @click="() => { auth.onConfirm(); showAuth = false }">
                    {{ t('confirm') }}
                </n-button>
            </n-space>
        </template>
    </n-modal>
</template>

<style scoped>
.header {
    position: sticky;
    top: 0;
    z-index: 100;
    background-color: var(--n-color);
}

.header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    height: 60px;
}

.header-left {
    display: flex;
    align-items: center;
    flex-shrink: 0;
}

.header-logo {
    display: block;
    width: 40px;
    height: 40px;
    margin-inline-start: 10px;
}

.header-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
    justify-content: flex-end;
}

.header-extra {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
}

.header-action-btn {
    flex-shrink: 0;
}

.mobile-menu-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--n-border-color);
}

.mobile-menu-action-btn {
    justify-content: flex-start;
}

@media (max-width: 768px) {
    .header-content {
        padding: 0 12px;
    }

    .header-logo {
        margin-inline-start: 0;
    }
}
.header-right-mobile{display:flex;align-items:center;flex-shrink:0} </style>
