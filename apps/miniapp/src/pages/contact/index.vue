<script setup lang="ts">
import { computed } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { publicApi } from '../../api'
import ArticleBody from '../../components/ArticleBody.vue'
import EmptyState from '../../components/EmptyState.vue'
import ErrorState from '../../components/ErrorState.vue'
import LoadingSkeleton from '../../components/LoadingSkeleton.vue'
import AppPageContainer from '../../components/PageContainer.vue'
import { useResource } from '../../composables/useResource'
import {
  contactChannels, contactPendingNote, contactTestNotice, wechatServiceNote,
} from '../../lib/contact'
import { formatLocalTime } from '../../lib/time'

const { state, load } = useResource(async () =>
  (await publicApi.list({ type: 'contact', category: 'contact', page: 1, pageSize: 5 })).data)

const articles = computed(() => (state.value.status === 'ready' ? state.value.data : []))
const channels = contactChannels()

onLoad(() => { void load() })
onPullDownRefresh(async () => {
  try { await load() } finally { uni.stopPullDownRefresh() }
})
</script>

<template>
  <AppPageContainer title="联系我们" back>
    <view class="contact">
      <LoadingSkeleton v-if="state.status === 'loading'" variant="detail" />
      <ErrorState v-else-if="state.status === 'error'" :error="state.error" @retry="load" />
      <template v-else>
        <EmptyState v-if="!articles.length" kind="pending-school" />
        <view v-for="article in articles" :key="article.id" class="contact-article">
          <text class="contact-title">{{ article.title }}</text>
          <view class="contact-meta">
            <text>{{ formatLocalTime(article.publishedAt) }}</text>
            <text v-if="article.isDemo" class="contact-demo">合成示例</text>
          </view>
          <ArticleBody :body="article.body" />
        </view>

        <view class="contact-channels">
          <text class="channels-title">联系渠道</text>
          <text class="channels-note" role="status">{{ contactPendingNote }}</text>
          <view
            v-for="channel in channels"
            :key="channel.kind"
            class="channel-row"
            :aria-label="`${channel.label}：待学校确认`"
          >
            <text class="channel-label">{{ channel.label }}</text>
            <text class="channel-value">待学校确认</text>
          </view>
          <view class="channel-row" aria-label="微信客服：需在小程序后台配置后开放">
            <text class="channel-label">微信客服</text>
            <text class="channel-value">需在小程序后台配置后开放，当前未接入</text>
          </view>
        </view>

        <view class="contact-notice" role="status">
          <text>{{ wechatServiceNote }}</text>
          <text>{{ contactTestNotice }}</text>
        </view>
      </template>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.contact { display: flex; flex-direction: column; gap: $space-3; min-width: 0; }
.contact-article {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  min-width: 0;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.contact-title {
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 750;
  line-height: 1.36;
  overflow-wrap: anywhere;
}
.contact-meta {
  display: flex;
  flex-wrap: wrap;
  gap: $space-1 $space-2;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.contact-demo { color: $brand-ink; }
.contact-channels, .contact-notice {
  display: flex;
  flex-direction: column;
  gap: $space-2;
  padding: $space-3;
  border-radius: $radius-md;
  background: $surface;
}
.channels-title { font-size: calc(#{$font-body} * var(--cfls-font-scale, 1)); font-weight: 650; }
.channels-note, .contact-notice text, .channel-value {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
}
.channel-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: $space-1 $space-3;
  min-height: $tap-min-height;
  align-items: center;
  padding: $space-2 0;
  border-top: $border-hairline solid $border;
}
.channel-label { font-size: calc(#{$font-body} * var(--cfls-font-scale, 1)); }
.channel-value { flex: 1 1 auto; text-align: right; }
.contact-notice { border-left: 3px solid $brand-ink; background: $brand-wash; }
</style>
