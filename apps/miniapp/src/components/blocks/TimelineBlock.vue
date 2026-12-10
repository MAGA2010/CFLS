<script setup lang="ts">
import type { TimelineBlock } from '../../lib/contentBlocks'

defineProps<{ block: TimelineBlock }>()
</script>

<template>
  <view class="block" role="group" aria-label="时间轴">
    <text v-if="block.title" class="block-title">{{ block.title }}</text>
    <view class="timeline">
      <view v-for="(item, index) in block.items" :key="index" class="timeline-item">
        <view class="timeline-rail" aria-hidden="true">
          <view class="timeline-dot" />
        </view>
        <view class="timeline-content">
          <text v-if="item.time" class="timeline-time">{{ item.time }}</text>
          <text class="timeline-title" user-select>{{ item.title }}</text>
          <text v-if="item.text" class="timeline-text" user-select>{{ item.text }}</text>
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
  color: $text-primary;
}
.timeline { display: flex; flex-direction: column; min-width: 0; }
.timeline-item { display: flex; gap: $space-2; min-width: 0; }
.timeline-rail {
  position: relative;
  display: flex;
  flex: 0 0 $space-3;
  flex-direction: column;
  align-items: center;
  padding-top: $space-1;
}
.timeline-rail::after {
  flex: 1;
  width: 2px;
  margin-top: $space-1;
  background: $border;
  content: '';
}
.timeline-item:last-child .timeline-rail::after { display: none; }
.timeline-dot {
  flex: 0 0 $space-2;
  width: $space-2;
  height: $space-2;
  border: $space-1 solid $brand-wash;
  border-radius: 50%;
  background: $brand-ink;
}
.timeline-content {
  display: flex;
  flex-direction: column;
  gap: $space-1;
  min-width: 0;
  padding-bottom: $space-3;
}
.timeline-time {
  color: $brand-ink;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  font-weight: 650;
}
.timeline-title {
  font-size: calc(#{$font-body} * var(--cfls-font-scale, 1));
  font-weight: 650;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.timeline-text {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: $leading-body;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
