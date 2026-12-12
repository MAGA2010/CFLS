<script setup lang="ts">
import { computed } from 'vue'
import type { ContentSummary } from '../api/public'
import { typeLabel } from '../lib/feed'
import { formatLocalTime } from '../lib/time'

const props = defineProps<{ article: ContentSummary; lead?: boolean }>()
const emit = defineEmits<{ tap: [id: string] }>()
if (import.meta.env.DEV && !props.article) throw new Error('FeedCard requires an article.')

const label = computed(() => typeLabel(props.article.type))
const timestamp = computed(() => formatLocalTime(props.article.publishedAt))
</script>

<template>
  <button
    class="feed-card"
    :class="{ lead }"
    hover-class="feed-pressed"
    :aria-label="`${label}：${article.title}`"
    @tap.stop="emit('tap', article.id)"
  >
    <view class="feed-meta">
      <text class="feed-tag">{{ label }}</text>
      <text v-if="lead" class="lead-badge">最新</text>
      <text class="feed-time">{{ timestamp }}</text>
    </view>
    <text class="feed-title">{{ article.title }}</text>
    <text v-if="article.summary" class="feed-summary">{{ article.summary }}</text>
  </button>
</template>

<style scoped lang="scss">
.feed-card {
  display: flex;
  flex-direction: column;
  gap: $space-1;
  width: 100%;
  min-height: $tap-min-height;
  margin: 0;
  padding: $space-3 0;
  color: $text-primary;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 0;
}
.feed-card::after { border: 0; }
.feed-pressed { background: $brand-wash; }
.feed-meta {
  display: flex;
  align-items: center;
  gap: $space-2;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.4;
}
.feed-tag,
.lead-badge {
  padding: 2rpx $space-1;
  border-radius: 6rpx;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.feed-tag {
  background: $brand-wash;
  color: $brand-ink;
}
.lead-badge {
  background: $brand-ink;
  color: $surface;
  font-weight: 700;
}
.feed-time { color: $text-secondary; }
.feed-title {
  display: -webkit-box;
  overflow: hidden;
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 650;
  line-height: 1.38;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.feed-summary {
  display: -webkit-box;
  overflow: hidden;
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: 1.5;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.lead .feed-title {
  font-size: calc(44rpx * var(--cfls-font-scale, 1));
  line-height: 1.32;
  -webkit-line-clamp: 3;
}
.lead .feed-summary { -webkit-line-clamp: 3; }
</style>
