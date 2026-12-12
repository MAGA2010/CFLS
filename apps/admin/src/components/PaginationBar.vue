<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{ page: number; pageSize: number; total: number; pageSizes?: number[] }>(),
  { pageSizes: () => [20, 50, 100] },
)

const emit = defineEmits<{ 'update:page': [number]; 'update:pageSize': [number] }>()

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1))
const to = computed(() => Math.min(props.total, props.page * props.pageSize))

function go(page: number): void {
  if (page < 1 || page > pageCount.value || page === props.page) return
  emit('update:page', page)
}

function changeSize(event: Event): void {
  const value = Number((event.target as HTMLSelectElement).value)
  if (Number.isFinite(value) && value > 0) emit('update:pageSize', value)
}
</script>

<template>
  <div class="pager">
    <p class="summary">
      共 <strong>{{ total }}</strong> 条<span v-if="total > 0">，当前 {{ from }}–{{ to }}</span>
    </p>
    <div class="controls">
      <label class="size">
        <span class="faint">每页</span>
        <select class="select" :value="pageSize" aria-label="每页条数" @change="changeSize">
          <option v-for="size in pageSizes" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <div class="nav">
        <button type="button" class="btn btn-sm" :disabled="page <= 1" @click="go(page - 1)">上一页</button>
        <span class="page-no">{{ page }} / {{ pageCount }}</span>
        <button type="button" class="btn btn-sm" :disabled="page >= pageCount" @click="go(page + 1)">下一页</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 2px 0;
  flex-wrap: wrap;
}

.summary {
  font-size: 12.5px;
  color: var(--text-muted);
}

.controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.size {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
}

.size .select {
  width: 72px;
  height: 28px;
  padding: 0 6px;
  font-size: 12.5px;
}

.nav {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-no {
  font-size: 12.5px;
  color: var(--text-muted);
  min-width: 56px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
