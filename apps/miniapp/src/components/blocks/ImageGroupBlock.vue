<script setup lang="ts">
import type { ImageGroupBlock } from '../../lib/contentBlocks'
import SafeImage from '../SafeImage.vue'

const props = defineProps<{ block: ImageGroupBlock }>()
const single = () => props.block.items.length === 1
</script>

<template>
  <view class="block" role="group" aria-label="图片组">
    <text v-if="block.title" class="block-title">{{ block.title }}</text>
    <view class="image-grid" :class="{ 'image-grid-single': single() }">
      <view v-for="(item, index) in block.items" :key="index" class="image-item">
        <SafeImage :src="item.src" ratio="4:3" />
        <text v-if="item.caption" class="image-caption">{{ item.caption }}</text>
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
.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: $space-2;
  min-width: 0;
}
.image-item {
  display: flex;
  flex: 1 1 calc(50% - #{$space-2});
  flex-direction: column;
  gap: $space-1;
  min-width: 0;
}
.image-grid-single .image-item { flex-basis: 100%; }
.image-caption {
  color: $text-secondary;
  font-size: calc(#{$font-caption} * var(--cfls-font-scale, 1));
  line-height: 1.45;
  overflow-wrap: anywhere;
}
</style>
