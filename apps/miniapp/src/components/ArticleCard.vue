<script setup lang="ts">
import { computed } from 'vue'
import type { ContentSummary } from '../api/public'
import { articleTitle, campusPhoto } from '../lib/campus'
import { typeLabel } from '../lib/feed'
import { formatLocalTime } from '../lib/time'

const props = defineProps<{ article: ContentSummary; lead?: boolean; inFeed?: boolean }>()
const photo = computed(() => campusPhoto(props.article))
const date = computed(() => formatLocalTime(props.article.publishedAt).slice(0, 10).replace(/-/g, '.'))
</script>

<template>
  <view class="article-card" :class="{ compact: inFeed }" hover-class="card-pressed">
    <view class="article-copy">
      <text class="article-title">{{ inFeed ? articleTitle(article) : article.title }}</text>
      <text v-if="article.summary && !article.isDemo" class="article-summary">{{ article.summary }}</text>
      <view class="article-meta">
        <text v-if="lead" class="latest">最新</text>
        <text class="section">{{ typeLabel(article.type) }}</text>
        <text class="date">{{ date }}</text>
      </view>
    </view>
    <image v-if="photo" class="thumb" mode="aspectFill" :src="photo" lazy-load aria-hidden="true" />
    <view v-else class="article-chevron" aria-hidden="true" />
  </view>
</template>

<style scoped lang="scss">
.article-card {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 15px 14px;
  background: $surface;
  border-radius: 0;
  text-align: left;
  color: $text-primary;
}
.card-pressed { background: $brand-wash; }
.article-copy { flex: 1; min-width: 0; }
.article-title, .article-summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-size: calc(17px * var(--cfls-font-scale, 1));
  font-weight: 650;
  line-height: 1.45;
}
.article-summary { margin-top: 5px; color: $text-secondary; font-weight: 400; font-size: calc(14px * var(--cfls-font-scale, 1)); }
.article-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; margin-top: 12px; color: $text-secondary; font-size: calc(12px * var(--cfls-font-scale, 1)); line-height: 1.45; }
.latest { color: #a44424; font-size: 11px; font-weight: 650; }
.section { color: $brand-ink; }
.date { display: inline-flex; align-items: center; font-variant-numeric: tabular-nums; }
.date::before { content: ''; width: 3px; height: 3px; background: #a6b4c2; border-radius: 50%; margin-right: 9px; }
.thumb { flex: none; width: 32%; height: 19vw; max-height: 106px; border-radius: 3px; background: $bg-page; }
@media (min-width: 560px) {
  .article-title { font-size: calc(21px * var(--cfls-font-scale, 1)); }
  .article-meta { font-size: 13px; margin-top: 17px; }
  .thumb { width: 166px; }
  .article-card { padding: 19px 18px; }
}
.article-chevron { flex: none; width: 7px; height: 7px; margin-right: 4px; border-top: 1px solid $text-secondary; border-right: 1px solid $text-secondary; transform: rotate(45deg); }
.compact { padding-left: 0; padding-right: 0; border-radius: 0; }
</style>
