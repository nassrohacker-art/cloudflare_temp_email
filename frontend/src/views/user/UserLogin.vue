<script setup>
import { useMessage } from 'naive-ui'
import { computed, onMounted, ref, watch } from "vue";import { useRouter } from 'vue-router';
import { useScopedI18n } from '@/i18n/app'

import { api } from '../../api';
import { useGlobalState } from '../../store'
import { getRouterPathWithLang, hashPassword } from '../../utils';

import Turnstile from '../../components/Turnstile.vue';

const {
    userJwt, userOpenSettings, openSettings, jwt, userTab,
    userOauth2SessionState, userOauth2SessionClientID
} = useGlobalState()
const message = useMessage();

const { t } = useScopedI18n('views.user.UserLogin')

const tabValue = ref("signin"); const router = useRouter(); const mailboxCredential = ref(''); const openMailboxWithCredential = () => { const credential = mailboxCredential.value.trim(); if (!credential) { message.error('Please paste your mailbox access credential'); return; } jwt.value = credential; router.push(getRouterPathWithLang('/')); };
const showModal = ref(false);
const user = ref({
    email: "",
    password: "",
    code: ""
});
const signupCfToken = ref(""); const signupName = computed({ get: () => user.value.email.split("@")[0], set: (v) => { user.value.email = v.trim().toLowerCase().split("@")[0] ? v.trim().toLowerCase().split("@")[0] + "@email2pas.cv" : ""; } }); const signupCredential = ref(""); watch(() => user.value.email, (v) => { if (tabValue.value === 'signup') { const n = (v || '').trim().toLowerCase().split('@')[0]; if (n && !v.includes('@')) user.value.email = n + '@email2pas.cv'; } });; const showSignupCredential = () => { if (jwt.value) { signupCredential.value = jwt.value; } else { message.info("Sign in and open your mailbox first, then your mailbox credential will be shown here."); } };
const resetCfToken = ref("")
const loginCfToken = ref("")
const signupTurnstileRef = ref(null)
const resetTurnstileRef = ref(null)
const loginTurnstileRef = ref(null)

const emailLogin = async () => {
    if (!user.value.email || !user.value.password) {
        message.error(t('pleaseInput'));
        return;
    }
    try {
        const res = await api.fetch(`/user_api/login`, {
            method: "POST",
            body: JSON.stringify({
                email: user.value.email,
                // hash password
                password: await hashPassword(user.value.password),
                cf_token: loginCfToken.value
            })
        });
        userJwt.value = res.jwt; userTab.value = 'user_mail_box_tab';
        location.reload();
    } catch (error) {
        message.error(error.message || "login failed");
        loginTurnstileRef.value?.refresh?.();
    }
};

const verifyCodeExpire = ref(0);
const verifyCodeTimeout = ref(0);

const getVerifyCodeTimeout = () => {
    if (!verifyCodeExpire.value || verifyCodeExpire.value < new Date().getTime()) return 0;
    return Math.round((verifyCodeExpire.value - new Date().getTime()) / 1000);
};

const sendVerificationCode = async () => {
    if (!user.value.email) {
        message.error(t('pleaseInputEmail'));
        return;
    }
    const currentCfToken = showModal.value ? resetCfToken.value : signupCfToken.value;
    if (openSettings.value.cfTurnstileSiteKey && !currentCfToken && userOpenSettings.value.enableMailVerify) {
        message.error(t('pleaseCompleteTurnstile'));
        return;
    }
    try {
        const res = await api.fetch(`/user_api/verify_code`, {
            method: "POST",
            body: JSON.stringify({
                email: user.value.email,
                cf_token: currentCfToken
            })
        });
        if (res && res.expirationTtl) {
            message.success(t('verifyCodeSent', { timeout: res.expirationTtl }));
            verifyCodeExpire.value = new Date().getTime() + res.expirationTtl * 1000;
            const intervalId = setInterval(() => {
                verifyCodeTimeout.value = getVerifyCodeTimeout();
                if (verifyCodeTimeout.value <= 0) {
                    clearInterval(intervalId);
                    verifyCodeTimeout.value = 0;
                }
            }, 1000);
        }
    } catch (error) {
        message.error(error.message || "send verification code failed");
    }
    if (showModal.value) {
        resetTurnstileRef.value?.refresh?.();
    } else {
        signupTurnstileRef.value?.refresh?.();
    }
};

const emailSignup = async () => {
    if (!user.value.email || !user.value.password) {
        message.error(t('pleaseInput'));
        return;
    }
    if (!user.value.code && userOpenSettings.value.enableMailVerify) {
        message.error(t('pleaseInputCode'));
        return;
    }
    try {
        const res = await api.fetch(`/user_api/register`, {
            method: "POST",
            body: JSON.stringify({
                email: user.value.email,
                // hash password
                password: await hashPassword(user.value.password),
                code: user.value.code,
                cf_token: showModal.value ? resetCfToken.value : signupCfToken.value
            }),
            message: message
        });
        if (res) {
                user.value.password = ""; user.value.code = ""; tabValue.value = "signin"; router.push(getRouterPathWithLang('/user')).catch(() => {}); //     // tab so they sign in again with the password they just chose.     user.value.password = "";     user.value.code = "";     tabValue.value = "signin";     message.success(t('pleaseLogin'));     router.push(getRouterPathWithLang('/user')).catch(() => {});
            message.success(t('pleaseLogin'));
        }
        showModal.value = false;
    } catch (error) {
        message.error(error.message || "register failed");
    }
};


const oauth2Login = async (clientID) => {
    try {
        userOauth2SessionClientID.value = clientID;
        userOauth2SessionState.value = Math.random().toString(36).substring(2);
        const res = await api.fetch(`/user_api/oauth2/login_url?clientID=${clientID}&state=${userOauth2SessionState.value}`);
        // redirect to oauth2 login page
        location.href = res.url;
    } catch (error) {
        message.error(error.message || "login failed");
    }
};

onMounted(async () => {

});
</script>

<template>
    <div class="center">
        <div class="auth-tab-row" v-if="userOpenSettings.fetched"><button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'signin' }" @click="tabValue = 'signin'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg><span>{{ t('login') }}</span></button><button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'credential' }" @click="tabValue = 'credential'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5 12 13l8.5-5.5"/></svg><span>Mailbox Credential</span></button><button type="button" v-if="userOpenSettings.enable" class="auth-tab-btn" :class="{ active: tabValue === 'signup' }" @click="tabValue = 'signup'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="4"/><path d="M2.5 21c0-3.6 3.4-6 7.5-6 1.5 0 2.9.3 4 1"/><path d="M18 8v6M15 11h6"/></svg><span>{{ t('register') }}</span></button></div><n-tabs v-model:value="tabValue" size="small" type="segment" v-if="userOpenSettings.fetched" justify-content="space-evenly" class="auth-tabs">
            <n-tab-pane name="signin" :tab="t('login')">
                <n-form>
                    <n-form-item-row :label="t('email')" required>
                        <n-input v-model:value="user.email" />
                    </n-form-item-row>
                    <n-form-item-row :label="t('password')" required>
                        <n-input v-model:value="user.password" type="password" show-password-on="click"
                            @keyup.enter="emailLogin" />
                    </n-form-item-row>
                    <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableGlobalTurnstileCheck" v-model:value="loginCfToken" />
                    <n-button @click="emailLogin" type="primary" block secondary strong>
                        {{ t('login') }}
                    </n-button>
                    <n-button @click="showModal = true" type="info" quaternary size="tiny">
                        {{ t('forgotPassword') }}
                    </n-button>
                    <n-button @click="oauth2Login(item.clientID)" v-for="item in userOpenSettings.oauth2ClientIDs"
                        :key="item.clientID" block secondary strong>
                        <template #icon v-if="item.icon">
                            <span class="oauth2-icon" v-html="item.icon"></span>
                        </template>
                        {{ t('loginWith', { provider: item.name }) }}
                    </n-button>
                </n-form>
            </n-tab-pane>
            <n-tab-pane name="credential" tab="Mailbox Credential"><n-form><p style="margin: 0 0 10px 0;">Paste your mailbox access credential to open the mailbox without signing in to an account.</p><n-form-item-row label="Mailbox credential"><n-input type="textarea" v-model:value="mailboxCredential" placeholder="Paste your mailbox access credential here" :autosize="{ minRows: 3, maxRows: 6 }" /></n-form-item-row><n-button type="primary" block secondary strong @click="openMailboxWithCredential">Open Mailbox</n-button></n-form></n-tab-pane><n-tab-pane v-if="userOpenSettings.enable" name="signup" :tab="t('register')">
                <n-form>
                    <n-form-item-row :label="t('email')" required>
                        <div style="display:flex;flex-direction:column;gap:8px;width:100%"><n-input-group><n-input v-model:value="signupName"><template #suffix>@email2pas.cv</template></n-input></n-input-group></div>
                    </n-form-item-row>
                    <n-form-item-row :label="t('password')" required>
                        <n-input v-model:value="user.password" type="password" show-password-on="click"
                            @keyup.enter="emailSignup" />
                    </n-form-item-row>
                    <Turnstile ref="signupTurnstileRef" v-if="userOpenSettings.enableMailVerify" v-model:value="signupCfToken" />
                    <n-form-item-row v-if="userOpenSettings.enableMailVerify" :label="t('verifyCode')" required>
                        <n-input-group>
                            <n-input v-model:value="user.code" />
                            <n-button @click="sendVerificationCode" style="margin-bottom: 0" type="primary" ghost
                                :disabled="verifyCodeTimeout > 0">
                                {{ verifyCodeTimeout > 0 ? t('waitforVerifyCode', { timeout: verifyCodeTimeout })
                                    : t('sendVerificationCode') }}
                            </n-button>
                        </n-input-group>
                    </n-form-item-row>
                    <Turnstile ref="signupTurnstileRef" v-if="!userOpenSettings.enableMailVerify" v-model:value="signupCfToken" />
                </n-form>
                <n-button @click="emailSignup" type="primary" block secondary strong>
                    {{ t('register') }}
                </n-button>
            </n-tab-pane>
        </n-tabs>
        <n-modal v-model:show="showModal" style="max-width: 600px;" preset="card" :title="t('forgotPassword')">
            <n-form v-if="userOpenSettings.enable && userOpenSettings.enableMailVerify">
                <n-form-item-row :label="t('email')" required>
                    <n-input v-model:value="user.email" />
                </n-form-item-row>
                <n-form-item-row :label="t('password')" required>
                    <n-input v-model:value="user.password" type="password" show-password-on="click"
                        @keyup.enter="emailSignup" />
                </n-form-item-row>
                <Turnstile ref="resetTurnstileRef" v-model:value="resetCfToken" />
                <n-form-item-row :label="t('verifyCode')" required>
                    <n-input-group>
                        <n-input v-model:value="user.code" />
                        <n-button @click="sendVerificationCode" style="margin-bottom: 0" type="primary" ghost
                            :disabled="verifyCodeTimeout > 0">
                            {{ verifyCodeTimeout > 0 ? t('waitforVerifyCode', { timeout: verifyCodeTimeout })
                                : t('sendVerificationCode') }}
                        </n-button>
                    </n-input-group>
                </n-form-item-row>
                <n-button @click="emailSignup" type="primary" block secondary strong>
                    {{ t('resetPassword') }}
                </n-button>
            </n-form>
            <n-alert v-else :show-icon="false" :bordered="false">
                <span>
                    {{ t('cannotForgotPassword') }}
                </span>
            </n-alert>
        </n-modal>
    </div>
</template>

<style scoped>
.center {
    display: flex;
    text-align: center;
    place-items: center; flex-direction: column;
    justify-content: center;
}

.n-button {
    margin-top: 10px;
}

.oauth2-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
}

.oauth2-icon :deep(svg) {
    width: 100%;
    height: 100%;
}
.auth-tabs{width:100%} .auth-tabs :deep(.n-tabs-nav){display:none} .auth-tabs :deep(.n-tabs-wrapper){width:100%} .auth-tabs :deep(.n-tabs-tab){flex:1 1 0!important;min-width:0!important;padding:8px 2px!important;white-space:nowrap!important;text-align:center;line-height:1.3;font-size:14px;color:#334155} .auth-tabs :deep(.n-tabs-tab--active){color:#fff!important} .auth-tab-row{display:flex;flex-wrap:wrap;gap:10px;width:100%;margin-bottom:16px} .auth-tab-btn{flex:1 1 auto;min-width:max-content;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:6px;padding:11px 14px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-size:14px;font-weight:600;line-height:1.25;cursor:pointer;white-space:nowrap;text-align:center;overflow:visible} .auth-tab-btn svg{width:18px;height:18px;flex-shrink:0} .auth-tab-btn span{flex-shrink:0;white-space:nowrap}.auth-tab-btn.active{background:#2563eb;border-color:#2563eb;color:#fff} @media (max-width:768px){.auth-tab-row{gap:8px}.auth-tab-btn{flex:1 1 auto;min-width:max-content;font-size:13px;padding:10px 12px;gap:6px}.auth-tab-btn svg{width:16px;height:16px}}</style>
