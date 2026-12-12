<script setup>
import { useGlobalState } from '../store'
import UserBar from './user/UserBar.vue'
import UserMailBox from './user/UserMailBox.vue'

const { userSettings, showUserSystem } = useGlobalState()
</script>

<template>
    <div v-if="showUserSystem">
        <UserBar />
        <UserMailBox v-if="userSettings.user_email" />
    </div>
</template>
