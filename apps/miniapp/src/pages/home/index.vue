<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { canSubmitInquiry, publicApi } from '../../api'
import AppButton from '../../components/AppButton.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorState from '../../components/ErrorState.vue'
import FeedCard from '../../components/FeedCard.vue'
import LoadingSkeleton from '../../components/LoadingSkeleton.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useContentList } from '../../composables/useContentList'
import { feedIntro, feedNavTitle, feedPageSize, feedTitle } from '../../lib/feed'
import { openDetail, openList, openSearch, route } from '../../lib/routes'

const { items, initialLoading, loadingMore, error, paginationError, hasMore, refresh, loadMore } =
  useContentList((page) => publicApi.list({ page, pageSize: feedPageSize }))

const lead = computed(() => items.value[0])
const rest = computed(() => items.value.slice(1))

const isNews = (type: string) => type === 'news'
const open = (id: string, type: string) => openDetail(id, isNews(type))

onLoad(() => { void refresh() })
onPullDownRefresh(async () => {
  try { await refresh() } finally { uni.stopPullDownRefresh() }
})
onReachBottom(() => { void loadMore() })

const showCatalog = () => uni.switchTab({ url: route.catalog })
const showCourses = () => openList({ type: 'academics' })
const showInquiry = (kind: 'consultation' | 'visit') => uni.navigateTo({ url: `${route.inquiry}?kind=${kind}` })
</script>

<template>
  <AppPageContainer :title="feedNavTitle">
    <view class="home">
      <view class="masthead">
        <view class="masthead-copy">
          <text class="masthead-name">{{ feedTitle }}</text>
          <text class="masthead-intro">{{ feedIntro }}</text>
        </view>
        <button class="search-entry" hover-class="search-pressed" aria-label="搜索内容" @tap="openSearch">
          <view class="search-glass" aria-hidden="true" />
          <text class="search-label">搜索</text>
        </button>
      </view>

      <LoadingSkeleton v-if="initialLoading" variant="list" />

      <ErrorState v-else-if="error" :error="error" @retry="refresh" />

      <EmptyState v-else-if="items.length === 0" kind="no-content" />

      <template v-else>
        <view class="feed">
          <view v-if="lead" class="feed-lead">
            <FeedCard :article="lead" lead @tap="open(lead.id, lead.type)" />
          </view>
          <view v-for="item in rest" :key="item.id" class="feed-row">
            <FeedCard :article="item" @tap="open(item.id, item.type)" />
          </view>
        </view>

        <view class="feed-foot" role="status">
          <text v-if="paginationError" class="feed-foot-error">这一页没加载出来</text>
          <AppButton v-if="paginationError" text="重试" type="plain" @tap="loadMore" />
          <text v-else-if="loadingMore">正在加载…</text>
          <text v-else-if="hasMore">继续上滑，查看更早的内容</text>
          <text v-else>已经到底了</text>
        </view>
      </template>

      <view class="browse">
        <text class="browse-title">按栏目浏览</text>
        <text class="browse-note">学校介绍、课程、招生、校园生活等 25 个栏目，适合查找特定信息。</text>
        <view class="browse-actions">
          <AppButton text="打开栏目" type="plain" @tap="showCatalog" />
          <AppButton text="了解课程" type="plain" @tap="showCourses" />
        </view>
      </view>

      <view class="admissions">
        <text class="admissions-title">招生与咨询</text>
        <view class="admissions-actions">
          <!-- #ifdef CFLS_TEST_INQUIRY -->
          <AppButton
            v-if="canSubmitInquiry"
            text="预约参观（测试）"
            type="plain"
            @tap="showInquiry('visit')"
          />
          <AppButton
            v-if="canSubmitInquiry"
            text="测试咨询"
            type="primary"
            @tap="showInquiry('consultation')"
          />
          <!-- #endif -->
        </view>
        <!-- #ifdef CFLS_TEST_INQUIRY -->
        <text class="admissions-note">测试咨询与预约仅保存虚构信息，不是正式报名渠道。</text>
        <!-- #endif -->
        <text class="admissions-note">正式招生咨询与到访预约入口以学校公布为准。</text>
      </view>

      <text class="footnote">本页内容为合成数据，不代表学校正式发布内容。</text>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.home { display: flex; flex-direction: column; gap: $space-3; }

.masthead {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $space-3;
  padding: $space-4;
  overflow: hidden;
  border-radius: $radius-md;
  background: #183F9E;
  color: $surface;
}
.masthead-copy { display: flex; flex-direction: column; gap: $space-1; min-width: 0; }
.masthead-name {
  font-size: calc(36rpx * var(--cfls-font-scale, 1));
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.masthead-intro {
  color: #C9D8FF;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.search-entry {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: $space-1;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid #A9C2FF;
  border-radius: $radius-md;
  background: #F2F5FF;
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  font-weight: 700;
  line-height: 1.3;
}
.search-pressed { background: #D5E2FF; }
.search-glass {
  width: 22rpx;
  height: 22rpx;
  border: 2px solid currentColor;
  border-radius: 50%;
}

.feed {
  padding: 0 $space-3;
  background: $surface;
  border-radius: $radius-md;
}
.feed-lead {
  padding: $space-2 0 $space-3;
  border-bottom: $border-hairline solid $border;
}
.feed-row + .feed-row { border-top: $border-hairline solid $border; }

.feed-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $space-2;
  padding: $space-2 0;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.5;
}
.feed-foot-error { color: $state-error; }

.browse,
.admissions {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.browse-title,
.admissions-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 700;
  line-height: 1.4;
}
.browse-note,
.admissions-note {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.browse-actions,
.admissions-actions { display: flex; flex-wrap: wrap; gap: $space-2; }

.footnote {
  padding: 0 $space-1 $space-2;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.5;
  text-align: center;
}
</style>
