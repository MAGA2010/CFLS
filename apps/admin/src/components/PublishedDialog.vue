<script setup lang="ts">
import { ref } from 'vue'
import ModalShell from './ModalShell.vue'
import AppIcon from './AppIcon.vue'
import { copyText } from '@/lib/clipboard'
import { formatDateTime } from '@/lib/format'

const props = defineProps<{
  open: boolean
  title: string
  publishedAt: string | null
  contentId: string | null
}>()

const emit = defineEmits<{ close: [] }>()
const copied = ref(false)

async function copyId(): Promise<void> {
  if (!props.contentId) return
  copied.value = await copyText(props.contentId)
}
</script>

<template>
  <ModalShell
    :open="open"
    title="已发布"
    description="内容现在可以在小程序与公开接口看到。下面的编号用于和小程序端对账。"
    :width="500"
    @close="emit('close')"
  >
    <dl class="result">
      <div>
        <dt>标题</dt>
        <dd>{{ title }}</dd>
      </div>
      <div>
        <dt>发布时间</dt>
        <dd>{{ formatDateTime(publishedAt) }}</dd>
      </div>
      <div>
        <dt>内容编号</dt>
        <dd class="id-row">
          <span class="mono id">{{ contentId }}</span>
          <button type="button" class="btn btn-sm" @click="copyId">
            <AppIcon name="copy" :size="14" />
            {{ copied ? '已复制' : '复制' }}
          </button>
        </dd>
      </div>
    </dl>

    <template #footer>
      <button type="button" class="btn btn-primary" @click="emit('close')">知道了</button>
    </template>
  </ModalShell>
</template>

<style scoped>
.result {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

dt {
  font-size: 11.5px;
  color: var(--text-faint);
}

dd {
  margin: 2px 0 0;
  font-size: 13.5px;
  word-break: break-all;
}

.id-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.id {
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--surface-sunken);
}
</style>
