<script setup lang="ts">
import AppPageContainer from '../../components/PageContainer.vue'
import { catalogGroups, openList, openSearch } from '../../lib/routes'
</script>

<template>
  <AppPageContainer title="栏目">
    <view class="catalog">
      <view class="catalog-cover">
        <image class="catalog-image" src="/static/campus/arch.jpg" mode="aspectFill" aria-label="成外校园" />
        <text class="catalog-heading">探索成外</text>
      </view>
      <button class="catalog-search" hover-class="catalog-pressed" @tap="openSearch">
        搜索标题或摘要
      </button>
      <view v-for="group in catalogGroups" :key="group.type" class="catalog-group">
        <text class="group-title">{{ group.title }}</text>
        <view class="group-entries">
          <button
            v-for="entry in group.entries"
            :key="entry.category"
            class="catalog-link"
            hover-class="catalog-pressed"
            @tap="openList(entry)"
          >
            <text>{{ entry.title }}</text>
            <view class="catalog-chevron" aria-hidden="true" />
          </button>
        </view>
      </view>
    </view>
  </AppPageContainer>
</template>

<style scoped lang="scss">
.catalog-cover { position: relative; height: 32vw; max-height: 205px; overflow: hidden; border-radius: 12px; }
.catalog-image { display: block; width: 100%; height: 100%; }
.catalog-heading { position: absolute; inset: 0; display: flex; align-items: flex-end; padding: 18px; font-size: 24px; font-weight: 700; letter-spacing: 2px; color: white; background: linear-gradient(0deg, rgba(7,28,54,.76), transparent 75%); }
.catalog { display: flex; flex-direction: column; gap: $space-4; }
.catalog-search {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: $tap-min-height;
  margin: 0;
  padding: 0 $space-3;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
  color: $text-secondary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: 1.4;
  text-align: left;
}
.catalog-group { display: flex; flex-direction: column; gap: $space-2; }
.group-title {
  font-size: calc(#{$font-title} * var(--cfls-font-scale, 1));
  font-weight: 750;
}
.group-entries { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); overflow: hidden; background: $surface; border-radius: $radius-md; }
.catalog-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-3;
  width: 100%;
  min-height: $tap-min-height;
  padding: $space-2 $space-3;
  border-bottom: $border-hairline solid $border;
  background: $surface;
  color: $text-primary;
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  line-height: 1.45;
  text-align: left;
  white-space: normal;
}
.catalog-link::after, .catalog-search::after { border: 0; }
.catalog-link:nth-child(odd):last-child { grid-column: span 2; }
.catalog-link:nth-child(even) { border-left: 1px solid $border; }
.catalog-link { text-align: left; font-size: calc(14px * var(--cfls-font-scale, 1)); }
.catalog-pressed { background: $brand-wash; }
.catalog-chevron {
  flex: 0 0 $space-1;
  height: $space-1;
  border-top: 2px solid $brand-ink;
  border-right: 2px solid $brand-ink;
  transform: rotate(45deg);
}
</style>
