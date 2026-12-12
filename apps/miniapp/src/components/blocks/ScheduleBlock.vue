<script setup lang="ts">
import type { ScheduleBlock } from '../../lib/contentBlocks'

defineProps<{ block: ScheduleBlock }>()
</script>

<template>
  <view class="block" role="group" aria-label="日程">
    <text v-if="block.title" class="block-title">{{ block.title }}</text>
    <view class="schedule">
      <view v-for="(item, index) in block.items" :key="index" class="schedule-item">
        <view class="schedule-date">
          <text class="schedule-date-text">{{ item.date }}</text>
        </view>
        <view class="schedule-content">
          <text class="schedule-title" user-select>{{ item.title }}</text>
          <view v-if="item.time || item.location" class="schedule-meta">
            <text v-if="item.time">{{ item.time }}</text>
            <text v-if="item.location">{{ item.location }}</text>
          </view>
          <text v-if="item.note" class="schedule-note" user-select>{{ item.note }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped lang="scss">
.block { display: flex; flex-direction: column; gap: $space-2; min-width: 0; }
.block-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 700;
}
.schedule { display: flex; flex-direction: column; gap: $space-2; }
.schedule-item {
  display: flex;
  gap: $space-2;
  min-width: 0;
  padding: $space-2;
  border: $border-hairline solid $border;
  border-radius: $radius-md;
  background: $surface;
}
.schedule-date {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-width: 152rpx;
  padding: $space-1 $space-2;
  border-radius: $radius-md;
  background: $brand-wash;
}
.schedule-date-text {
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  font-weight: 650;
  text-align: center;
  overflow-wrap: anywhere;
}
.schedule-content { display: flex; flex-direction: column; gap: $space-1; min-width: 0; }
.schedule-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 650;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.schedule-meta {
  display: flex;
  flex-wrap: wrap;
  gap: $space-1 $space-2;
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
}
.schedule-note {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
