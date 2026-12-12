<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/client'
import * as api from '@/api'
import type { AdminContent, ContentStatus, ContentType } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConflictDialog from '@/components/ConflictDialog.vue'
import DataTableWrap from '@/components/DataTableWrap.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import StatusTag from '@/components/StatusTag.vue'
import { ACTION_META, availableActions, type ContentAction } from '@/lib/actions'
import { CONTENT_STATUSES, CONTENT_TYPES, TYPE_LABEL } from '@/lib/dict'
import { describeError, conflictServerVersion, isVersionConflict } from '@/lib/errors'
import { actorLabel, formatDateTime } from '@/lib/format'
import { useSessionStore } from '@/stores/session'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const ui = useUiStore()

const items = ref<AdminContent[]>([])
const total = ref(0)
const loading = ref(true)
const errorMessage = ref('')
const errorRequestId = ref('')
const pendingId = ref('')

const rejectTarget = ref<AdminContent | null>(null)
const rejectSubmitting = ref(false)

const conflict = ref<{ open: boolean; localVersion: number | null; serverVersion: number | null }>({
  open: false,
  localVersion: null,
  serverVersion: null,
})

const typeValues = CONTENT_TYPES.map((item) => item.value)
const statusValues = CONTENT_STATUSES.map((item) => item.value)

function readType(value: unknown): ContentType | undefined {
  return typeof value === 'string' && typeValues.includes(value as ContentType) ? (value as ContentType) : undefined
}

function readStatus(value: unknown): ContentStatus | undefined {
  return typeof value === 'string' && statusValues.includes(value as ContentStatus)
    ? (value as ContentStatus)
    : undefined
}

function readPage(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

const filters = computed(() => {
  const type = readType(route.query.type)
  const category = type && typeof route.query.category === 'string' ? route.query.category : undefined
  return {
    type,
    category,
    status: readStatus(route.query.status),
    page: readPage(route.query.page, 1),
    pageSize: readPage(route.query.pageSize, 20),
  }
})

const categories = computed(() => (filters.value.type ? apiCategories(filters.value.type) : []))
const hasFilters = computed(() => Boolean(filters.value.type || filters.value.status))

function apiCategories(type: ContentType) {
  return CONTENT_TYPES.find((item) => item.value === type)?.categories ?? []
}

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  errorRequestId.value = ''
  try {
    const result = await api.listContents({
      type: filters.value.type,
      category: filters.value.category,
      status: filters.value.status,
      page: filters.value.page,
      pageSize: filters.value.pageSize,
    })
    items.value = result.items
    total.value = result.meta.total
  } catch (error) {
    items.value = []
    total.value = 0
    errorMessage.value = describeError(error)
    errorRequestId.value = error instanceof ApiError ? (error.requestId ?? '') : ''
  } finally {
    loading.value = false
  }
}

watch(filters, load, { immediate: true })

function updateQuery(patch: Record<string, string | undefined>): void {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === '') delete query[key]
    else query[key] = value
  }
  delete query.page
  void router.replace({ query })
}

function onTypeChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  updateQuery({ type: value, category: undefined })
}

function onCategoryChange(event: Event): void {
  updateQuery({ category: (event.target as HTMLSelectElement).value || undefined })
}

function onStatusChange(event: Event): void {
  updateQuery({ status: (event.target as HTMLSelectElement).value || undefined })
}

function resetFilters(): void {
  void router.replace({ query: {} })
}

function changePage(page: number): void {
  const query = { ...route.query, page: String(page) }
  void router.replace({ query })
}

function changePageSize(pageSize: number): void {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value
  }
  query.pageSize = String(pageSize)
  delete query.page
  void router.replace({ query })
}

function actionsFor(row: AdminContent): ContentAction[] {
  if (!session.user) return []
  return availableActions({
    status: row.status,
    authorId: row.authorId,
    userId: session.user.id,
    roles: session.user.roles,
  })
}

function canEdit(row: AdminContent): boolean {
  if (row.status !== 'draft' || !session.user) return false
  return session.hasRole('admin') || row.authorId === session.user.id
}

/** Anyone who can read the row may open the detail page; reviewers get a read-only view. */
function canOpen(row: AdminContent): boolean {
  if (!session.user) return false
  return session.hasAnyRole(['reviewer', 'admin']) || row.authorId === session.user.id
}

async function run(row: AdminContent, action: ContentAction): Promise<void> {
  if (action === 'reject') {
    rejectTarget.value = row
    return
  }
  const meta = ACTION_META[action]
  if (meta.confirm) {
    const confirmed = await ui.askConfirm({
      title: meta.confirm.title,
      description: `${row.title}（v${row.version}）— ${meta.confirm.description}`,
      confirmText: meta.confirm.confirmText,
      danger: meta.confirm.danger,
    })
    if (!confirmed) return
  }
  await perform(row, action)
}

async function perform(row: AdminContent, action: ContentAction, reason?: string): Promise<void> {
  pendingId.value = row.id
  try {
    await api.runContentAction(row.id, action, reason ? { version: row.version, reason } : { version: row.version })
    ui.toast(`${ACTION_META[action].label}成功：${row.title}`, 'success')
    rejectTarget.value = null
    await load()
  } catch (error) {
    if (isVersionConflict(error)) {
      conflict.value = {
        open: true,
        localVersion: row.version,
        serverVersion: conflictServerVersion(error),
      }
      return
    }
    ui.toast(describeError(error), 'error')
  } finally {
    pendingId.value = ''
  }
}

async function submitReject(reason: string): Promise<void> {
  const target = rejectTarget.value
  if (!target) return
  rejectSubmitting.value = true
  try {
    await perform(target, 'reject', reason)
  } finally {
    rejectSubmitting.value = false
  }
}

async function loadLatest(): Promise<void> {
  const confirmed = await ui.askConfirm({
    title: '加载最新版本？',
    description: '列表会刷新为服务端最新状态，你在这条内容上的未保存修改不会被保留。',
    confirmText: '加载最新',
  })
  if (!confirmed) return
  conflict.value.open = false
  await load()
}

function closeConflict(): void {
  conflict.value.open = false
  ui.toast('已保留当前页面，稍后可以重新操作', 'info')
}
</script>

<template>
  <div>
    <PageHeader title="内容列表" description="按栏目与状态筛选内容，草稿可编辑，送审后由审核角色处理。">
      <template #actions>
        <RouterLink v-if="session.canCreateContent" :to="{ name: 'contentNew' }" class="btn btn-primary">
          <AppIcon name="plus" :size="16" />
          新建内容
        </RouterLink>
      </template>
    </PageHeader>

    <div class="filters card">
      <div class="field">
        <label class="label" for="filter-type">栏目</label>
        <select id="filter-type" class="select" :value="filters.type ?? ''" @change="onTypeChange">
          <option value="">全部栏目</option>
          <option v-for="type in CONTENT_TYPES" :key="type.value" :value="type.value">{{ type.label }}</option>
        </select>
      </div>

      <div class="field">
        <label class="label" for="filter-category">子栏目</label>
        <select
          id="filter-category"
          class="select"
          :value="filters.category ?? ''"
          :disabled="!filters.type"
          @change="onCategoryChange"
        >
          <option value="">{{ filters.type ? '全部子栏目' : '请先选择栏目' }}</option>
          <option v-for="category in categories" :key="category.value" :value="category.value">
            {{ category.label }}
          </option>
        </select>
      </div>

      <div class="field">
        <label class="label" for="filter-status">状态</label>
        <select id="filter-status" class="select" :value="filters.status ?? ''" @change="onStatusChange">
          <option value="">全部状态</option>
          <option v-for="status in CONTENT_STATUSES" :key="status.value" :value="status.value">
            {{ status.label }}
          </option>
        </select>
      </div>

      <div class="filters-end">
        <button v-if="hasFilters" type="button" class="btn btn-quiet btn-sm" @click="resetFilters">清除筛选</button>
      </div>
    </div>

    <p v-if="session.hasRole('editor') && !session.hasRole('admin') && !session.hasRole('reviewer')" class="scope-note">
      当前账号为编辑角色，列表只显示由你创建的内容。
    </p>

    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :request-id="errorRequestId"
      @retry="load"
    />

    <template v-else>
      <DataTableWrap :min-width="1080">
        <thead>
          <tr>
            <th style="width: 30%">标题</th>
            <th style="width: 15%">栏目</th>
            <th style="width: 8%">状态</th>
            <th style="width: 6%">版本</th>
            <th style="width: 13%">作者</th>
            <th style="width: 12%">更新时间</th>
            <th style="width: 150px">操作</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr v-for="index in 5" :key="`skeleton-${index}`">
              <td v-for="cell in 7" :key="cell"><span class="skeleton" /></td>
            </tr>
          </template>

          <template v-else-if="items.length === 0">
            <tr>
              <td colspan="7">
                <EmptyState
                  :title="hasFilters ? '没有符合条件的内容' : '还没有内容'"
                  :description="
                    hasFilters
                      ? '换一个栏目或状态试试，或清除筛选查看全部内容。'
                      : '新建第一篇内容，保存草稿后可以送审。'
                  "
                >
                  <button v-if="hasFilters" type="button" class="btn btn-sm" @click="resetFilters">清除筛选</button>
                  <RouterLink
                    v-else-if="session.canCreateContent"
                    :to="{ name: 'contentNew' }"
                    class="btn btn-primary btn-sm"
                  >
                    新建内容
                  </RouterLink>
                </EmptyState>
              </td>
            </tr>
          </template>

          <template v-else>
            <tr v-for="row in items" :key="row.id">
              <td>
                <div class="title-cell">
                  <RouterLink
                    v-if="canOpen(row)"
                    :to="{ name: 'contentEdit', params: { id: row.id } }"
                    class="title-link truncate"
                    :title="row.title"
                  >
                    {{ row.title }}
                  </RouterLink>
                  <span v-else class="title-text truncate" :title="row.title">{{ row.title }}</span>
                  <span v-if="row.isDemo" class="demo-tag">合成</span>
                </div>
                <p class="sub truncate">{{ row.summary || '（无摘要）' }}</p>
              </td>
              <td>
                <span class="cat">{{ TYPE_LABEL[row.type] ?? row.type }}</span>
                <span class="cat-sub">{{ row.category }}</span>
              </td>
              <td><StatusTag :status="row.status" /></td>
              <td class="mono">v{{ row.version }}</td>
              <td class="author" :title="row.authorId">
                {{ actorLabel(row.authorId, session.user?.id, session.user?.username) }}
              </td>
              <td class="faint">{{ formatDateTime(row.updatedAt) }}</td>
              <td>
                <div class="row-links">
                  <RouterLink v-if="canOpen(row)" :to="{ name: 'contentEdit', params: { id: row.id } }" class="link">
                    {{ canEdit(row) ? '编辑' : '查看' }}
                  </RouterLink>
                  <RouterLink :to="{ name: 'contentHistory', params: { id: row.id } }" class="link">
                    历史
                  </RouterLink>
                </div>
                <div v-if="actionsFor(row).length > 0" class="row-buttons">
                  <button
                    v-for="action in actionsFor(row)"
                    :key="action"
                    type="button"
                    class="btn btn-sm"
                    :class="action === 'unpublish' || action === 'reject' ? 'btn-danger' : 'btn-primary'"
                    :disabled="pendingId === row.id"
                    @click="run(row, action)"
                  >
                    {{ ACTION_META[action].label }}
                  </button>
                </div>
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
        @update:page-size="changePageSize"
      />
    </template>

    <RejectDialog
      :open="rejectTarget !== null"
      :title="rejectTarget?.title ?? ''"
      :submitting="rejectSubmitting"
      @close="rejectTarget = null"
      @confirm="submitReject"
    />

    <ConflictDialog
      :open="conflict.open"
      :local-version="conflict.localVersion"
      :server-version="conflict.serverVersion"
      :can-copy="false"
      context="这条内容在你操作前已被他人修改，列表数据已过期。"
      @copy="closeConflict"
      @load="loadLatest"
      @later="closeConflict"
    />
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
}

.filters .field {
  min-width: 180px;
}

.filters-end {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 1px;
}

.scope-note {
  margin: -4px 0 12px;
  font-size: 12px;
  color: var(--text-muted);
  padding: 8px 12px;
  background: var(--info-soft);
  border: 1px solid var(--info-line);
  border-radius: var(--radius-sm);
}

.title-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title-link {
  font-weight: 600;
  color: var(--text);
  max-width: 100%;
}

.title-link:hover {
  color: var(--accent);
}

.title-text {
  font-weight: 500;
  max-width: 100%;
}

.demo-tag {
  flex: none;
  font-size: 10.5px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--surface-sunken);
  color: var(--text-faint);
}

.sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-faint);
  max-width: 420px;
}

.cat {
  display: block;
  font-size: 12.5px;
}

.cat-sub {
  display: block;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-faint);
}

.row-links {
  display: flex;
  align-items: center;
  gap: 10px;
}

.row-buttons {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
}

.author {
  max-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-faint);
}

.link {
  font-size: 12.5px;
  color: var(--accent);
  white-space: nowrap;
}

.skeleton {
  display: block;
  height: 12px;
  border-radius: 4px;
  background: linear-gradient(90deg, #eef2f5 25%, #f6f8fa 37%, #eef2f5 63%);
  background-size: 400% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

@keyframes shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}
</style>
