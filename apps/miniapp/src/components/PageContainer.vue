<script setup lang="ts">
import { useMock } from '../lib/config'
import { goBackOrHome, openSearch } from '../lib/routes'

const props = defineProps<{ title: string; back?: boolean; home?: boolean }>()
if (import.meta.env.DEV && !props.title) throw new Error('PageContainer requires a title.')

let top = 0
let trailing = 0
let minHeight = 44
let fontScale = 1
// #ifdef MP-WEIXIN
const windowInfo = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : undefined
const menu = typeof wx.getMenuButtonBoundingClientRect === 'function' ? wx.getMenuButtonBoundingClientRect() : undefined
top = menu?.top || windowInfo?.statusBarHeight || 0
trailing = menu && menu.left > 0 && windowInfo ? windowInfo.windowWidth - menu.left + 8 : 0
minHeight = Math.max(44, menu?.height ?? 0)
const systemSize = (typeof wx.getAppBaseInfo === 'function' ? wx.getAppBaseInfo().fontSizeSetting : undefined) ?? 16
if (systemSize > 16) fontScale = Math.min(systemSize / 16, 2)
// #endif

const frameStyle = { '--cfls-font-scale': String(fontScale) }
const navStyle = { paddingTop: `${top}px` }
const rowStyle = { minHeight: `${minHeight}px`, marginRight: trailing ? `${trailing}px` : 'auto' }
</script>

<template>
  <view class="page-frame" :class="{ front: home }" :style="frameStyle">
    <view class="page-head" :style="navStyle">
      <view class="nav-row" :style="rowStyle">
        <button v-if="back" class="back-button" aria-label="返回" hover-class="back-pressed" @tap="goBackOrHome">
          <view class="back-arrow" aria-hidden="true" />
        </button>
        <view v-if="home" class="identity">
          <image class="wordmark" src="/static/campus/wordmark.png" mode="aspectFit" aria-label="成都外国语学校" />
          <text class="division">国际部</text>
        </view>
        <text v-else class="page-title">{{ title }}</text>
        <view class="environment">
          <text>测试环境·合成数据</text>
          <text v-if="useMock" class="environment-mode">接口模拟</text>
        </view>
        <button v-if="home" class="find" aria-label="搜索内容" hover-class="back-pressed" @tap="openSearch">
          <view class="lens" />
        </button>
      </view>
    </view>
    <view class="page-body"><slot /></view>
  </view>
</template>

<style scoped lang="scss">
.page-frame {
  min-height: 100vh;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
}
.page-head {
  position: sticky;
  top: 0;
  z-index: 5;
  box-sizing: border-box;
  background: $surface;
  border-bottom: $border-hairline solid $border;
}
.nav-row {
  display: flex;
  align-items: center;
  gap: $space-1;
  padding: 0 $space-4;
}
.page-title {
  overflow: hidden;
  color: $text-primary;
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.back-button {
  display: flex;
  flex: 0 0 $tap-min-height;
  align-items: center;
  justify-content: center;
  min-height: $tap-min-height;
  margin: 0 0 0 (-$space-4);
  padding: 0;
  color: $brand-ink;
  background: $surface;
  border-radius: $radius-md;
}
.back-button::after { border: 0; }
.back-pressed { background: $brand-wash; }
.back-arrow {
  width: $space-2;
  height: $space-2;
  border-bottom: 2px solid currentColor;
  border-left: 2px solid currentColor;
  transform: rotate(45deg);
}
.identity { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.wordmark { width: 150px; height: 40px; min-width: 0; }
.division { flex: none; border-left: 1px solid #b8c4d2; padding-left: 10px; font-size: 15px; line-height: 1.2; font-weight: 650; }
.nav-row { max-width: 760px; margin-left: auto; box-sizing: border-box; }
.front .nav-row { padding: 8px 14px 8px 20px; }
.environment { margin-left: auto; color: $text-secondary; font-size: 11px; white-space: nowrap; }
.find { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; padding: 0; background: transparent; color: $text-primary; flex-shrink: 0; }
.find::after { border: 0; }
.lens { position: relative; width: 15px; height: 15px; border: 2px solid; border-radius: 50%; margin: -4px 4px 0 0; }
.lens::after { position: absolute; content: ''; width: 9px; height: 2px; background: currentColor; transform: rotate(45deg); bottom: -4px; right: -7px; }
.front .page-head { border-bottom: 0; }
.front .page-body { padding: 0 0 24px; }
@media (max-width: 480px) {
  .front .nav-row { padding: 6px 6px 6px 14px; }
  .wordmark { width: 122px; }
  .identity { gap: 6px; }
  .division { font-size: 13px; padding-left: 6px; }
  .environment { font-size: 10px; }
}
/* #ifdef MP-WEIXIN */
.front .nav-row { flex-wrap: wrap; gap: 0; }
.front .wordmark { width: 112px; }
.front .environment { order: 3; width: 100%; }
/* #endif */
.environment-mode { margin-left: $space-2; }
.page-body {
  box-sizing: border-box;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: $space-3 $space-4 calc(#{$space-4} + env(safe-area-inset-bottom));
}
</style>
