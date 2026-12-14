<script setup lang="ts">
import { reactive, ref } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { publicApi } from '../../api'
import ArticleCard from '../../components/ArticleCard.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorState from '../../components/ErrorState.vue'
import LoadingSkeleton from '../../components/LoadingSkeleton.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useResource } from '../../composables/useResource'
import { contentListUrl, openDetail } from '../../lib/routes'
import {
  segmentByKey, segmentFilter, studentUnionSegments,
  type StudentUnionSegment, type StudentUnionSegmentKey,
} from '../../lib/studentUnion'

const active = ref<StudentUnionSegmentKey>('intro')
const started = reactive<Record<string, boolean>>({})
const segments = studentUnionSegments.map((segment: StudentUnionSegment) => ({
  ...segment,
  resource: useResource(async () =>
    (await publicApi.list({ ...segmentFilter(segment), page: 1, pageSize: 5 })).data),
}))

const current = () => segments.find((segment) => segment.key === active.value) ?? segments[0]

function ensureLoaded() {
  const segment = current()
  if (!segment || started[segment.key]) return
  started[segment.key] = true
  void segment.resource.load()
}

function select(key: StudentUnionSegmentKey) {
  active.value = key
  ensureLoaded()
}

function openAll() {
  const segment = current()
  if (!segment) return
  uni.navigateTo({ url: contentListUrl(segmentFilter(segment)) })
}

function openArticle(id: string) {
  openDetail(id, false)
}

onLoad(() => ensureLoaded())
onPullDownRefresh(async () => {
  try {
    const segment = current()
    if (segment) await segment.resource.load()
  } finally {
    uni.stopPullDownRefresh()
  }
})
</script>

<template>
  <AppPageContainer title="学生会" back>
    <view class="union">
      <view class="union-intro">
        <text class="union-title">学生会专区</text>
        <text class="union-subtitle">简介、动态、通知与招新分开展示，内容均来自已发布数据。</text>
      </view>

      <scroll-view class="union-tabs" scroll-x aria-label="学生会分段">
        <view class="tab-row">
          <button
            v-for="segment in segments"
            :key="segment.key"
            class="tab"
            :class="{ 'tab-active': active === segment.key }"
            :aria-pressed="active === segment.key"
            hover-class="tab-pressed"
            @tap="select(segment.key)"
          >{{ segment.title }}</button>
        </view>
      </scroll-view>

      <template v-for="segment in segments" :key="segment.key">
        <view v-if="active === segment.key" class="segment">
          <text v-if="segment.note" class="segment-note" role="status">{{ segment.note }}</text>
          <LoadingSkeleton v-if="segment.resource.state.value.status === 'loading'" variant="list" />
          <ErrorState
            v-else-if="segment.resource.state.value.status === 'error'"
            :error="segment.resource.state.value.error"
            @retry="segment.resource.load"
          />
          <template v-else-if="segment.resource.state.value.status === 'ready'">
            <view v-if="segment.resource.state.value.data.length" class="segment-list">
              <view
                v-for="article in segment.resource.state.value.data"
                :key="article.id"
                class="segment-card-tap" role="button" :aria-label="article.title"
                @tap="openArticle(article.id)"
              >
                <ArticleCard :article="article" />
              </view>
            </view>
            <EmptyState v-else :kind="segment.empty" />
            <button
              v-if="segment.resource.state.value.data.length"
              class="segment-all"
              hover-class="tab-pressed"
              @tap="openAll"
            >查看全部{{ segment.title }}</button>
        </template>
      </view>
      </template>

      <view class="union-blocked" role="status">
        <text class="blocked-title">意见反馈与联系</text>
        <text class="blocked-detail">如需联系学生会，请通过“联系我们”页面的已发布渠道；当前未提供在线收集表单。</text>
        <text class="blocked-detail">本页为测试环境页面，所有示例内容均为合成数据。</text>
      </view>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.union { display: flex; flex-direction: column; gap: $space-3; }
.union-intro, .union-blocked {
  display: flex;
  flex-direction: column;
  gap: $space-1;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.union-title {
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 750;
}
.union-subtitle, .blocked-detail, .segment-note {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
}
.union-tabs { width: 100%; }
.tab-row { display: flex; gap: $space-2; padding: $space-1 0; }
.tab {
  flex: 0 0 auto;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-4;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: 1.35;
  white-space: nowrap;
}
.tab-active { background: $brand-wash; border-color: $brand-ink; color: $brand-ink; font-weight: 650; }
.tab-pressed { opacity: 0.76; }
.segment { display: flex; flex-direction: column; gap: $space-2; }
.segment-note {
  padding: $space-2 $space-3;
  border-left: 3px solid $brand-ink;
  border-radius: $radius-md;
  background: $brand-wash;
  color: $brand-ink;
}
.segment-list { display: flex; flex-direction: column; gap: $space-2; }
.segment-all {
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
  color: $brand-ink;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
}
.blocked-title { font-weight: 650; }
</style>
