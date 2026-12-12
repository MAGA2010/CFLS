<script setup lang="ts">
withDefaults(defineProps<{ message?: string; requestId?: string }>(), {
  message: '数据加载失败',
  requestId: '',
})

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state" role="alert">
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6" />
      <path d="M12 7.5v5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
      <circle cx="12" cy="16.4" r="1" fill="currentColor" />
    </svg>
    <div class="body">
      <p class="message">{{ message }}</p>
      <p v-if="requestId" class="rid">请求编号 <span class="mono">{{ requestId }}</span></p>
    </div>
    <button type="button" class="btn btn-sm" @click="emit('retry')">重试</button>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px;
  border: 1px solid var(--danger-line);
  background: var(--danger-soft);
  border-radius: var(--radius);
  color: var(--danger);
}

.body {
  flex: 1;
}

.message {
  font-size: 13.5px;
  font-weight: 500;
}

.rid {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--text-muted);
}
</style>
