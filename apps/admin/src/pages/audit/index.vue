<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as api from '@/api'
import type { AuditEvent } from '@/api/types'
import DataTableWrap from '@/components/DataTableWrap.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { AUDIT_ACTION_LABEL, AUDIT_RESULT_LABEL } from '@/lib/dict'
import { describeError } from '@/lib/errors'
import { actorLabel, formatDateTime, shortId } from '@/lib/format'
import { useSessionStore } from '@/stores/session'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const items = ref<AuditEvent[]>([])
const total = ref(0)
const loading = ref(true)
const errorMessage = ref('')

const actionOptions = Object.entries(AUDIT_ACTION_LABEL)

const filters = computed(() => ({
  action: typeof route.query.action === 'string' && route.query.action ? route.query.action : undefined,
  from: typeof route.query.from === 'string' && route.query.from ? route.query.from : undefined,
  to: typeof route.query.to === 'string' && route.query.to ? route.query.to : undefined,
  page: (() => {
    const value = Number(route.query.page)
    return Number.isInteger(value) && value > 0 ? value : 1
  })(),
  pageSize: 20,
}))

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await api.listAuditEvents({
      action: filters.value.action,
      from: filters.value.from,
      to: filters.value.to,
      page: filters.value.page,
      pageSize: filters.value.pageSize,
    })
    items.value = result.items
    total.value = result.meta.total
  } catch (error) {
    items.value = []
    total.value = 0
    errorMessage.value = describeError(error)
  } finally {
    loading.value = false
  }
}

watch(filters, load, { immediate: true })

function patchQuery(patch: Record<string, string | undefined>): void {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value
  }
  for (const [key, value] of Object.entries(patch)) {
    if (!value) delete query[key]
    else query[key] = value
  }
  delete query.page
  void router.replace({ query })
}

function onActionChange(event: Event): void {
  patchQuery({ action: (event.target as HTMLSelectElement).value || undefined })
}

/** `datetime-local` gives local wall time; the API expects an ISO instant. */
function onDateChange(key: 'from' | 'to', event: Event): void {
  const raw = (event.target as HTMLInputElement).value
  if (!raw) {
    patchQuery({ [key]: undefined })
    return
  }
  const parsed = new Date(raw)
  patchQuery({ [key]: Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString() })
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

function toLocalInput(iso: string | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function changePage(page: number): void {
  void router.replace({ query: { ...route.query, page: String(page) } })
}

function resultTone(result: string): string {
  if (result === 'success') return 'ok'
  if (result === 'denied') return 'warn'
  return 'danger'
}
</script>

<template>
  <div>
    <PageHeader title="审计记录" description="所有登录、内容流转与越权尝试都会写入审计，只读。" />

    <div class="filters card">
      <div class="field">
        <label class="label" for="filter-action">动作</label>
        <select id="filter-action" class="select" :value="filters.action ?? ''" @change="onActionChange">
          <option value="">全部动作</option>
          <option v-for="[value, label] in actionOptions" :key="value" :value="value">{{ label }}</option>
        </select>
      </div>
      <div class="field">
        <label class="label" for="filter-from">开始时间</label>
        <input
          id="filter-from"
          class="input"
          type="datetime-local"
          :value="toLocalInput(filters.from)"
          @change="onDateChange('from', $event)"
        />
      </div>
      <div class="field">
        <label class="label" for="filter-to">结束时间</label>
        <input
          id="filter-to"
          class="input"
          type="datetime-local"
          :value="toLocalInput(filters.to)"
          @change="onDateChange('to', $event)"
        />
      </div>
      <div class="filters-end">
        <button type="button" class="btn btn-quiet btn-sm" @click="patchQuery({ action: undefined, from: undefined, to: undefined })">
          清除筛选
        </button>
      </div>
    </div>

    <ErrorState v-if="errorMessage" :message="errorMessage" @retry="load" />

    <template v-else>
      <DataTableWrap :min-width="960">
        <thead>
          <tr>
            <th style="width: 16%">时间</th>
            <th style="width: 13%">操作者</th>
            <th style="width: 15%">动作</th>
            <th style="width: 18%">对象</th>
            <th style="width: 90px">结果</th>
            <th>请求编号</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr>
              <td colspan="6"><span class="skeleton" /></td>
            </tr>
          </template>
          <template v-else-if="items.length === 0">
            <tr>
              <td colspan="6">
                <EmptyState title="没有审计记录" description="调整筛选条件，或先进行一次登录或内容操作。" />
              </td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="row in items" :key="row.id">
              <td class="faint">{{ formatDateTime(row.createdAt) }}</td>
              <td>{{ actorLabel(row.actorId, session.user?.id, session.user?.username) }}</td>
              <td>{{ AUDIT_ACTION_LABEL[row.action] ?? row.action }}</td>
              <td>
                <span class="target">{{ row.targetType }}</span>
                <span v-if="row.targetId" class="mono target-id" :title="row.targetId">{{ shortId(row.targetId) }}</span>
              </td>
              <td>
                <span class="result" :class="`result-${resultTone(row.result)}`">
                  {{ AUDIT_RESULT_LABEL[row.result] ?? row.result }}
                </span>
              </td>
              <td class="mono faint" :title="row.requestId">{{ shortId(row.requestId) }}</td>
            </tr>
          </template>
        </tbody>
      </DataTableWrap>

      <PaginationBar
        v-if="!loading && items.length > 0"
        :page="filters.page"
        :page-size="filters.pageSize"
        :total="total"
        @update:page="changePage"
      />
    </template>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.filters .field {
  min-width: 190px;
}

.filters-end {
  margin-left: auto;
}

.target {
  font-size: 12.5px;
}

.target-id {
  margin-left: 6px;
  font-size: 11.5px;
}

.result {
  font-size: 12px;
  font-weight: 600;
}

.result-ok {
  color: var(--ok);
}

.result-warn {
  color: var(--warn);
}

.result-danger {
  color: var(--danger);
}

.skeleton {
  display: block;
  height: 12px;
  border-radius: 4px;
  background: var(--surface-sunken);
}
</style>
