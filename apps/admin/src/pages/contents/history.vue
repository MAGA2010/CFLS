<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import * as api from '@/api'
import type { AdminContent, Revision } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import DataTableWrap from '@/components/DataTableWrap.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusTag from '@/components/StatusTag.vue'
import { describeError } from '@/lib/errors'
import { actorLabel, charCount, formatDateTime } from '@/lib/format'
import { useSessionStore } from '@/stores/session'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const contentId = computed(() => String(route.params.id ?? ''))
const content = ref<AdminContent | null>(null)
const revisions = ref<Revision[]>([])
const total = ref(0)
const loading = ref(true)
const errorMessage = ref('')

const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 0 ? value : 1
})
const pageSize = 20

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await api.listRevisions(contentId.value, { page: page.value, pageSize })
    revisions.value = result.items
    total.value = result.meta.total
  } catch (error) {
    revisions.value = []
    total.value = 0
    errorMessage.value = describeError(error)
  } finally {
    loading.value = false
  }
}

async function loadContent(): Promise<void> {
  try {
    content.value = await api.getContent(contentId.value)
  } catch {
    content.value = null
  }
}

watch(
  [contentId, page],
  () => {
    void load()
    void loadContent()
  },
  { immediate: true },
)

function changePage(next: number): void {
  void router.replace({ query: { ...route.query, page: String(next) } })
}

function snapshotSummary(revision: Revision): string {
  const body = revision.snapshot.body ?? ''
  return `${charCount(body)} 字`
}
</script>

<template>
  <div>
    <PageHeader
      :title="content ? `修订历史 · ${content.title}` : '修订历史'"
      description="每次保存与状态变更都会生成一条快照，最新在前。"
    >
      <template #actions>
        <RouterLink :to="{ name: 'contents' }" class="btn">
          <AppIcon name="back" :size="16" />
          返回列表
        </RouterLink>
        <RouterLink
          v-if="content && content.status === 'draft'"
          :to="{ name: 'contentEdit', params: { id: contentId } }"
          class="btn btn-primary"
        >
          继续编辑
        </RouterLink>
      </template>
    </PageHeader>

    <ErrorState v-if="errorMessage" :message="errorMessage" @retry="load" />

    <template v-else>
      <DataTableWrap :min-width="880">
        <thead>
          <tr>
            <th style="width: 90px">版本</th>
            <th style="width: 20%">操作者</th>
            <th style="width: 18%">时间</th>
            <th>快照摘要</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr>
              <td colspan="4"><span class="skeleton" /></td>
            </tr>
          </template>
          <template v-else-if="revisions.length === 0">
            <tr>
              <td colspan="4">
                <EmptyState title="还没有修订记录" description="保存草稿后会自动生成第一条快照。" />
              </td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="revision in revisions" :key="revision.id">
              <td class="mono">v{{ revision.version }}</td>
              <td>{{ actorLabel(revision.actorId, session.user?.id, session.user?.username) }}</td>
              <td class="faint">{{ formatDateTime(revision.createdAt) }}</td>
              <td>
                <div class="snap">
                  <StatusTag v-if="revision.snapshot.status" :status="revision.snapshot.status" />
                  <span class="snap-title truncate">{{ revision.snapshot.title ?? '—' }}</span>
                  <span class="faint">{{ snapshotSummary(revision) }}</span>
                </div>
                <p v-if="revision.snapshot.rejectionReason" class="reason">
                  驳回原因：{{ revision.snapshot.rejectionReason }}
                </p>
              </td>
            </tr>
          </template>
        </tbody>
      </DataTableWrap>

      <PaginationBar
        v-if="!loading && revisions.length > 0"
        :page="page"
        :page-size="pageSize"
        :total="total"
        @update:page="changePage"
      />
    </template>
  </div>
</template>

<style scoped>
.snap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.snap-title {
  font-weight: 500;
  max-width: 380px;
}

.reason {
  margin-top: 4px;
  font-size: 12px;
  color: var(--warn);
  background: var(--warn-soft);
  border: 1px solid var(--warn-line);
  border-radius: 5px;
  padding: 4px 8px;
  display: inline-block;
}

.skeleton {
  display: block;
  height: 12px;
  border-radius: 4px;
  background: var(--surface-sunken);
}
</style>
