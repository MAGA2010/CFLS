<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_LABEL, STATUS_TONE } from '@/lib/dict'

const props = defineProps<{ status: string }>()

const label = computed(() => STATUS_LABEL[props.status] ?? props.status)
const tone = computed(() => STATUS_TONE[props.status] ?? 'neutral')
</script>

<template>
  <span class="tag" :class="`tag-${tone}`">{{ label }}</span>
</template>

<style scoped>
.tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.tag-neutral {
  background: #f1f4f7;
  border-color: #dde4ea;
  color: #55636f;
}

.tag-warn {
  background: var(--warn-soft);
  border-color: var(--warn-line);
  color: var(--warn);
}

.tag-info {
  background: var(--info-soft);
  border-color: var(--info-line);
  color: var(--info);
}

.tag-ok {
  background: var(--ok-soft);
  border-color: var(--ok-line);
  color: var(--ok);
}
</style>
