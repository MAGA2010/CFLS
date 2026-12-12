<script setup lang="ts">
import { computed } from 'vue'
import { ENVIRONMENT_LABEL } from '@/lib/dict'
import { useSessionStore } from '@/stores/session'

const session = useSessionStore()

const label = computed(() => {
  const environment = session.environment
  const base = ENVIRONMENT_LABEL[environment] ?? environment
  return environment === 'production' ? base : `${base} · 合成数据`
})

const tone = computed(() => (session.environment === 'production' ? 'prod' : 'test'))
</script>

<template>
  <span class="env" :class="`env-${tone}`">
    <span class="dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<style scoped>
.env {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--warn-line);
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.env-prod {
  border-color: var(--danger-line);
  background: var(--danger-soft);
  color: var(--danger);
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
</style>
