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
const user = ref({
  email: "",
  password: "",
  code: ""
});
const signupCfToken = ref(""); const signupName = computed({ get: () => user.value.email.split("@")[0], set: (v) => { } }); watch(() => user.value.email, () => { });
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
    await api.userLogin(user.value.email, hashPassword(user.value.password), loginCfToken.value);
    message.success(t('loginSuccess'));
    router.push(getRouterPathWithLang('/user'));
  } catch (e) {
    message.error(e.message || t('loginFail'));
  }
};
const onLoginTurnstileVerified = (token) => { loginCfToken.value = token }
const emailSignup = async () => {
  if (!user.value.email || !user.value.password) {
    message.error(t('pleaseInput'));
    return;
  }
  try {
    await api.userSignup(user.value.email, hashPassword(user.value.password), signupCfToken.value);
    tabValue.value = 'signin';
    message.success(t('signupSuccess'));
  } catch (e) {
    message.error(e.message || t('signupFail'));
  }
};
const onSignupTurnstileVerified = (token) => { signupCfToken.value = token }
const emailReset = async () => {
  if (!user.value.email || !user.value.password || !user.value.code) {
    message.error(t('pleaseInput'));
    return;
  }
  try {
    await api.userResetPassword(user.value.email, hashPassword(user.value.password), user.value.code, resetCfToken.value);
    tabValue.value = 'signin';
    message.success(t('resetSuccess'));
  } catch (e) {
    message.error(e.message || t('resetFail'));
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
  if (userTab.value) {
    tabValue.value = userTab.value;
  }
});
</script>
<template>
  <n-card class="user-login">
    <div class="auth-tab-row">
      <button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'signin' }" @click="handleTabChange('signin')">{{ t('signIn') }}</button>
      <button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'signup' }" @click="handleTabChange('signup')">{{ t('signUp') }}</button>
      <button type="button" class="auth-tab-btn" :class="{ active: tabValue === 'reset' }" @click="handleTabChange('reset')">{{ t('resetPassword') }}</button>
    </div>
    <n-tabs v-model:value="tabValue" type="line" animated :show-pane="false" style="display: none">
      <n-tab-pane name="signin" :tab="t('signIn')">
        <n-form :model="user" label-placement="top">
          <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
          <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
            <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onLoginTurnstileVerified" />
          </n-form-item>
          <n-button type="primary" block @click="emailLogin">{{ t('signIn') }}</n-button>
        </n-form>
      </n-tab-pane>
      <n-tab-pane name="signup" :tab="t('signUp')">
        <n-form :model="user" label-placement="top">
          <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
            <Turnstile ref="signupTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onSignupTurnstileVerified" />
          </n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableEmailVerify" :label="t('verifyCode')">
            <n-input-group>
              <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
              <n-button type="primary" @click="sendSignupCode">{{ t('sendCode') }}</n-button>
            </n-input-group>
          </n-form-item>
          <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
          <n-form-item :label="t('username')"><n-input v-model:value="signupName" :placeholder="t('username')" /></n-form-item>
          <n-button type="primary" block @click="emailSignup">{{ t('signUp') }}</n-button>
        </n-form>
      </n-tab-pane>
      <n-tab-pane name="reset" :tab="t('resetPassword')">
        <n-form :model="user" label-placement="top">
          <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
            <Turnstile ref="resetTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onResetTurnstileVerified" />
          </n-form-item>
          <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableEmailVerify" :label="t('verifyCode')">
            <n-input-group>
              <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
              <n-button type="primary" @click="sendResetCode">{{ t('sendCode') }}</n-button>
            </n-input-group>
          </n-form-item>
          <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
          <n-button type="primary" block @click="emailReset">{{ t('resetPassword') }}</n-button>
        </n-form>
      </n-tab-pane>
    </n-tabs>
    <div v-if="tabValue === 'signin'" class="tab-pane-body">
      <n-form :model="user" label-placement="top">
        <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
        <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
          <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onLoginTurnstileVerified" />
        </n-form-item>
        <n-button type="primary" block @click="emailLogin">{{ t('signIn') }}</n-button>
      </n-form>
    </div>
    <div v-if="tabValue === 'signup'" class="tab-pane-body">
      <n-form :model="user" label-placement="top">
        <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
          <Turnstile ref="signupTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onSignupTurnstileVerified" />
        </n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableEmailVerify" :label="t('verifyCode')">
          <n-input-group>
            <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
            <n-button type="primary" @click="sendSignupCode">{{ t('sendCode') }}</n-button>
          </n-input-group>
        </n-form-item>
        <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
        <n-form-item :label="t('username')"><n-input v-model:value="signupName" :placeholder="t('username')" /></n-form-item>
        <n-button type="primary" block @click="emailSignup">{{ t('signUp') }}</n-button>
      </n-form>
    </div>
    <div v-if="tabValue === 'reset'" class="tab-pane-body">
      <n-form :model="user" label-placement="top">
        <n-form-item :label="t('email')"><n-input v-model:value="user.email" :placeholder="t('email')" /></n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableTurnstile" :label="t('verify')">
          <Turnstile ref="resetTurnstileRef" v-if="openSettings.enableTurnstile" @verified="onResetTurnstileVerified" />
        </n-form-item>
        <n-form-item v-if="openSettings.enableUserSystem && openSettings.enableEmailVerify" :label="t('verifyCode')">
          <n-input-group>
            <n-input v-model:value="user.code" :placeholder="t('verifyCode')" />
            <n-button type="primary" @click="sendResetCode">{{ t('sendCode') }}</n-button>
          </n-input-group>
        </n-form-item>
        <n-form-item :label="t('password')"><n-input v-model:value="user.password" type="password" show-password-on="mousedown" :placeholder="t('password')" /></n-form-item>
        <n-button type="primary" block @click="emailReset">{{ t('resetPassword') }}</n-button>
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
.tab-pane-body {
  padding-top: 4px;
}
@media (max-width: 600px) {
  .user-login {
    width: 100%;
  }
}
</style>
