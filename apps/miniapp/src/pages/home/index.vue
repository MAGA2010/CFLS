<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { canSubmitInquiry, publicApi } from '../../api'
import AppButton from '../../components/AppButton.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorState from '../../components/ErrorState.vue'
import FeedCard from '../../components/FeedCard.vue'
import type { ContentType } from '../../api/public'
import { views } from '../../lib/campus'
import LoadingSkeleton from '../../components/LoadingSkeleton.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useContentList } from '../../composables/useContentList'
import { feedNavTitle, feedPageSize } from '../../lib/feed'
import { openList, route } from '../../lib/routes'

const slide = ref(0)
const filters: { title: string; type?: ContentType }[] = [
  { title: '最新发布' }, { title: '学校介绍', type: 'school' },
  { title: '课程体系', type: 'academics' }, { title: '招生信息', type: 'admissions' },
  { title: '校园生活', type: 'campus' }, { title: '升学指导', type: 'outcomes' },
]
const active = ref(0)
const { items, initialLoading, loadingMore, error, paginationError, hasMore, refresh, loadMore } =
  useContentList((page) => {
    const type = filters[active.value]?.type
    return type ? publicApi.list({ type, page, pageSize: feedPageSize })
      : publicApi.list({ page, pageSize: feedPageSize })
  })

function choose(index: number) {
  if (index === active.value) return
  active.value = index
  items.value = []
  void refresh()
}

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
  <AppPageContainer :title="feedNavTitle" home>
    <view class="home">
      <view class="gallery">
        <swiper class="album" circular :current="slide" @change="slide = $event.detail.current">
          <swiper-item v-for="photo in views" :key="photo.key">
            <image class="photo" :src="'/static/campus/' + photo.key + '.jpg'" mode="aspectFill" :aria-label="photo.alt" />
            <view class="caption">
              <text class="eyebrow">成外印象</text>
              <text class="headline">{{ photo.title }}</text>
            </view>
          </swiper-item>
        </swiper>
        <button class="next" aria-label="下一张校园照片" hover-class="pressed" @tap="slide = (slide + 1) % views.length">
          <text>0{{ slide + 1 }}</text><text class="count"> / 0{{ views.length }}</text>
          <view class="arrow" />
        </button>
      </view>
      <view class="publication-head">
        <text class="publication-title" role="heading" aria-level="1">校园发布</text>
        <button class="publication-index" hover-class="pressed" @tap="showCatalog">栏目导航 ›</button>
      </view>
      <scroll-view class="categories" scroll-x :show-scrollbar="false" :scroll-into-view="'cat-' + Math.max(0, active - 1)" scroll-with-animation>
        <view class="tabs">
          <button v-for="(filter, index) in filters" :id="'cat-' + index" :key="filter.title"
            class="category" :class="{ selected: active === index }" :aria-pressed="active === index"
            hover-class="pressed" @tap="choose(index)">{{ filter.title }}</button>
        </view>
      </scroll-view>

      <LoadingSkeleton v-if="initialLoading" variant="list" />

      <ErrorState v-else-if="error" :error="error" @retry="refresh" />

      <EmptyState v-else-if="items.length === 0" kind="no-content" />

      <template v-else>
        <view class="feed">
          <view v-for="(item, index) in items" :key="item.id" class="feed-row">
            <FeedCard :article="item" :lead="index === 0 && active === 0" />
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
.home { display: flex; flex-direction: column; }
.gallery { position: relative; background: #183960; }
.album { height: 35vw; max-height: 224px; min-height: 122px; }
.photo { display: block; width: 100%; height: 100%; }
.caption {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 0 5% 5%;
  color: white;
  background: linear-gradient(180deg, transparent 44%, rgba(3, 18, 40, .80));
}
.eyebrow { display: flex; align-items: center; gap: 9px; font-size: 12px; letter-spacing: 3px; }
.eyebrow::before { content: ''; width: 22px; height: 2px; background: #f1c375; }
.headline {
  font: 700 24px/1.35 "Songti SC", "STSong", "SimSun", serif;
  margin-top: 6px;
  letter-spacing: 1px;
  text-shadow: 0 1px 5px rgba(0,0,0,.25);
}
.next {
  position: absolute;
  right: 4%; bottom: 5%;
  display: flex;
  align-items: center;
  padding: 0 6px;
  height: 44px;
  color: white;
  background: transparent;
  font: 600 14px/1 Georgia, serif;
  letter-spacing: 1px;
}
.count { margin-left: 4px; opacity: .8; font-size: 12px; }
.arrow { margin-left: 10px; width: 8px; height: 8px; border-top: 1.5px solid; border-right: 1.5px solid; transform: rotate(45deg); }
.publication-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 13px 18px 0; background: $surface;
}
.publication-title { color: $brand-ink; font: 700 calc(24px * var(--cfls-font-scale, 1))/1.3 "Songti SC", STSong, SimSun, serif; }
.publication-index {
  color: $text-secondary; font-size: calc(13px * var(--cfls-font-scale, 1));
  margin: 0; padding: 0 0 0 8px; min-height: 44px; line-height: 44px; background: transparent;
}
.publication-index::after { border: 0; }
.categories { width: 100%; background: white; border-bottom: 1px solid $border; }
.tabs { display: inline-flex; justify-content: space-between; min-width: 100%; box-sizing: border-box; padding: 0 18px; gap: 23px; }
.category {
  flex-shrink: 0; position: relative; padding: 0; margin: 0; color: $text-secondary;
  background: transparent; font-size: calc(15px * var(--cfls-font-scale, 1)); line-height: 45px;
}
.selected { color: $brand-ink; font-weight: 700; }
.selected::before { position: absolute; content: ''; left: 25%; right: 25%; height: 2px; bottom: 0; background: $brand; }
.feed { background: $surface; padding: 0 18px; }
.feed-row + .feed-row { border-top: 1px solid $border; }
.next::after, .category::after { border: 0; }
.pressed { opacity: .72; }
@media (max-width: 359px) {
  .headline { font-size: 20px; letter-spacing: 0; }
  .next { right: 2%; bottom: 3%; }
}
@media (min-width: 560px) {
  .headline { font-size: 34px; }
  .caption { padding: 0 32px 26px; }
  .next { bottom: 24px; font-size: 19px; }
  .count { font-size: 15px; }
  .publication-head, .tabs { padding-right: 30px; padding-left: 30px; }
  .category { font-size: 16px; line-height: 58px; }
  .feed { padding: 0 30px; }
}
.browse, .admissions, .footnote { margin: 0 14px 12px; }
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
  border-top: 1px solid $border;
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
