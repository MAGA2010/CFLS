<script setup lang="ts">
import { computed } from 'vue'
import ContentListBody from '../../components/ContentListBody.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useListPage } from '../../composables/useListPage'
import { openSearch } from '../../lib/routes'

const { title, categories, activeCategory, list, setCategory } = useListPage(true)
const showFilters = computed(() => categories.value.length > 1)
</script>

<template>
  <AppPageContainer :title="title">
    <view class="news-page">
      <view class="news-actions">
        <image class="news-photo" src="/static/campus/motto.jpg" mode="aspectFill" aria-label="成外教学楼" />
        <text class="news-heading">校园新闻</text>
        <button class="search-entry" hover-class="search-pressed" @tap="openSearch">搜索内容</button>
      </view>
      <scroll-view v-if="showFilters" class="filter-scroll" scroll-x aria-label="按分类筛选新闻">
        <view class="filter-row">
          <button
            v-for="option in categories"
            :key="option.category ?? 'all'"
            class="filter-chip"
            :class="{ 'filter-chip-active': activeCategory === option.category }"
            :aria-pressed="activeCategory === option.category"
            hover-class="search-pressed"
            @tap="setCategory(option.category)"
          >{{ option.label }}</button>
        </view>
      </scroll-view>
      <ContentListBody :list="list" news />
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.news-page { display: flex; flex-direction: column; gap: $space-3; }
.news-actions { position: relative; display: flex; align-items: flex-end; justify-content: space-between; padding: 16px; height: 32vw; max-height: 190px; border-radius: 12px; overflow: hidden; }
.news-photo, .news-actions::after { position: absolute; inset: 0; width: 100%; height: 100%; }
.news-actions::after { content: ''; background: linear-gradient(0deg, rgba(8,25,51,.8), transparent 80%); }
.news-heading { position: relative; color: white; z-index: 1; font-size: 24px; font-weight: 700; letter-spacing: 2px; }
.search-entry {
  z-index: 1; display: flex; align-items: center;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
  color: $brand-ink;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
}
.filter-scroll { width: 100%; }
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
.search-pressed { opacity: 0.76; }
</style>
