<script setup lang="ts">
import { computed } from 'vue'
import type { ContentSummary } from '../api/public'
import type { ResourceState } from '../composables/useResource'
import { extractScheduleItems } from '../lib/calendar'
import { parseContentDocument } from '../lib/contentBlocks'
import { formatLocalTime } from '../lib/time'
import ArticleBody from './ArticleBody.vue'
import CalendarMonth from './CalendarMonth.vue'
import ErrorState from './ErrorState.vue'
import LoadingSkeleton from './LoadingSkeleton.vue'
import SafeImage from './SafeImage.vue'

const props = defineProps<{ state: ResourceState<ContentSummary> }>()
const emit = defineEmits<{ retry: [] }>()

const scheduleItems = computed(() =>
  props.state.status === 'ready' ? extractScheduleItems(parseContentDocument(props.state.data.body)) : [],
)
</script>

<template>
  <LoadingSkeleton v-if="state.status === 'loading'" variant="detail" />
  <ErrorState v-else-if="state.status === 'error'" :error="state.error" back-on-not-found @retry="emit('retry')" />
  <view v-else class="detail">
    <text class="detail-title" :aria-label="state.data.title">{{ state.data.title }}</text>
    <view class="detail-meta">
      <text>{{ formatLocalTime(state.data.publishedAt) }}</text>
      <text v-if="state.data.isDemo" class="detail-demo">合成示例</text>
    </view>
    <SafeImage ratio="2:1" />
    <ArticleBody :body="state.data.body" />
    <view v-if="scheduleItems.length > 0" class="detail-calendar">
      <text class="detail-section-title">月历视图</text>
      <CalendarMonth :items="scheduleItems" />
    </view>
  </view>
</template>

<style scoped lang="scss">
.detail {
  display: flex;
  flex-direction: column;
  gap: $space-3;
  min-width: 0;
  padding: $space-3;
  background: $surface;
  border-radius: $radius-md;
}
.detail-title {
  display: -webkit-box;
  overflow: hidden;
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 750;
  line-height: 1.36;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: $space-1 $space-2;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.detail-demo { color: $brand-ink; }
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
