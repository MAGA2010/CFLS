<script setup lang="ts">
import { computed } from 'vue'
import { canSubmitInquiry } from '../../api'
import AppButton from '../../components/AppButton.vue'
import ContentListBody from '../../components/ContentListBody.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useListPage } from '../../composables/useListPage'
import { openSearch, route } from '../../lib/routes'

const { title, context, categories, activeCategory, list, setCategory } = useListPage()
const showInquiry = computed(() => canSubmitInquiry && context.value?.type === 'admissions' &&
  (!context.value?.category || context.value.category === 'consultation'))
const showFilters = computed(() => categories.value.length > 1)
const openInquiry = () => uni.navigateTo({ url: route.inquiry })
</script>

<template>
  <AppPageContainer :title="title" back>
    <view class="list-page">
      <view class="list-actions">
        <button class="search-entry" hover-class="search-pressed" @tap="openSearch">搜索内容</button>
      </view>

      <scroll-view v-if="showFilters" class="filter-scroll" scroll-x aria-label="按栏目分类筛选">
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

      <!-- #ifdef CFLS_TEST_INQUIRY -->
      <AppButton v-if="showInquiry" text="测试咨询" type="primary" @tap="openInquiry" />
      <!-- #endif -->
      <ContentListBody :list="list" />
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.list-page { display: flex; flex-direction: column; gap: $space-3; }
.list-actions { display: flex; justify-content: flex-end; }
.search-entry {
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
