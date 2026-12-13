<script setup>
import { onMounted } from 'vue'
 
import { useRouter } from 'vue-router'
import { useGlobalState } from '../../store'
import { api } from '../../api'
import UserLogin from './UserLogin.vue'

const message = useMessage()
const router = useRouter()
const {
    userSettings,
    userJwt,
    userOpenSettings
} = useGlobalState()
 
const clearExpiredStoredToken = () => { const token = userJwt.value; if (!token) return; try { const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); const payload = JSON.parse(atob(base64.padEnd(base64.length + (4 - base64.length % 4) % 4, "="))); if (payload.exp && payload.exp * 1000 <= Date.now()) userJwt.value = ""; } catch { /* not a decodable JWT: leave it for the server to reject */ } }; onMounted(async () => { clearExpiredStoredToken();
    await api.getUserOpenSettings(message);
    // make sure user_id is fetched
    if (!userSettings.value.user_id) { if (userJwt.value) userSettings.value.fetched = false; await api.getUserSettings(message); }
});
</script>
<template>
    <div>
        <n-card :bordered="false" embedded v-if="!userSettings.fetched">
            <n-skeleton style="height: 50vh" />
        </n-card>
        <div v-else-if="userSettings.user_email"></div>
        <div v-else class="center">
            <n-card :bordered="false" embedded style="max-width: 600px;">
                 
                     
                 
                <UserLogin />
            </n-card>
        </div>
    </div>
</template>
<style scoped>
.n-alert {
    margin-top: 10px;
    margin-bottom: 10px;
    text-align: center;
}

.center {
    display: flex;
    text-align: center;
    place-items: center;
    justify-content: center;
    margin: 20px;
}
</style>
