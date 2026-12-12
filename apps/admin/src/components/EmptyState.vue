<script setup lang="ts">
withDefaults(defineProps<{ title?: string; description?: string }>(), {
  title: '暂无内容',
  description: '',
})
</script>

<template>
  <div class="empty">
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" fill="none">
      <rect x="8" y="10" width="32" height="28" rx="3" stroke="currentColor" stroke-width="1.6" />
      <path d="M8 18h32M16 25h16M16 31h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    </svg>
    <p class="title">{{ title }}</p>
    <p v-if="description" class="desc">{{ description }}</p>
    <div v-if="$slots.default" class="action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 48px 24px;
  color: var(--text-faint);
  text-align: center;
}

.title {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}

.desc {
  font-size: 12.5px;
  max-width: 420px;
}

.action {
  margin-top: 10px;
}
</style>
