<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError, fieldIssues } from '@/api/client'
import * as api from '@/api'
import type { AdminContent, ContentType } from '@/api/types'
import AppIcon from '@/components/AppIcon.vue'
import ConflictDialog from '@/components/ConflictDialog.vue'
import ErrorState from '@/components/ErrorState.vue'
import FieldError from '@/components/FieldError.vue'
import PageHeader from '@/components/PageHeader.vue'
import PublishedDialog from '@/components/PublishedDialog.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import StatusTag from '@/components/StatusTag.vue'
import { ACTION_META, availableActions, type ContentAction } from '@/lib/actions'
import { copyText } from '@/lib/clipboard'
import { CONTENT_TYPES, STATUS_LABEL, typeCategoryLabel } from '@/lib/dict'
import { conflictServerVersion, describeError, isVersionConflict } from '@/lib/errors'
import { actorLabel, charCount, formatDateTime } from '@/lib/format'
import { useSessionStore } from '@/stores/session'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const ui = useUiStore()

const TITLE_MAX = 120
const SUMMARY_MAX = 300
const BODY_MAX = 20_000

const content = ref<AdminContent | null>(null)
const version = ref(1)
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const pendingAction = ref<ContentAction | ''>('')
const formError = ref('')
const fieldErrors = ref<Record<string, string>>({})
const showPreview = ref(false)
const baseline = ref('')
const copiedId = ref(false)

const rejectOpen = ref(false)
const rejectSubmitting = ref(false)
const conflict = ref<{ open: boolean; localVersion: number | null; serverVersion: number | null }>({
  open: false,
  localVersion: null,
  serverVersion: null,
})
const published = ref<{ open: boolean; title: string; publishedAt: string | null; id: string | null }>({
  open: false,
  title: '',
  publishedAt: null,
  id: null,
})

const form = reactive({
  type: '' as ContentType | '',
  category: '',
  title: '',
  summary: '',
  body: '',
  isDemo: true,
})

const contentId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const isNew = computed(() => contentId.value === '')

const categories = computed(() => CONTENT_TYPES.find((item) => item.value === form.type)?.categories ?? [])

const snapshot = computed(() => JSON.stringify({ ...form }))
const dirty = computed(() => snapshot.value !== baseline.value)

const titleLength = computed(() => charCount(form.title))
const summaryLength = computed(() => charCount(form.summary))
const bodyLength = computed(() => charCount(form.body))

const actions = computed<ContentAction[]>(() => {
  if (!content.value || !session.user) return []
  return availableActions({
    status: content.value.status,
    authorId: content.value.authorId,
    userId: session.user.id,
    roles: session.user.roles,
  })
})

const isAuthor = computed(() => Boolean(content.value && session.user && content.value.authorId === session.user.id))
// A brand-new draft has no server record yet but is still editable.
const canEditBody = computed(() => !content.value || content.value.status === 'draft')
// Reviewers open this page read-only, so saving is limited to the author/admin on a draft.
const canSave = computed(() => {
  if (!session.user) return false
  if (isNew.value) return session.canCreateContent
  const current = content.value
  if (!current || current.status !== 'draft') return false
  return session.hasRole('admin') || current.authorId === session.user.id
})

function resetForm(): void {
  form.type = ''
  form.category = ''
  form.title = ''
  form.summary = ''
  form.body = ''
  form.isDemo = true
}

function applyContent(data: AdminContent): void {
  content.value = data
  version.value = data.version
  form.type = data.type
  form.category = data.category
  form.title = data.title
  form.summary = data.summary ?? ''
  form.body = data.body
  form.isDemo = data.isDemo
  baseline.value = JSON.stringify({ ...form })
  fieldErrors.value = {}
  formError.value = ''
}

async function load(): Promise<void> {
  if (isNew.value) {
    resetForm()
    baseline.value = JSON.stringify({ ...form })
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    applyContent(await api.getContent(contentId.value))
  } catch (error) {
    loadError.value =
      error instanceof ApiError && error.code === 'FORBIDDEN'
        ? '这篇内容不属于当前账号。编辑角色只能编辑自己创建的草稿。'
        : describeError(error)
  } finally {
    loading.value = false
  }
}

watch(contentId, load, { immediate: true })

watch(
  () => form.type,
  (type) => {
    if (!type) {
      form.category = ''
      return
    }
    const allowed = CONTENT_TYPES.find((item) => item.value === type)?.categories ?? []
    if (!allowed.some((item) => item.value === form.category)) form.category = ''
  },
)

function validate(forSubmit = false): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!form.type) errors.type = '请选择栏目'
  if (!form.category) errors.category = '请选择子栏目'
  if (!form.title.trim()) errors.title = '标题不能为空'
  else if (titleLength.value > TITLE_MAX) errors.title = `标题不能超过 ${TITLE_MAX} 字`
  if (summaryLength.value > SUMMARY_MAX) errors.summary = `摘要不能超过 ${SUMMARY_MAX} 字`
  if (bodyLength.value > BODY_MAX) errors.body = `正文不能超过 ${BODY_MAX} 字`
  if (forSubmit && !form.body.trim()) errors.body = '送审前必须填写正文'
  return errors
}

async function save(options: { silent?: boolean } = {}): Promise<AdminContent | null> {
  if (saving.value) return null
  formError.value = ''
  fieldErrors.value = {}
  const errors = validate()
  if (Object.keys(errors).length > 0) {
    fieldErrors.value = errors
    return null
  }

  saving.value = true
  try {
    const shared = {
      type: form.type as ContentType,
      category: form.category,
      title: form.title.trim(),
      body: form.body,
      isDemo: form.isDemo,
    }
    const summary = form.summary.trim()

    if (!content.value) {
      const created = await api.createContent({ ...shared, ...(summary ? { summary } : {}) })
      applyContent(created)
      ui.toast('草稿已创建', 'success')
      await router.replace({ name: 'contentEdit', params: { id: created.id } })
      return created
    }

    const updated = await api.updateContent(content.value.id, {
      ...shared,
      summary: summary ? summary : null,
      version: version.value,
    })
    applyContent(updated)
    if (!options.silent) ui.toast('已保存', 'success')
    return updated
  } catch (error) {
    if (isVersionConflict(error)) {
      conflict.value = {
        open: true,
        localVersion: version.value,
        serverVersion: conflictServerVersion(error),
      }
      return null
    }
    if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
      const issues = fieldIssues(error)
      fieldErrors.value = issues
      if (Object.keys(issues).length === 0) formError.value = describeError(error)
    } else {
      formError.value = describeError(error)
      ui.toast(describeError(error), 'error')
    }
    return null
  } finally {
    saving.value = false
  }
}

async function act(action: ContentAction): Promise<void> {
  if (!content.value || pendingAction.value) return

  if (action === 'submit') {
    const errors = validate(true)
    if (Object.keys(errors).length > 0) {
      fieldErrors.value = errors
      ui.toast(errors.body ?? '请先补全内容再送审', 'error')
      return
    }
  }

  if (dirty.value) {
    const saved = await save({ silent: true })
    if (!saved) return
  }
  const target = content.value
  if (!target) return

  if (action === 'reject') {
    rejectOpen.value = true
    return
  }

  const meta = ACTION_META[action]
  if (meta.confirm) {
    const confirmed = await ui.askConfirm({
      title: meta.confirm.title,
      description: `${target.title}（v${target.version}）— ${meta.confirm.description}`,
      confirmText: meta.confirm.confirmText,
      danger: meta.confirm.danger,
    })
    if (!confirmed) return
  }

  await perform(action, target)
}

async function perform(action: ContentAction, target: AdminContent, reason?: string): Promise<void> {
  pendingAction.value = action
  try {
    const updated = await api.runContentAction(
      target.id,
      action,
      reason ? { version: target.version, reason } : { version: target.version },
    )
    applyContent(updated)
    if (action === 'publish') {
      published.value = {
        open: true,
        title: updated.title,
        publishedAt: updated.publishedAt,
        id: updated.id,
      }
    } else {
      ui.toast(`${ACTION_META[action].label}成功`, 'success')
    }
  } catch (error) {
    if (isVersionConflict(error)) {
      conflict.value = {
        open: true,
        localVersion: target.version,
        serverVersion: conflictServerVersion(error),
      }
    } else if (error instanceof ApiError && error.code === 'INVALID_TRANSITION') {
      ui.toast(describeError(error), 'error')
      await load()
    } else {
      ui.toast(describeError(error), 'error')
    }
  } finally {
    pendingAction.value = ''
  }
}

async function submitReject(reason: string): Promise<void> {
  const target = content.value
  if (!target) return
  rejectSubmitting.value = true
  try {
    await perform('reject', target, reason)
    rejectOpen.value = false
  } finally {
    rejectSubmitting.value = false
  }
}

async function copyMyDraft(): Promise<void> {
  const text = [`标题：${form.title}`, `摘要：${form.summary}`, '', form.body].join('\n')
  const ok = await copyText(text)
  ui.toast(ok ? '已复制你填写的标题、摘要和正文' : '复制失败，请手动选择文本复制', ok ? 'success' : 'error')
  conflict.value.open = false
}

async function loadLatest(): Promise<void> {
  const confirmed = await ui.askConfirm({
    title: '加载最新版本？',
    description: '当前页面填写的修改会被服务端最新内容覆盖，且无法撤销。',
    confirmText: '加载最新',
    danger: true,
  })
  if (!confirmed) return
  conflict.value.open = false
  await load()
}

function keepForLater(): void {
  conflict.value.open = false
  ui.toast('已保留当前输入，稍后可以重新保存', 'info')
}

async function copyContentId(): Promise<void> {
  if (!content.value) return
  copiedId.value = await copyText(content.value.id)
}

function beforeUnload(event: BeforeUnloadEvent): void {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => window.addEventListener('beforeunload', beforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))

onBeforeRouteLeave(async () => {
  if (!dirty.value) return true
  return ui.askConfirm({
    title: '放弃未保存的修改？',
    description: '当前填写的内容还没有保存，离开后会丢失。',
    confirmText: '放弃修改',
    cancelText: '留在本页',
    danger: true,
  })
})
</script>

<template>
  <div>
    <PageHeader :title="isNew ? '新建内容' : '编辑内容'" :description="isNew ? '填写标题与正文后保存草稿，再送审。' : ''">
      <template #actions>
        <RouterLink :to="{ name: 'contents' }" class="btn">
          <AppIcon name="back" :size="16" />
          返回列表
        </RouterLink>
        <button v-if="canSave" type="button" class="btn btn-primary" :disabled="saving || loading" @click="save()">
          {{ saving ? '保存中…' : '保存' }}
        </button>
        <span v-else-if="!isNew" class="readonly-badge">只读视图</span>
      </template>
    </PageHeader>

    <ErrorState v-if="loadError" :message="loadError" @retry="load" />

    <div v-else-if="loading" class="loading card">
      <span class="skeleton-line" />
      <span class="skeleton-line short" />
      <span class="skeleton-line" />
    </div>

    <div v-else class="layout">
      <div class="column">
        <section class="card block">
          <h2 class="block-title">基本信息</h2>

          <div class="grid-2">
            <div class="field">
              <label class="label" for="field-type">栏目<span class="req">*</span></label>
              <select
                id="field-type"
                v-model="form.type"
                class="select"
                :disabled="!canEditBody"
                :aria-invalid="Boolean(fieldErrors.type)"
              >
                <option value="">请选择栏目</option>
                <option v-for="type in CONTENT_TYPES" :key="type.value" :value="type.value">{{ type.label }}</option>
              </select>
              <FieldError :error="fieldErrors.type" />
            </div>

            <div class="field">
              <label class="label" for="field-category">子栏目<span class="req">*</span></label>
              <select
                id="field-category"
                v-model="form.category"
                class="select"
                :disabled="!form.type || !canEditBody"
                :aria-invalid="Boolean(fieldErrors.category)"
              >
                <option value="">{{ form.type ? '请选择子栏目' : '请先选择栏目' }}</option>
                <option v-for="category in categories" :key="category.value" :value="category.value">
                  {{ category.no }}. {{ category.label }}
                </option>
              </select>
              <FieldError :error="fieldErrors.category" />
            </div>
          </div>

          <div class="field">
            <label class="label" for="field-title">标题<span class="req">*</span></label>
            <input
              id="field-title"
              v-model="form.title"
              class="input"
              type="text"
              :disabled="!canEditBody"
              :aria-invalid="Boolean(fieldErrors.title)"
              :maxlength="TITLE_MAX + 20"
            />
            <div class="counter-row">
              <FieldError :error="fieldErrors.title" />
              <span class="counter" :class="{ over: titleLength > TITLE_MAX }">{{ titleLength }} / {{ TITLE_MAX }}</span>
            </div>
          </div>

          <div class="field">
            <label class="label" for="field-summary">摘要</label>
            <textarea
              id="field-summary"
              v-model="form.summary"
              class="textarea"
              rows="2"
              :disabled="!canEditBody"
              :aria-invalid="Boolean(fieldErrors.summary)"
            />
            <div class="counter-row">
              <FieldError :error="fieldErrors.summary" />
              <span class="counter" :class="{ over: summaryLength > SUMMARY_MAX }">
                {{ summaryLength }} / {{ SUMMARY_MAX }}
              </span>
            </div>
          </div>
        </section>

        <section class="card block">
          <div class="block-head">
            <h2 class="block-title">正文</h2>
            <button type="button" class="btn btn-sm" @click="showPreview = !showPreview">
              {{ showPreview ? '收起预览' : '预览' }}
            </button>
          </div>
          <textarea
            v-model="form.body"
            class="textarea body"
            rows="16"
            :disabled="!canEditBody"
            :aria-invalid="Boolean(fieldErrors.body)"
            placeholder="纯文本正文，保留换行。不渲染 HTML。"
          />
          <div class="counter-row">
            <FieldError :error="fieldErrors.body" />
            <span class="counter" :class="{ over: bodyLength > BODY_MAX }">{{ bodyLength }} / {{ BODY_MAX }}</span>
          </div>
          <p v-if="!canEditBody" class="locked-note">当前状态不是草稿，正文只读。需要修改请先下架或等待驳回。</p>
        </section>

        <section v-if="showPreview" class="card block preview">
          <div class="preview-head">
            <span class="preview-badge">未发布预览</span>
            <span class="hint">仅在本页可见，不会生成公开链接。</span>
          </div>
          <h3 class="preview-title">{{ form.title || '（未填写标题）' }}</h3>
          <p class="preview-meta">
            {{ form.type && form.category ? typeCategoryLabel(form.type, form.category) : '未选择栏目' }}
          </p>
          <p v-if="form.summary" class="preview-summary">{{ form.summary }}</p>
          <div class="preview-body">{{ form.body || '（正文为空）' }}</div>
        </section>

        <section class="card block">
          <h2 class="block-title">数据标记</h2>
          <label class="switch-row">
            <input v-model="form.isDemo" type="checkbox" class="switch-input" :disabled="!canEditBody" />
            <span class="switch" aria-hidden="true" />
            <span class="switch-text">
              <strong>合成数据</strong>
              <small>仅用于本地与测试环境演示，不代表学校正式发布内容。</small>
            </span>
          </label>
        </section>

        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      </div>

      <aside class="column aside">
        <section class="card block">
          <h2 class="block-title">状态</h2>

          <div v-if="content" class="state-row">
            <StatusTag :status="content.status" />
            <span class="mono">v{{ version }}</span>
          </div>
          <div v-else class="state-row">
            <span class="tag tag-neutral">未保存</span>
            <span class="hint">保存后生成草稿</span>
          </div>

          <dl v-if="content" class="meta">
            <div>
              <dt>作者</dt>
              <dd>{{ actorLabel(content.authorId, session.user?.id, session.user?.username) }}</dd>
            </div>
            <div>
              <dt>审核人</dt>
              <dd>{{ content.reviewerId ? actorLabel(content.reviewerId, session.user?.id, session.user?.username) : '—' }}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{{ formatDateTime(content.updatedAt) }}</dd>
            </div>
            <div>
              <dt>发布时间</dt>
              <dd>{{ formatDateTime(content.publishedAt) }}</dd>
            </div>
          </dl>

          <div v-if="actions.length > 0" class="action-list">
            <button
              v-for="action in actions"
              :key="action"
              type="button"
              class="btn"
              :class="action === 'unpublish' || action === 'reject' ? 'btn-danger' : 'btn-primary'"
              :disabled="Boolean(pendingAction) || saving"
              @click="act(action)"
            >
              {{ pendingAction === action ? '处理中…' : ACTION_META[action].label }}
            </button>
          </div>

          <p v-else-if="content && content.status === 'pending_review' && isAuthor" class="hint block-hint">
            内容正在等待审核，作者不能审核自己的内容。
          </p>

          <div v-if="content" class="aside-foot">
            <button type="button" class="btn btn-sm" @click="copyContentId">
              <AppIcon name="copy" :size="14" />
              {{ copiedId ? '已复制编号' : '复制内容编号' }}
            </button>
            <RouterLink :to="{ name: 'contentHistory', params: { id: content.id } }" class="btn btn-sm">
              修订历史
            </RouterLink>
          </div>
        </section>

        <section v-if="content" class="card block">
          <h2 class="block-title">当前进度</h2>
          <ol class="steps">
            <li :class="{ done: true }">草稿</li>
            <li :class="{ done: ['pending_review', 'approved', 'published'].includes(content.status) }">送审</li>
            <li :class="{ done: ['approved', 'published'].includes(content.status) }">审核通过</li>
            <li :class="{ done: content.status === 'published' }">已发布</li>
          </ol>
          <p class="hint steps-note">当前状态：{{ STATUS_LABEL[content.status] ?? content.status }}</p>
        </section>
      </aside>
    </div>

    <RejectDialog
      :open="rejectOpen"
      :title="content?.title ?? ''"
      :submitting="rejectSubmitting"
      @close="rejectOpen = false"
      @confirm="submitReject"
    />

    <ConflictDialog
      :open="conflict.open"
      :local-version="conflict.localVersion"
      :server-version="conflict.serverVersion"
      context="保存前服务端已更新这条内容。你可以先复制自己的修改，再加载最新版本。"
      @copy="copyMyDraft"
      @load="loadLatest"
      @later="keepForLater"
    />

    <PublishedDialog
      :open="published.open"
      :title="published.title"
      :published-at="published.publishedAt"
      :content-id="published.id"
      @close="published.open = false"
    />
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 316px;
  gap: 16px;
  align-items: start;
}

.column {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.block {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.block-title {
  font-size: 13.5px;
  font-weight: 650;
  color: var(--text);
  letter-spacing: 0.01em;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.counter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 16px;
}

.counter {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--text-faint);
  font-variant-numeric: tabular-nums;
}

.counter.over {
  color: var(--danger);
  font-weight: 600;
}

.body {
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.75;
}

.readonly-badge {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface-sunken);
  color: var(--text-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.locked-note {  font-size: 12px;
  color: var(--warn);
  background: var(--warn-soft);
  border: 1px solid var(--warn-line);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
}

.preview {
  background: var(--surface-muted);
}

.preview-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.preview-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  padding: 2px 7px;
  border-radius: 999px;
}

.preview-title {
  font-size: 19px;
  font-weight: 650;
  line-height: 1.4;
}

.preview-meta {
  font-size: 12px;
  color: var(--text-faint);
  margin-top: -8px;
}

.preview-summary {
  font-size: 13px;
  color: var(--text-muted);
  padding-left: 10px;
  border-left: 2px solid var(--border-strong);
}

.preview-body {
  white-space: pre-wrap;
  font-size: 13.5px;
  line-height: 1.85;
  color: var(--text);
  border-top: 1px solid var(--border);
  padding-top: 14px;
  word-break: break-word;
}

.switch-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.switch-input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.switch {
  flex: none;
  width: 34px;
  height: 20px;
  border-radius: 999px;
  background: var(--border-strong);
  position: relative;
  transition: background 0.15s ease;
  margin-top: 1px;
}

.switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: var(--shadow-sm);
  transition: transform 0.15s ease;
}

.switch-input:checked + .switch {
  background: var(--accent);
}

.switch-input:checked + .switch::after {
  transform: translateX(14px);
}

.switch-input:focus-visible + .switch {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.switch-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.switch-text strong {
  font-size: 13px;
}

.switch-text small {
  font-size: 11.5px;
  color: var(--text-faint);
  line-height: 1.5;
}

.state-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-top: 4px;
  border-top: 1px solid var(--border);
}

.meta > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

dt {
  font-size: 12px;
  color: var(--text-faint);
  flex: none;
}

dd {
  margin: 0;
  font-size: 12.5px;
  color: var(--text);
  text-align: right;
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.aside-foot {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.block-hint {
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.steps {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  counter-reset: step;
}

.steps li {
  position: relative;
  padding-left: 22px;
  font-size: 12.5px;
  color: var(--text-faint);
}

.steps li::before {
  content: '';
  position: absolute;
  left: 3px;
  top: 6px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--border-strong);
}

.steps li.done {
  color: var(--text);
  font-weight: 500;
}

.steps li.done::before {
  background: var(--accent);
}

.steps-note {
  margin-top: 4px;
}

.form-error {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--danger-line);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 12.5px;
}

.loading {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.skeleton-line {
  height: 14px;
  border-radius: 5px;
  background: linear-gradient(90deg, #eef2f5 25%, #f6f8fa 37%, #eef2f5 63%);
  background-size: 400% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

.skeleton-line.short {
  width: 45%;
}

@keyframes shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

@media (max-width: 1180px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
