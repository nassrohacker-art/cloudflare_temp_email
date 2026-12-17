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
const tabValue = ref("signin"); const router = useRouter();
const showModal = ref(false);
const showInstall = ref(false);
let deferredInstallPrompt = null;
const installApp = async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') showInstall.value = false;
  deferredInstallPrompt = null;
  window.__installPrompt = null;
};
const user = ref({
  email: "",
  password: "",
  code: ""
});
const signupCfToken = ref(""); const signupName = computed({ get: () => user.value.email.split("@")[0], set: (v) => { } }); watch(() => user.value.email, () => { });
const resetCfToken = ref("")
const loginCfToken = ref(""); const loginEmailFocused = ref(false); const loginPasswordFocused = ref(false); const signupNameFocused = ref(false);
const signupTurnstileRef = ref(null)
const resetTurnstileRef = ref(null)
const loginTurnstileRef = ref(null)
const emailLogin = async () => {
  if (!user.value.email || !user.value.password) {
    message.error(t('pleaseInput'));
    return;
  }
  try {
    const loginEmail = user.value.email.trim(); const normalizedLoginEmail = loginEmail.includes('@') ? loginEmail : loginEmail + '@email2pas.cv'; await api.userLogin(normalizedLoginEmail, await hashPassword(user.value.password), loginCfToken.value);
    message.success(t('loginSuccess'));
    router.push(getRouterPathWithLang('/user'));
  } catch (e) {
    message.error(e.message || t('loginFail')); resetLoginTurnstile();
  }
};
const onLoginTurnstileVerified = (token) => { loginCfToken.value = token }; const resetLoginTurnstile = () => { loginCfToken.value = ""; loginTurnstileRef.value?.refresh?.(); }; const resetSignupTurnstile = () => { signupCfToken.value = ""; signupTurnstileRef.value?.refresh?.(); }; const resetResetTurnstile = () => { resetCfToken.value = ""; resetTurnstileRef.value?.refresh?.(); };
const emailSignup = async () => {
  if (!user.value.email || !user.value.password) {
    message.error(t('pleaseInput'));
    return;
  }
  try {
    await api.userSignup(signupName.value + '@email2pas.cv', await hashPassword(user.value.password), signupCfToken.value, user.value.code);
    tabValue.value = 'signin';
    message.success(t('signupSuccess'));
  } catch (e) {
    message.error(e.message || t('signupFail')); resetSignupTurnstile();
  }
};
const onSignupTurnstileVerified = (token) => { signupCfToken.value = token }
const emailReset = async () => {
  if (!user.value.email || !user.value.password || !user.value.code) {
    message.error(t('pleaseInput'));
    return;
  }
  try {
    await api.userResetPassword(user.value.email, await hashPassword(user.value.password), user.value.code, resetCfToken.value);
    tabValue.value = 'signin';
    message.success(t('resetSuccess'));
  } catch (e) {
    message.error(e.message || t('resetFail')); resetResetTurnstile();
  }
};
const onResetTurnstileVerified = (token) => { resetCfToken.value = token }
const sendSignupCode = async () => {
  if (!user.value.email) { message.error(t('pleaseInputEmail')); return; }
  try { await api.sendSignupCode(user.value.email, signupCfToken.value); message.success(t('codeSent')); } catch (e) { message.error(e.message || t('sendFail')); }
};
const sendResetCode = async () => {
  if (!user.value.email) { message.error(t('pleaseInputEmail')); return; }
  try { await api.sendResetCode(user.value.email, resetCfToken.value); message.success(t('codeSent')); } catch (e) { message.error(e.message || t('sendFail')); }
};
const handleTabChange = (v) => { tabValue.value = v; };
const emailLoginWithGoogle = async () => { try { await api.userLoginWithGoogle(userOauth2SessionState.value, userOauth2SessionClientID.value); message.success(t('loginSuccess')); router.push(getRouterPathWithLang('/user')); } catch (e) { message.error(e.message || t('loginFail')); } };
const emailLoginWithGithub = async () => { try { await api.userLoginWithGithub(userOauth2SessionState.value, userOauth2SessionClientID.value); message.success(t('loginSuccess')); router.push(getRouterPathWithLang('/user')); } catch (e) { message.error(e.message || t('loginFail')); } };
const getOauth2SessionStateAndCode = () => {
  const state = new URLSearchParams(window.location.search).get('state');
  const code = new URLSearchParams(window.location.search).get('code');
  if (state && code) { return { state, code }; }
  return null;
};
onMounted(async () => {
    const syncInstallPrompt = () => {
      if (window.__installPrompt) {
        deferredInstallPrompt = window.__installPrompt;
        showInstall.value = true;
      }
    };
  syncInstallPrompt();
  window.addEventListener('installpromptready', syncInstallPrompt);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstallPrompt = e; showInstall.value = true; });
  window.addEventListener('appinstalled', () => { showInstall.value = false; deferredInstallPrompt = null; });
  await api.getSettings(message);
  const oauth2Session = getOauth2SessionStateAndCode();
  if (oauth2Session) {
    const { state, code } = oauth2Session;
    if (state.startsWith('google')) {
      userOauth2SessionClientID.value = code;
      await emailLoginWithGoogle();
    } else if (state.startsWith('github')) {
      userOauth2SessionClientID.value = code;
      await emailLoginWithGithub();
    }
  }
  if (userTab.value === 'signin' || userTab.value === 'signup') {
    tabValue.value = userTab.value;
  }
});
</script>
<template>
  <n-card class="user-login">
    <div class="auth-tab-row">
      <button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'signin' }" @click="handleTabChange('signin')">{{ t('signIn') }}</button>
      <button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'signup' }" @click="handleTabChange('signup')">{{ t('signUp') }}</button>
      
    </div>
    <n-tabs v-model:value="tabValue" type="line" animated :show-pane="false" style="display: none">
      <n-tab-pane name="signin" :tab="t('signIn')">
        <n-form :model="user" label-placement="top">
          <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
          <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="click" :placeholder="loginPasswordFocused ? '' : t('password')" @focus="loginPasswordFocused = true" @blur="loginPasswordFocused = false" /></n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
            <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableTurnstile" v-model:value="loginCfToken" @verified="onLoginTurnstileVerified" />
          </n-form-item>
          <n-button type="primary" block @click="emailLogin">{{ t('signIn') }}</n-button>
        </n-form>
      </n-tab-pane>
      <n-tab-pane name="signup" :tab="t('signUp')">
        <n-form :model="user" label-placement="top">
          <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
          
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableEmailVerify" :label="t('verifyCode')">
            <n-input-group>
              <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
              <n-button type="primary" @click="sendSignupCode">{{ t('sendCode') }}</n-button>
            </n-input-group>
          </n-form-item>
          <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="click" :placeholder="loginPasswordFocused ? '' : t('password')" @focus="loginPasswordFocused = true" @blur="loginPasswordFocused = false" /></n-form-item>
          
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')"><Turnstile ref="signupTurnstileRef" v-if="openSettings.enableTurnstile" v-model:value="signupCfToken" @verified="onSignupTurnstileVerified" /></n-form-item><n-button type="primary" block @click="emailSignup">{{ t('signUp') }}</n-button>
        </n-form>
      </n-tab-pane>
      
    </n-tabs>
    <div v-if="tabValue === 'signin'" class="tab-pane-body">
      <n-form :model="user" label-placement="top">
        <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="loginEmailFocused ? '' : t('email')" @focus="loginEmailFocused = true" @blur="loginEmailFocused = false" /></n-form-item>
        <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="click" :placeholder="loginPasswordFocused ? '' : t('password')" @focus="loginPasswordFocused = true" @blur="loginPasswordFocused = false" /></n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
          <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableTurnstile" v-model:value="loginCfToken" @verified="onLoginTurnstileVerified" />
        </n-form-item>
        <n-button type="primary" block @click="emailLogin">{{ t('signIn') }}</n-button>
        <button v-if="showInstall" type="button" class="install-app-btn" @click="installApp">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m6 11 6 6 6-6"/><path d="M4 21h16"/></svg>
          Install Emails app
        </button>
      </n-form>
    </div>
    <div v-if="tabValue === 'signup'" class="tab-pane-body">
      <n-form :model="user" label-placement="top">
        <n-form-item label="Name"><n-input v-model:value="user.email" :placeholder="signupNameFocused ? '' : 'Name'" @focus="signupNameFocused = true" @blur="signupNameFocused = false"><template #suffix>@email2pas.cv</template></n-input></n-form-item>
        
        <n-form-item v-if="false" :label="t('verifyCode')">
          <n-input-group>
            <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
            <n-button type="primary" @click="sendSignupCode">{{ t('sendCode') }}</n-button>
          </n-input-group>
        </n-form-item>
        <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="click" :placeholder="loginPasswordFocused ? '' : t('password')" @focus="loginPasswordFocused = true" @blur="loginPasswordFocused = false" /></n-form-item>
        
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')"><Turnstile ref="signupTurnstileRef" v-if="openSettings.enableTurnstile" v-model:value="signupCfToken" @verified="onSignupTurnstileVerified" /></n-form-item><n-button type="primary" block @click="emailSignup">{{ t('signUp') }}</n-button>
        <button v-if="showInstall" type="button" class="install-app-btn" @click="installApp">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m6 11 6 6 6-6"/><path d="M4 21h16"/></svg>
          Install Emails app
        </button>
      </n-form>
    </div>
    
  </n-card>
</template>
<style scoped>
.user-login {
  width: 500px;
  margin: 0 auto;
}
.auth-tab-row {
  display: flex;
  width: 100%;
  margin-bottom: 16px;
}
.auth-tab-btn {
  flex: 1;
  padding: 10px 4px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #666;
  font-size: 14px;
  cursor: pointer;
}
.auth-tab-btn.active {
  color: #2080f0;
  border-bottom-color: #2080f0;
  font-weight: 600;
}
.install-app-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; margin-top: 12px; padding: 12px; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer; }
.install-app-btn svg { width: 18px; height: 18px; flex: none; }
.tab-pane-body {
  padding-top: 4px;
}
@media (max-width: 600px) {
  .user-login {
    width: 100%;
  }
}
</style>
