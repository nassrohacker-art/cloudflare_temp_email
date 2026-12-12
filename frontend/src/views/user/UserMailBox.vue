<script setup>
import { computed, onMounted, ref } from 'vue';
import { useScopedI18n } from '@/i18n/app'
import { api } from '../../api'
import { useGlobalState } from '../../store'
import MailBox from '../../components/MailBox.vue';

const message = useMessage()
const { openSettings, userSettings, jwt } = useGlobalState()
const { t } = useScopedI18n('views.user.UserMailBox')
const mailBoxKey = ref("")
const addressFilterOptions = ref([]);
const displayAddressId = ref(0);
const showCredential = ref(false);
const mailboxCredential = ref("");

const fetchMailData = async (limit, offset) => {
    return await api.fetch(`/user_api/mails` + `?limit=${limit}` + `&offset=${offset}`);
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
const copyAddress = async () => {
    try {
        await navigator.clipboard.writeText(displayAddress.value);
        message.success('Copied');
    } catch (e) {
        message.error(e.message || 'copy failed');
    }
};
const revealCredential = async () => {
    try {
        if (displayAddressId.value) {
            const res = await api.fetch(`/user_api/bind_address_jwt/${displayAddressId.value}`);
            if (res && res.jwt) {
                mailboxCredential.value = res.jwt;
                showCredential.value = true;
                return;
            }
        }
        if (jwt.value) {
            mailboxCredential.value = jwt.value;
            showCredential.value = true;
            return;
        }
        message.error('Credential not available');
    } catch (e) {
        message.error(e.message || 'error');
    }
};
const copyCredential = async () => {
    try {
        await navigator.clipboard.writeText(mailboxCredential.value);
        message.success('Copied');
    } catch (e) {
        message.error(e.message || 'copy failed');
    }
};
const deleteMail = async (curMailId) => {
    await api.fetch(`/user_api/mails/${curMailId}`, { method: 'DELETE' });
};
onMounted(async () => {
    await fetchAddresData();
});
</script>
<template>
    <div style="margin-top: 10px;">
        <div class="user-mailbox-address" v-if="displayAddress">
            <span class="user-mailbox-address-text">{{ displayAddress }}</span>
            <n-button size="small" type="primary" @click="copyAddress">{{ t('Copy') }}</n-button>
        </div>
        <div class="user-mailbox-credential" v-if="displayAddress">
            <n-button size="small" type="primary" tertiary @click="revealCredential">Credential</n-button>
            <div v-if="showCredential && mailboxCredential" class="user-mailbox-credential-code">
                <span class="user-mailbox-credential-text">{{ mailboxCredential }}</span>
                <n-button size="small" type="primary" @click="copyCredential">{{ t('Copy') }}</n-button>
            </div>
            <div v-if="showCredential && mailboxCredential" class="user-mailbox-credential-hint">Paste this code into the Mailbox Credential tab to sign in again without your email and password.</div>
        </div>
        <div style="margin-top: 10px;">
            <MailBox :key="mailBoxKey" :enableUserDeleteEmail="openSettings.enableUserDeleteEmail" :fetchMailData="fetchMailData" :deleteMail="deleteMail" :showFilterInput="false" :show-pagination="false" :show-refresh="false" />
        </div>
    </div>
</template>
<style scoped>
.user-mailbox-address {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 4px 0 10px 0;
    text-align: center;
}

.user-mailbox-address-text {
    font-size: 16px;
    font-weight: 600;
    word-break: break-all;
}

.user-mailbox-credential {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    margin: 0 0 14px 0;
    text-align: center;
}

.user-mailbox-credential-code {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
}

.user-mailbox-credential-text {
    font-size: 12px;
    word-break: break-all;
}

.user-mailbox-credential-hint {
    font-size: 12px;
    color: #666;
    max-width: 480px;
}
</style>
