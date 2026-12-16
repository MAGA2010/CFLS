<script setup lang="ts">
import { computed } from 'vue'
import type { ContentSummary } from '../api/public'
import type { ResourceState } from '../composables/useResource'
import { articleTitle, campusPhoto } from '../lib/campus'
import { categoryLabel } from '../lib/categories'
import { extractScheduleItems } from '../lib/calendar'
import { parseContentDocument } from '../lib/contentBlocks'
import { feedTitle, typeLabel } from '../lib/feed'
import { formatLocalTime } from '../lib/time'
import ArticleBody from './ArticleBody.vue'
import CalendarMonth from './CalendarMonth.vue'
import ErrorState from './ErrorState.vue'
import LoadingSkeleton from './LoadingSkeleton.vue'

const props = defineProps<{ state: ResourceState<ContentSummary> }>()
const emit = defineEmits<{ retry: [] }>()

const labels = computed(() => props.state.status === 'ready'
  ? {
      type: typeLabel(props.state.data.type),
      category: categoryLabel(props.state.data.category),
    }
  : { type: '', category: '' })

const scheduleItems = computed(() =>
  props.state.status === 'ready' ? extractScheduleItems(parseContentDocument(props.state.data.body)) : [],
)
</script>

<template>
  <LoadingSkeleton v-if="state.status === 'loading'" variant="detail" />
  <ErrorState v-else-if="state.status === 'error'" :error="state.error" back-on-not-found @retry="emit('retry')" />
  <view v-else class="detail">
    <view class="detail-kicker">
      <text class="detail-source">{{ feedTitle }}</text>
      <text class="detail-tag">{{ labels.type }} · {{ labels.category }}</text>
    </view>
    <text class="detail-title" :aria-label="state.data.title">{{ articleTitle(state.data) }}</text>
    <text v-if="state.data.summary" class="detail-summary">{{ state.data.summary }}</text>
    <view class="detail-meta">
      <text>{{ formatLocalTime(state.data.publishedAt) }}</text>
      <text v-if="state.data.isDemo" class="detail-demo">合成示例</text>
    </view>
    <image v-if="campusPhoto(state.data)" class="campus-view" :src="campusPhoto(state.data)" mode="aspectFill" aria-label="成外校园风光配图" />
    <view v-else class="article-rule" aria-hidden="true" />
    <ArticleBody :body="state.data.body" />
    <!-- #ifdef MP-WEIXIN -->
    <text class="share-hint">点击右上角 · 转发给家人或朋友</text>
    <!-- #endif -->
    <view v-if="scheduleItems.length > 0" class="detail-calendar">
      <text class="detail-section-title">月历视图</text>
      <CalendarMonth :items="scheduleItems" />
    </view>
  </view>
</template>

<style scoped lang="scss">
.campus-view { width: 100%; height: 46vw; max-height: 340px; border-radius: 8px; }
.detail {
  display: flex;
  flex-direction: column;
  gap: $space-3;
  min-width: 0;
  padding: 22px 18px;
  background: $surface;
  border-radius: $radius-md;
}
.detail-kicker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: $space-2;
}
.detail-source {
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  font-weight: 700;
}
.detail-tag {
  padding: 2rpx $space-1;
  border-radius: 6rpx;
  background: $brand-wash;
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.detail-title {
  font-size: calc(42rpx * var(--cfls-font-scale, 1));
  font-weight: 750;
  line-height: 1.34;
  overflow-wrap: anywhere;
}
.detail-summary {
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
}
.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: $space-1 $space-2;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.detail-demo { color: $brand-ink; }
.article-rule { border-top: $border-hairline solid $border; }
.share-hint {
  padding: $space-2 $space-3;
  border-radius: $radius-md;
  background: $brand-wash;
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.5;
  text-align: center;
}
.detail-calendar {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  padding-top: $space-2;
  border-top: $border-hairline solid $border;
}
.detail-section-title {
  font-size: $font-body;
  font-weight: 600;
  color: $text-primary;
}
</style>
