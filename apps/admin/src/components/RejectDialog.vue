<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ModalShell from './ModalShell.vue'
import { charCount } from '@/lib/format'

const props = defineProps<{ open: boolean; title: string; submitting?: boolean }>()
const emit = defineEmits<{ confirm: [reason: string]; close: [] }>()

const MAX = 500
const reason = ref('')
const touched = ref(false)

watch(
  () => props.open,
  (open) => {
    if (open) {
      reason.value = ''
      touched.value = false
    }
  },
)

const trimmed = computed(() => reason.value.trim())
const length = computed(() => charCount(trimmed.value))
const error = computed(() => {
  if (!touched.value) return ''
  if (length.value === 0) return '驳回原因必填'
  if (length.value > MAX) return `驳回原因不能超过 ${MAX} 字`
  return ''
})
const valid = computed(() => length.value > 0 && length.value <= MAX)

function submit(): void {
  touched.value = true
  if (!valid.value) return
  emit('confirm', trimmed.value)
}
</script>

<template>
  <ModalShell
    :open="open"
    title="驳回送审内容"
    description="驳回后内容回到草稿状态，作者可以看到你填写的原因。"
    :width="520"
    @close="emit('close')"
  >
    <div class="field">
      <label class="label" for="reject-reason">驳回原因<span class="req">*</span></label>
      <textarea
        id="reject-reason"
        v-model="reason"
        class="textarea"
        rows="4"
        maxlength="600"
        :aria-invalid="Boolean(error)"
        aria-describedby="reject-reason-hint"
        placeholder="例如：第三节缺少学校确认的升学数据，请补充后重新送审。"
        @blur="touched = true"
      />
      <div id="reject-reason-hint" class="meta">
        <span class="hint">{{ title }}</span>
        <span class="counter" :class="{ over: length > MAX }">{{ length }} / {{ MAX }}</span>
      </div>
      <p v-if="error" class="err" role="alert">{{ error }}</p>
    </div>

    <template #footer>
      <button type="button" class="btn" :disabled="submitting" @click="emit('close')">取消</button>
      <button type="button" class="btn btn-danger" :disabled="!valid || submitting" @click="submit">
        {{ submitting ? '提交中…' : '确认驳回' }}
      </button>
    </template>
  </ModalShell>
</template>

<style scoped>
.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.counter {
  font-size: 12px;
  color: var(--text-faint);
  font-variant-numeric: tabular-nums;
}

.counter.over {
  color: var(--danger);
}

.err {
  font-size: 12.5px;
  color: var(--danger);
}
</style>
