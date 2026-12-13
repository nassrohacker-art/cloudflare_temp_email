<script setup>
import { computed, onMounted, ref } from 'vue';
import { useScopedI18n } from '@/i18n/app';
import { api } from '../../api';
import { useGlobalState } from '../../store';
import MailBox from '../../components/MailBox.vue';
import { hashPassword } from '@/utils';

const message = useMessage()
const { openSettings, userSettings, jwt } = useGlobalState()
const { t } = useScopedI18n('views.user.UserMailBox')
const mailBoxKey = ref("")
const addressFilterOptions = ref([]);
const displayAddressId = ref(0);
const mailCount = ref(0);
const fetchMailData = async (limit, offset) => {
  const res = await api.fetch(`/user_api/mails` + `?limit=${limit}` + `&offset=${offset}`);
  if (res && typeof res.count === 'number') mailCount.value = res.count;
  else if (Array.isArray(res?.results)) mailCount.value = res.results.length;
  return res;
};
const fetchAddresData = async () => {
  try {
    const { results } = await api.fetch(`/user_api/bind_address?limit=100&offset=0`);
    displayAddressId.value = results && results.length > 0 ? results[0].id : 0;
    addressFilterOptions.value = results.map((item) => {
      return {
        label: item.name,
        value: item.name
      }
    })
  } catch (e) {
    message.error(e.message || "error");
  }
};
const displayAddress = computed(() => {
  if (addressFilterOptions.value.length > 0) return addressFilterOptions.value[0].value;
  return userSettings.value.user_email;
});
const copyAddress = () => {
  if (displayAddress.value) {
    navigator.clipboard.writeText(displayAddress.value);
    message.success("Copied");
  }
};
const handleRefresh = () => {
  mailBoxKey.value = `${displayAddressId.value}-${Date.now()}`;
};
const deleteMail = async (mail) => {
  try {
    await api.deleteUserMail(mail.id);
    message.success(t('deleteSuccess'));
  } catch (e) {
    message.error(t('deleteFail'));
  }
};
const showChangePassword = ref(false);
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);
const openChangePassword = () => {
  newPassword.value = '';
  confirmPassword.value = '';
  showChangePassword.value = true;
};
const changePassword = async () => {
  if (!newPassword.value) {
    message.error('Please enter a new password');
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    message.error('Passwords do not match');
    return;
  }
  changingPassword.value = true;
  try {
    await api.userChangePassword(await hashPassword(newPassword.value));
    message.success('Password changed successfully');
    newPassword.value = '';
    confirmPassword.value = '';
    showChangePassword.value = false;
  } catch (e) {
    message.error(e.message || 'Failed to change password');
  } finally {
    changingPassword.value = false;
  }
};
onMounted(async () => {
  await fetchAddresData();
});
</script>
<template>
  <div class="user-mailbox">
    <div class="user-mailbox-address" v-if="displayAddress">
      <span class="user-mailbox-address-text">{{ displayAddress }}</span>
      <n-button class="user-mailbox-copy" size="medium" type="primary" @click="copyAddress">Copy</n-button>
    </div>
    <div class="user-mailbox-change-password">
      <n-button size="small" @click="openChangePassword">Change Password</n-button>
    </div>
    <div class="user-mailbox-header">
      <div class="user-mailbox-title">
        <span>Mail Box</span>
        <span class="user-mailbox-count">{{ mailCount }}</span>
      </div>
      <n-button class="user-mailbox-refresh" size="small" @click="handleRefresh">Refresh</n-button>
    </div>
    <div class="user-mailbox-top">
      <MailBox :key="mailBoxKey" :address="displayAddress" :address-filter-options="addressFilterOptions" :display-address-id="displayAddressId" :enable-user-delete-email="openSettings.enableUserDeleteEmail" :fetch-mail-data="fetchMailData" :delete-mail="deleteMail" :show-filter-input="false" :show-pagination="false" :show-refresh="false" />
    </div>
    </div>
    <n-modal v-model:show="showChangePassword" preset="dialog" title="Change Password">
      <n-form>
        <n-form-item label="New Password">
          <n-input v-model:value="newPassword" type="password" show-password-on="click" placeholder="" />
        </n-form-item>
        <n-form-item label="Confirm Password">
          <n-input v-model:value="confirmPassword" type="password" show-password-on="click" placeholder="" @keyup.enter="changePassword" />
        </n-form-item>
      </n-form>
      <template #action>
        <n-button type="primary" :loading="changingPassword" @click="changePassword">Change Password</n-button>
      </template>
    </n-modal>
  </div>
</template>
<style scoped>
.user-mailbox {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.user-mailbox-address {
  display: flex;
  align-items: center;
  justify-content: center;  background: #ffffff;  border-radius: 12px;  padding: 12px 16px; width: fit-content; max-width: 100%;
  gap: 8px;
  font-size: 19px;
      align-self: center;
      margin-top: 28px;
}
.user-mailbox-copy { font-size: 17px; } .user-mailbox-address-text {
  overflow-wrap: anywhere;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  line-clamp: 1;
  -webkit-box-orient: vertical;
}
.user-mailbox-header {
  display: flex;
  align-items: center;
  justify-content: space-between; padding: 0 12px;
  gap: 8px;
  margin-top: 24px;
}
.user-mailbox-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 700; margin-left: 12px;
}
.user-mailbox-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border-radius: 12px;
  background-color: #2080f0;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}
.user-mailbox-refresh {
  background-color: #ffffff !important;
  color: #333639 !important;
  border: 1px solid #d9d9d9 !important;
      margin-right: 12px;
}
.user-mailbox-top {
  margin-top: 28px;
}
</style>
