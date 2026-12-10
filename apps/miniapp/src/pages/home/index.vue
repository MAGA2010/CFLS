<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { canSubmitInquiry, publicApi } from '../../api'
import AppButton from '../../components/AppButton.vue'
import HomeSection from '../../components/HomeSection.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useResource } from '../../composables/useResource'
import { formatLocalTime } from '../../lib/time'
import {
  homeGridEntries, homeSections, upcomingActivitiesBlockedNote, upcomingActivitiesTitle,
} from '../../lib/home'
import { openDetail, openList, openSearch, route } from '../../lib/routes'
const sections = homeSections.map((section) => ({
  ...section,
  ...useResource(async () =>
    (await publicApi.list({ ...section.filter, page: 1, pageSize: section.size })).data),
}))

const newsSection = sections[0]
const notice = computed(() => {
  const state = newsSection.state.value
  if (state.status !== 'ready') return undefined
  return state.data[0]
})

const load = () => Promise.all(sections.map((section) => section.load()))
onLoad(() => { void load() })
onPullDownRefresh(async () => {
  try { await load() } finally { uni.stopPullDownRefresh() }
})

const showCatalog = () => uni.switchTab({ url: route.catalog })
const showNews = () => uni.switchTab({ url: route.news })
const showCourses = () => openList({ type: 'academics' })
const showInquiry = (kind: 'consultation' | 'visit') => uni.navigateTo({ url: `${route.inquiry}?kind=${kind}` })
</script>

<template>
  <AppPageContainer title="校园指南">
    <view class="home">
      <view class="school-intro">
        <view class="school-illustration" aria-hidden="true">
          <view class="hero-orbit hero-orbit-large" />
          <view class="hero-orbit hero-orbit-small" />
          <view class="hero-page hero-page-back" />
          <view class="hero-page hero-page-front">
            <view class="hero-rule hero-rule-long" />
            <view class="hero-rule" />
            <view class="hero-rule hero-rule-short" />
          </view>
        </view>
        <view class="school-intro-content">
          <view class="school-name">
            <text class="school-name-line">成都外国语学校</text>
            <text class="school-name-line">国际部</text>
          </view>
          <text class="school-slogan">测试环境演示页面 · 内容以已发布数据为准</text>
          <view class="hero-actions">
            <button class="school-link" hover-class="school-link-pressed" @tap="openSearch">搜索</button>
            <button class="school-link" hover-class="school-link-pressed" @tap="showCatalog">
              <text>浏览栏目</text><view class="school-link-arrow" aria-hidden="true" />
            </button>
          </view>
        </view>
      </view>

      <button v-if="notice" class="notice-bar" hover-class="notice-pressed" @tap="openDetail(notice.id, true)">
        <text class="notice-tag">通知</text>
        <text class="notice-text">{{ notice.title }}</text>
        <text class="notice-time">{{ formatLocalTime(notice.publishedAt) }}</text>
      </button>
      <view v-else-if="newsSection.state.value.status === 'error'" class="notice-bar notice-muted" role="status">
        <text class="notice-text">通知栏暂时不可用，可稍后下拉刷新。</text>
      </view>
      <view v-else class="notice-bar notice-muted" role="status">
        <text class="notice-text">暂无通知。</text>
      </view>

      <view class="home-grid" aria-label="栏目快捷入口">
        <button
          v-for="entry in homeGridEntries"
          :key="entry.filter.type"
          class="grid-cell"
          hover-class="grid-pressed"
          @tap="openList(entry.filter)"
        >
          <text class="grid-label">{{ entry.label }}</text>
        </button>
      </view>

      <HomeSection
        v-for="section in sections"
        :key="section.filter.type"
        :title="section.title"
        :link="section.link"
        :state="section.state.value"
        :empty="section.filter.type === 'news' ? 'no-content' : 'pending-school'"
        :hide-empty="section.filter.type === 'admissions'"
        @open="openList(section.filter)"
        @article="openDetail($event, section.filter.type === 'news')"
        @retry="section.load"
      />

      <view class="home-block" role="status">
        <view class="block-head">
          <text class="block-title">{{ upcomingActivitiesTitle }}</text>
          <button class="block-link" hover-class="grid-pressed" @tap="showNews">全部新闻</button>
        </view>
        <text class="block-note">{{ upcomingActivitiesBlockedNote }}</text>
      </view>

      <view class="home-block">
        <view class="block-head">
          <text class="block-title">招生与课程</text>
        </view>
        <view class="block-actions">
          <AppButton text="了解课程" type="plain" @tap="showCourses" />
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
        <text class="block-note">测试咨询与报名仅保存虚构信息，不是正式报名渠道。</text>
        <!-- #endif -->
        <text class="block-note">招生咨询与到访预约入口以正式上线版本为准。</text>
      </view>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.home { display: flex; flex-direction: column; gap: $space-4; }
.school-intro {
  position: relative;
  min-height: 282rpx;
  overflow: hidden;
  border-radius: $radius-md;
  background: #183F9E;
  color: $surface;
}
.school-intro-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: $space-2;
  max-width: 82%;
  padding: $space-4;
}
.school-name {
  font-size: calc(46rpx * var(--cfls-font-scale, 1));
  font-weight: 750;
  line-height: 1.16;
  overflow-wrap: anywhere;
}
.school-name-line { display: block; }
.school-slogan {
  color: #C9D8FF;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.hero-actions { display: flex; flex-wrap: wrap; gap: $space-2; }
.school-link {
  display: flex;
  align-items: center;
  gap: $space-2;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid #A9C2FF;
  border-radius: $radius-md;
  background: #F2F5FF;
  color: $brand-ink;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 700;
  line-height: 1.25;
  text-align: left;
  white-space: normal;
}
.school-link-pressed { background: #D5E2FF; }
.school-link-arrow {
  flex: 0 0 $space-1;
  height: $space-1;
  border-top: 2px solid currentColor;
  border-right: 2px solid currentColor;
  transform: rotate(45deg);
}
.school-illustration { position: absolute; right: 0; bottom: 0; width: 48%; height: 100%; pointer-events: none; }
.hero-orbit { position: absolute; border: 1px solid #6C92EF; border-radius: 50%; }
.hero-orbit-large { width: 340rpx; height: 340rpx; right: -155rpx; top: -58rpx; }
.hero-orbit-small { width: 290rpx; height: 290rpx; right: -118rpx; top: -30rpx; opacity: 0.65; }
.hero-page {
  position: absolute;
  bottom: -42rpx;
  width: 147rpx;
  height: 206rpx;
  border: 1px solid #799AFF;
  border-radius: $radius-md;
}
.hero-page-back { right: 76rpx; transform: rotate(-20deg); background: #2F5BC6; }
.hero-page-front { right: 24rpx; transform: rotate(12deg); background: #426DDB; }
.hero-rule { width: 72rpx; height: 4rpx; margin: $space-2 auto 0; border-radius: 5rpx; background: #B2C7FF; }
.hero-rule-long { width: 88rpx; margin-top: $space-4; }
.hero-rule-short { width: 52rpx; }
.notice-bar {
  display: flex;
  align-items: center;
  gap: $space-2;
  width: 100%;
  min-height: $tap-min-height;
  margin: 0;
  padding: $space-2 $space-3;
  border-radius: $radius-md;
  background: $surface;
  color: $text-primary;
  text-align: left;
  line-height: 1.35;
}
.notice-pressed { background: $brand-wash; }
.notice-muted { color: $text-secondary; }
.notice-tag {
  flex: 0 0 auto;
  padding: 2rpx $space-1;
  border-radius: 6rpx;
  background: $brand-wash;
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.notice-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  text-overflow: ellipsis;
  white-space: nowrap;
}
.notice-time {
  flex: 0 0 auto;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.home-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: $space-2;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.grid-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: $tap-min-height;
  margin: 0;
  padding: $space-1;
  border-radius: $radius-md;
  background: $bg-page;
  color: $text-primary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.3;
  text-align: center;
}
.grid-pressed { background: $brand-wash; }
.grid-label { overflow-wrap: anywhere; }
.home-block {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.block-head { display: flex; align-items: center; justify-content: space-between; gap: $space-2; }
.block-title { font-size: calc(#{$font-title} * var(--cfls-font-scale, 1)); font-weight: 700; }
.block-link {
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-1;
  background: transparent;
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.3;
}
.block-note {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
}
.block-actions { display: flex; flex-wrap: wrap; gap: $space-2; }
</style>
