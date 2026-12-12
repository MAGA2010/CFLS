<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as api from '@/api'
import type { Inquiry, InquiryKind } from '@/api/types'
import DataTableWrap from '@/components/DataTableWrap.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { INQUIRY_KIND_LABEL, INQUIRY_STATUS_LABEL } from '@/lib/dict'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'

const route = useRoute()
const router = useRouter()

const items = ref<Inquiry[]>([])
const total = ref(0)
const loading = ref(true)
const errorMessage = ref('')

const detail = ref<Inquiry | null>(null)
const detailLoading = ref(false)
const detailError = ref('')

const filters = computed(() => {
  const kind = route.query.kind
  return {
    kind: kind === 'consultation' || kind === 'visit' ? (kind as InquiryKind) : undefined,
    page: (() => {
      const value = Number(route.query.page)
      return Number.isInteger(value) && value > 0 ? value : 1
    })(),
    pageSize: 20,
  }
})

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await api.listInquiries({
      kind: filters.value.kind,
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

function onKindChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  const query = { ...route.query }
  if (value) query.kind = value
  else delete query.kind
  delete query.page
  void router.replace({ query })
}

function changePage(page: number): void {
  void router.replace({ query: { ...route.query, page: String(page) } })
}

async function openDetail(row: Inquiry): Promise<void> {
  detail.value = row
  detailLoading.value = true
  detailError.value = ''
  try {
    detail.value = await api.getInquiry(row.id)
  } catch (error) {
    detailError.value = describeError(error)
  } finally {
    detailLoading.value = false
  }
}

function closeDetail(): void {
  detail.value = null
  detailError.value = ''
}

async function reloadDetail(): Promise<void> {
  if (detail.value) await openDetail(detail.value)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && detail.value) closeDetail()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div>
    <PageHeader title="测试咨询" description="招生咨询与预约参观的测试提交记录，只读。">
      <template #actions>
        <span class="synthetic-badge">仅测试合成数据</span>
      </template>
    </PageHeader>

    <div class="filters card">
      <div class="field">
        <label class="label" for="filter-kind">类型</label>
        <select id="filter-kind" class="select" :value="filters.kind ?? ''" @change="onKindChange">
          <option value="">全部类型</option>
          <option value="consultation">咨询</option>
          <option value="visit">参观</option>
        </select>
      </div>
      <p class="note">
        记录来自测试咨询表单，均为合成数据；本页不提供导出与外发。
      </p>
    </div>

    <ErrorState v-if="errorMessage" :message="errorMessage" @retry="load" />

    <template v-else>
      <DataTableWrap :min-width="820">
        <thead>
          <tr>
            <th style="width: 90px">类型</th>
            <th style="width: 18%">测试姓名</th>
            <th style="width: 24%">测试联系方式</th>
            <th style="width: 20%">提交时间</th>
            <th style="width: 100px">状态</th>
            <th style="width: 90px">操作</th>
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
                <EmptyState
                  title="还没有测试咨询"
                  description="在小程序端提交一条测试咨询后，这里会出现记录。"
                />
              </td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="row in items" :key="row.id">
              <td>{{ INQUIRY_KIND_LABEL[row.kind] ?? row.kind }}</td>
              <td>{{ row.testName }}</td>
              <td class="mono">{{ row.testContact }}</td>
              <td class="faint">{{ formatDateTime(row.createdAt) }}</td>
              <td>
                <span class="status" :class="`status-${row.status}`">
                  {{ INQUIRY_STATUS_LABEL[row.status] ?? row.status }}
                </span>
              </td>
              <td>
                <button type="button" class="btn-link" @click="openDetail(row)">查看</button>
              </td>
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

    <Teleport to="body">
      <div v-if="detail" class="drawer-overlay" @mousedown.self="closeDetail">
        <aside class="drawer" role="dialog" aria-modal="true" aria-label="测试咨询详情">
          <header class="drawer-head">
            <div>
              <h2>测试咨询详情</h2>
              <p class="hint">只读，仅用于测试环境核对。</p>
            </div>
            <button type="button" class="btn btn-quiet btn-sm" @click="closeDetail">关闭</button>
          </header>

          <div v-if="detailLoading" class="drawer-body">
            <span class="skeleton" />
          </div>

          <ErrorState v-else-if="detailError" :message="detailError" @retry="reloadDetail" />

          <dl v-else class="drawer-body detail">
            <div>
              <dt>类型</dt>
              <dd>{{ INQUIRY_KIND_LABEL[detail.kind] ?? detail.kind }}</dd>
            </div>
            <div>
              <dt>测试姓名</dt>
              <dd>{{ detail.testName }}</dd>
            </div>
            <div>
              <dt>测试联系方式</dt>
              <dd class="mono">{{ detail.testContact }}</dd>
            </div>
            <div>
              <dt>提交时间</dt>
              <dd>{{ formatDateTime(detail.createdAt) }}</dd>
            </div>
            <div>
              <dt>状态</dt>
              <dd>{{ INQUIRY_STATUS_LABEL[detail.status] ?? detail.status }}</dd>
            </div>
            <div>
              <dt>留言</dt>
              <dd class="message">{{ detail.message || '（无留言）' }}</dd>
            </div>
            <div>
              <dt>记录编号</dt>
              <dd class="mono">{{ detail.id }}</dd>
            </div>
            <p class="synthetic-note">本条记录为合成数据，不含真实个人信息。</p>
          </dl>
        </aside>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.synthetic-badge {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--warn-line);
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 11.5px;
  font-weight: 600;
}

.filters {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  padding: 14px 16px;
  margin-bottom: 14px;
}

.filters .field {
  min-width: 180px;
}

.note {
  margin-left: auto;
  padding-bottom: 4px;
  font-size: 12px;
  color: var(--text-faint);
}

.status {
  font-size: 12px;
  font-weight: 600;
}

.status-new {
  color: var(--warn);
}

.status-viewed {
  color: var(--text-muted);
}

.skeleton {
  display: block;
  height: 12px;
  border-radius: 4px;
  background: var(--surface-sunken);
}

.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(16, 24, 40, 0.36);
  display: flex;
  justify-content: flex-end;
}

.drawer {
  width: 440px;
  max-width: 92vw;
  height: 100%;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  animation: slide 0.16s ease-out;
}

@keyframes slide {
  from {
    transform: translateX(12px);
    opacity: 0.6;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
}

.drawer-head h2 {
  font-size: 15px;
  font-weight: 650;
}

.drawer-body {
  padding: 18px 20px;
  overflow-y: auto;
}

.detail {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

dt {
  font-size: 11.5px;
  color: var(--text-faint);
}

dd {
  margin: 2px 0 0;
  font-size: 13.5px;
  word-break: break-word;
}

.message {
  white-space: pre-wrap;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  line-height: 1.7;
}

.synthetic-note {
  margin: 4px 0 0;
  font-size: 11.5px;
  color: var(--text-faint);
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
</style>
