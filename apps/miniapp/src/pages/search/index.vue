<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { publicApi } from '../../api'
import type { ContentType } from '../../api/public'
import ArticleCard from '../../components/ArticleCard.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorState from '../../components/ErrorState.vue'
import LoadingSkeleton from '../../components/LoadingSkeleton.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useSearch } from '../../composables/useSearch'
import { eventValue } from '../../lib/events'
import { openDetail } from '../../lib/routes'
import { searchLimits, searchTypeOptions, type SearchTypeFilter } from '../../lib/search'

const draft = ref('')
const search = useSearch((type, page) => publicApi.list({
  ...(type === 'all' ? {} : { type: type as ContentType }),
  page,
  pageSize: searchLimits.pageSize,
}))
const { keyword, filter, phase, items, error, scanned, truncated, partial, hint } = search

const idle = computed(() => phase.value === 'idle')
const noResults = computed(() => phase.value === 'ready' && items.value.length === 0)
const resultCount = computed(() => items.value.length)

function submit() {
  void search.run(draft.value)
}

function onInput(event: unknown) {
  const value = eventValue(event)
  if (value === undefined) return
  draft.value = value
  if (!value.trim()) search.clear()
}

function onClear() {
  draft.value = ''
  search.clear()
}

function onFilter(value: SearchTypeFilter) {
  search.setFilter(value)
}

function open(id: string) {
  const article = items.value.find((item) => item.id === id)
  openDetail(id, article?.type === 'news')
}

onLoad((options) => {
  const initial = typeof options?.keyword === 'string' ? options.keyword : ''
  if (!initial) return
  draft.value = initial
  void search.run(initial)
})
</script>

<template>
  <AppPageContainer title="搜索" back>
    <view class="search-page">
      <view class="search-bar">
        <input
          class="search-input"
          type="text"
          confirm-type="search"
          aria-label="搜索已发布内容"
          placeholder="搜索标题或摘要"
          :value="draft"
          :maxlength="searchLimits.keyword"
          @input="onInput"
          @confirm="submit"
        />
        <button v-if="draft" class="search-clear" aria-label="清除搜索" @tap="onClear">清除</button>
        <button class="search-submit" hover-class="search-pressed" @tap="submit">搜索</button>
      </view>

      <scroll-view class="search-filters" scroll-x aria-label="按内容类型筛选">
        <view class="filter-row">
          <button
            v-for="option in searchTypeOptions"
            :key="option.value"
            class="filter-chip"
            :class="{ 'filter-chip-active': filter === option.value }"
            :aria-pressed="filter === option.value"
            hover-class="search-pressed"
            @tap="onFilter(option.value)"
          >{{ option.label }}</button>
        </view>
      </scroll-view>

      <view v-if="idle" class="search-notice">
        <text class="notice-title">输入关键词开始搜索</text>
        <text class="notice-detail">{{ hint }}</text>
        <text class="notice-detail">当前为客户端检索：服务端搜索接口尚未提供，结果仅覆盖已加载范围。</text>
      </view>

      <LoadingSkeleton v-else-if="phase === 'searching'" variant="list" />

      <ErrorState v-else-if="phase === 'error' && error" :error="error" retry-text="重新搜索" @retry="search.retry" />

      <template v-else>
        <view v-if="partial || truncated" class="search-warning" role="status">
          <text v-if="partial">部分内容类型加载失败，结果可能不完整。</text>
          <text v-if="truncated">仅检索了最近 {{ searchLimits.typedPages * searchLimits.pageSize }} 条内容，可缩小类型后重试。</text>
        </view>
        <view v-if="resultCount > 0" class="search-summary" role="status">
          <text>找到 {{ resultCount }} 条相关内容</text>
          <text class="search-scanned">已检查 {{ scanned }} 条已发布内容</text>
        </view>
        <view v-if="resultCount > 0" class="search-results">
          <ArticleCard
            v-for="article in items"
            :key="article.id"
            :article="article"
            @tap="open"
          />
        </view>
        <EmptyState v-else-if="noResults" kind="no-content" />
        <view v-if="noResults" class="search-empty-hint">
          <text>没有找到与“{{ keyword }}”匹配的已发布内容，可尝试更短的关键词。</text>
        </view>
      </template>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.search-page { display: flex; flex-direction: column; gap: $space-3; }
.search-bar {
  display: flex;
  align-items: center;
  gap: $space-2;
  padding: $space-1;
  background: $surface;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
}
.search-input {
  flex: 1;
  min-width: 0;
  height: $tap-min-height;
  padding: 0 $space-2;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
}
.search-clear, .search-submit {
  flex: 0 0 auto;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border-radius: $radius-md;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: 1.3;
  white-space: nowrap;
}
.search-clear { background: $bg-page; color: $text-secondary; }
.search-submit { background: $brand-ink; color: $surface; }
.search-pressed { opacity: 0.76; }
.search-filters { width: 100%; }
.filter-row { display: flex; gap: $space-2; padding: $space-1 0; }
.filter-chip {
  flex: 0 0 auto;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.35;
  white-space: nowrap;
}
.filter-chip-active { background: $brand-wash; border-color: $brand-ink; color: $brand-ink; font-weight: 650; }
.search-notice, .search-warning, .search-summary, .search-empty-hint {
  display: flex;
  flex-direction: column;
  gap: $space-1;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.notice-title { font-weight: 700; }
.notice-detail, .search-scanned, .search-empty-hint {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
}
.search-warning { border-left: 3px solid $state-error; color: $text-primary; font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1)); }
.search-summary { flex-direction: row; flex-wrap: wrap; align-items: baseline; gap: $space-1 $space-2; }
.search-summary text:first-child { font-weight: 650; }
.search-results { display: flex; flex-direction: column; gap: $space-2; }
</style>
