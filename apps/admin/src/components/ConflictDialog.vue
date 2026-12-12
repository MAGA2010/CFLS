<script setup lang="ts">
import ModalShell from './ModalShell.vue'

withDefaults(
  defineProps<{
    open: boolean
    localVersion: number | null
    serverVersion: number | null
    canCopy?: boolean
    context?: string
  }>(),
  { canCopy: true, context: '' },
)

const emit = defineEmits<{ copy: []; load: []; later: [] }>()
</script>

<template>
  <ModalShell
    :open="open"
    title="内容已被他人修改"
    :description="context || '你手上的版本不是服务端的最新版本，直接保存会覆盖对方的修改。'"
    :width="500"
    @close="emit('later')"
  >
    <dl class="versions">
      <div>
        <dt>你的版本</dt>
        <dd class="mono">v{{ localVersion ?? '—' }}</dd>
      </div>
      <div>
        <dt>服务端最新</dt>
        <dd class="mono strong">v{{ serverVersion ?? '—' }}</dd>
      </div>
    </dl>
    <p class="note">关闭本窗口不会丢失你已填写的内容。</p>

    <template #footer>
      <button type="button" class="btn" @click="emit('later')">稍后处理</button>
      <button type="button" class="btn" :disabled="!canCopy" @click="emit('copy')">
        复制我的修改
      </button>
      <button type="button" class="btn btn-primary" @click="emit('load')">加载最新版本</button>
    </template>
  </ModalShell>
</template>

<style scoped>
.versions {
  display: flex;
  gap: 10px;
  margin: 0 0 12px;
}

.versions > div {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

dt {
  font-size: 11.5px;
  color: var(--text-faint);
}

dd {
  margin: 2px 0 0;
  font-size: 15px;
}

.strong {
  color: var(--text);
  font-weight: 600;
}

.note {
  font-size: 12.5px;
  color: var(--text-muted);
}
</style>
