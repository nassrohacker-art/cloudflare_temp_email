<script setup>
import { computed } from 'vue';
import { useThemeVars } from 'naive-ui';
import { useGlobalState } from '../store';
import { utcToLocalDate } from '../utils';
import AiExtractInfo from './AiExtractInfo.vue';
import { useScopedI18n } from '@/i18n/app';
const { useUTCDate, isDark } = useGlobalState();
const themeVars = useThemeVars();
const mutedTextColor = computed(() => isDark.value
  ? themeVars.value.textColor3
  : `color-mix(in srgb, ${themeVars.value.textColor3} 65%, ${themeVars.value.textColor2})`);
const { t } = useScopedI18n('components.MailContentRenderer');
const props = defineProps({
  mail: { type: Object, required: true },
  showEMailTo: { type: Boolean, default: true },
  enableMailReadStatus: { type: Boolean, default: false },
  previewLineClamp: { type: Number, default: 0 },
});
const receivedAt = computed(() => new Date(`${props.mail.created_at}UTC`));
const senderName = computed(() => {
  const raw = String(props.mail.source || '').trim();
  const display = raw.split('<')[0].trim();
  if (display && !display.includes('@')) return display;
  const local = (display || raw).split('@')[0].replace(/[._-]+/g, ' ').trim();
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : raw;
});
const snippet = computed(() => {
  const text = String(props.mail.text || props.mail.subject || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return `${text.slice(0, 90)}...`;
});
</script>
<template>
  <div class="mail-summary mail-card">
    <div class="mail-card-top">
      <div class="mail-card-sender" :title="mail.source">
        <span v-if="enableMailReadStatus && mail.is_unread === 1" class="mail-summary-unread-dot" />
        <n-ellipsis>
          <n-text strong class="mail-card-sender-name">{{ senderName }}</n-text>
        </n-ellipsis>
      </div>
      <n-text depth="3" class="mail-summary-date mail-summary-muted" :title="utcToLocalDate(mail.created_at, useUTCDate.value)">
        <n-time v-if="!Number.isNaN(receivedAt.getTime())" :time="receivedAt" format="yyyy-MM-dd HH:mm:ss" :timezone="useUTCDate ? 'UTC' : undefined" />
        <span v-else>{{ mail.created_at }}</span>
      </n-text>
    </div>
    <div v-if="snippet" class="mail-card-snippet">
      <n-ellipsis :line-clamp="2" :tooltip="false">
        <n-text depth="3" class="mail-summary-muted">{{ snippet }}</n-text>
      </n-ellipsis>
    </div>
    <AiExtractInfo v-if="mail.aiExtractInfo" :ai-extract-info="mail.aiExtractInfo" />
  </div>
</template>
<style scoped>
.mail-summary {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  margin-bottom: 10px;
  background-color: var(--n-card-color, #ffffff);
  border: 1px solid var(--n-border-color);
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.mail-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.mail-card-sender {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.mail-card-sender-name {
  font-size: 16px;
}
.mail-card-snippet {
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
}
.mail-summary-unread-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #18a058;
}
.mail-summary-date {
  flex-shrink: 0;
  white-space: nowrap;
}
.mail-summary-muted {
  color: v-bind(mutedTextColor);
}
</style>
